"""
04_symbolic_regression.py
--------------------------
This is the "can we discover the law itself" step. We use two independent
symbolic-discovery methods, each run on (a) the raw noisy F_obs and (b) the
VAE-denoised F_vae, to see how much the VAE's generative denoising helps
recover the true closed form F = m1 * m2 / r^2.

Method A -- Sparse power-law (log-linear) regression
  log F = a*log(m1) + b*log(m2) + c*log(r) + const
  is EXACTLY linear for any pure power law. We fit it with Lasso over an
  enlarged dictionary of candidate log-terms (including irrelevant
  distractor terms m1+m2, |m1-m2|, etc.) so that recovering a sparse
  solution close to (a,b,c) = (1, 1, -2) is a genuine discovery, not a
  foregone conclusion.

Method B -- A small from-scratch genetic-programming symbolic regressor
  (no functional form assumed at all: it searches free-form expression
  trees built from {+, -, *, /, square, sqrt}, m1, m2, r, and constants).
  This is the more general "true" symbolic regression: nothing about
  power laws is hard-coded, it has to reinvent 1/r^2 from scratch.
"""
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.linear_model import LassoCV
import matplotlib.pyplot as plt
import json

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
FIG = ROOT / "figures"

df = pd.read_csv(DATA / "gravity_lab_data_with_vae.csv")
rng = np.random.default_rng(1)

# =======================================================================
# METHOD A: sparse log-linear power-law discovery
# =======================================================================
def fit_power_law(F_col, label):
    logm1, logm2, logr = np.log(df["m1"]), np.log(df["m2"]), np.log(df["r"])
    y = np.log(df[F_col].values)

    # dictionary: true drivers + distractor (non-power-law) terms
    feats = {
        "log(m1)": logm1, "log(m2)": logm2, "log(r)": logr,
        "log(m1+m2)": np.log(df["m1"] + df["m2"]),
        "log(|m1-m2|+0.01)": np.log(np.abs(df["m1"] - df["m2"]) + 0.01),
        "log(m1)*log(r)": logm1 * logr,   # interaction distractor
    }
    names = list(feats.keys())
    X = np.column_stack([feats[n] for n in names])
    Xs = (X - X.mean(0)) / X.std(0)

    model = LassoCV(cv=5, n_alphas=60, max_iter=20000).fit(Xs, y)
    # convert standardized coefficients back to raw-feature coefficients
    coefs_raw = model.coef_ / X.std(0)
    intercept_raw = model.intercept_ - np.sum(model.coef_ * X.mean(0) / X.std(0))

    print(f"\n[Power-law discovery on {label}]")
    eq_terms = []
    for n, c in zip(names, coefs_raw):
        if abs(c) > 0.01:
            print(f"   {n:>22s} : coefficient = {c:+.3f}")
            eq_terms.append((n, float(c)))
    print(f"   {'intercept (log G)':>22s} : {intercept_raw:+.3f}  ->  G_fit = {np.exp(intercept_raw):.4f}")

    pred = model.predict(Xs)
    r2 = 1 - np.sum((y - pred)**2) / np.sum((y - y.mean())**2)
    print(f"   R^2 = {r2:.4f}")
    return {"label": label, "terms": eq_terms, "intercept": float(intercept_raw),
            "G_fit": float(np.exp(intercept_raw)), "r2": float(r2)}

result_obs = fit_power_law("F_obs", "raw noisy F_obs")
result_vae = fit_power_law("F_vae", "VAE-denoised F_vae")

with open(DATA / "power_law_discovery.json", "w") as f:
    json.dump({"raw": result_obs, "vae_denoised": result_vae}, f, indent=2)

# =======================================================================
# METHOD B: minimal from-scratch genetic programming symbolic regressor
# =======================================================================
VARS = ["m1", "m2", "r"]
BINOPS = ["+", "-", "*", "/"]
UNOPS = ["sq", "sqrt"]          # sq(x)=x^2, sqrt(x)=sqrt(|x|)
MAX_DEPTH = 4

class Node:
    __slots__ = ("kind", "val", "left", "right")
    def __init__(self, kind, val=None, left=None, right=None):
        self.kind, self.val, self.left, self.right = kind, val, left, right

def random_tree(depth):
    if depth >= MAX_DEPTH or (depth > 0 and rng.random() < 0.35):
        # leaf: a variable or a constant
        if rng.random() < 0.75:
            return Node("var", val=VARS[rng.integers(3)])
        else:
            return Node("const", val=float(rng.choice([0.5, 1, 2, 3, -1, -2])))
    if rng.random() < 0.7:
        op = BINOPS[rng.integers(4)]
        return Node("bin", val=op, left=random_tree(depth + 1), right=random_tree(depth + 1))
    else:
        op = UNOPS[rng.integers(2)]
        return Node("un", val=op, left=random_tree(depth + 1))

def eval_tree(node, m1, m2, r):
    if node.kind == "var":
        return {"m1": m1, "m2": m2, "r": r}[node.val]
    if node.kind == "const":
        return np.full_like(m1, node.val)
    if node.kind == "un":
        x = eval_tree(node.left, m1, m2, r)
        if node.val == "sq":
            return x**2
        else:
            return np.sqrt(np.abs(x) + 1e-9)
    a = eval_tree(node.left, m1, m2, r)
    b = eval_tree(node.right, m1, m2, r)
    if node.val == "+": return a + b
    if node.val == "-": return a - b
    if node.val == "*": return a * b
    if node.val == "/": return a / (b + np.sign(b + 1e-12) * 1e-6 + 1e-6)

def to_string(node):
    if node.kind == "var": return node.val
    if node.kind == "const": return f"{node.val:g}"
    if node.kind == "un": return f"{node.val}({to_string(node.left)})"
    return f"({to_string(node.left)} {node.val} {to_string(node.right)})"

def complexity(node):
    if node.kind in ("var", "const"): return 1
    if node.kind == "un": return 1 + complexity(node.left)
    return 1 + complexity(node.left) + complexity(node.right)

def copy_tree(node):
    if node.kind in ("var", "const"): return Node(node.kind, node.val)
    if node.kind == "un": return Node(node.kind, node.val, copy_tree(node.left))
    return Node(node.kind, node.val, copy_tree(node.left), copy_tree(node.right))

def all_nodes(node, acc):
    acc.append(node)
    if node.left: all_nodes(node.left, acc)
    if node.right: all_nodes(node.right, acc)
    return acc

def mutate(node):
    node = copy_tree(node)
    nodes = all_nodes(node, [])
    target = nodes[rng.integers(len(nodes))]
    fresh = random_tree(0)
    target.kind, target.val, target.left, target.right = fresh.kind, fresh.val, fresh.left, fresh.right
    return node

def crossover(a, b):
    a, b = copy_tree(a), copy_tree(b)
    na, nb = all_nodes(a, []), all_nodes(b, [])
    ta, tb = na[rng.integers(len(na))], nb[rng.integers(len(nb))]
    ta.kind, ta.val, ta.left, ta.right, tb.kind, tb.val, tb.left, tb.right = \
        tb.kind, tb.val, tb.left, tb.right, ta.kind, ta.val, ta.left, ta.right
    return a

def fitness(node, m1, m2, r, y, parsimony=0.0015):
    with np.errstate(all="ignore"):
        pred = eval_tree(node, m1, m2, r)
    if not np.all(np.isfinite(pred)) or np.any(pred <= 0):
        return 1e9
    err = np.mean((np.log(pred) - np.log(y))**2)
    return err + parsimony * complexity(node)

def run_gp(F_col, label, pop_size=400, generations=60, subsample=400):
    y_full = df[F_col].values
    idx = rng.choice(len(df), size=subsample, replace=False)
    m1s, m2s, rs, ys = df["m1"].values[idx], df["m2"].values[idx], df["r"].values[idx], y_full[idx]

    pop = [random_tree(0) for _ in range(pop_size)]
    best, best_fit = None, np.inf
    for gen in range(generations):
        fits = [fitness(ind, m1s, m2s, rs, ys) for ind in pop]
        order = np.argsort(fits)
        pop = [pop[i] for i in order]
        fits = [fits[i] for i in order]
        if fits[0] < best_fit:
            best_fit, best = fits[0], copy_tree(pop[0])
        # elitism + tournament selection breeding
        new_pop = pop[:10]
        while len(new_pop) < pop_size:
            i, j = rng.integers(0, pop_size // 2, size=2)
            p1 = pop[i] if fits[i] < fits[j] else pop[j]
            i, j = rng.integers(0, pop_size // 2, size=2)
            p2 = pop[i] if fits[i] < fits[j] else pop[j]
            child = crossover(p1, p2) if rng.random() < 0.7 else copy_tree(p1)
            if rng.random() < 0.3:
                child = mutate(child)
            new_pop.append(child)
        pop = new_pop
        if gen % 15 == 0 or gen == generations - 1:
            print(f"  [{label}] gen {gen:3d}  best_fit={best_fit:.4f}  expr={to_string(best)}")
    return best, best_fit

print("\n=== Genetic-programming symbolic regression (no power-law assumption) ===")
best_obs, fit_obs = run_gp("F_obs", "raw F_obs")
best_vae, fit_vae = run_gp("F_vae", "VAE-denoised F_vae")

gp_results = {
    "raw": {"expr": to_string(best_obs), "fitness": float(fit_obs)},
    "vae_denoised": {"expr": to_string(best_vae), "fitness": float(fit_vae)},
}
print("\nFinal discovered expressions:")
print("  From raw noisy data      :", gp_results["raw"]["expr"])
print("  From VAE-denoised data   :", gp_results["vae_denoised"]["expr"])
with open(DATA / "gp_symbolic_regression.json", "w") as f:
    json.dump(gp_results, f, indent=2)

# Plot: discovered power-law coefficients vs ground truth (1, 1, -2)
fig, ax = plt.subplots(figsize=(6.5, 4.5))
labels = ["log(m1)\ntrue=+1", "log(m2)\ntrue=+1", "log(r)\ntrue=-2"]
truth = [1, 1, -2]
def get_coefs(res):
    d = dict(res["terms"])
    return [d.get("log(m1)", 0), d.get("log(m2)", 0), d.get("log(r)", 0)]
c_obs = get_coefs(result_obs)
c_vae = get_coefs(result_vae)
x = np.arange(3)
w = 0.25
ax.bar(x - w, truth, width=w, label="True law", color="#2c3e50")
ax.bar(x, c_obs, width=w, label="Discovered (raw noisy)", color="#c0392b")
ax.bar(x + w, c_vae, width=w, label="Discovered (VAE-denoised)", color="#2471a3")
ax.set_xticks(x); ax.set_xticklabels(labels)
ax.axhline(0, color="black", lw=0.8)
ax.set_ylabel("fitted power-law exponent")
ax.set_title("Recovering the inverse-square law")
ax.legend()
plt.tight_layout()
plt.savefig(FIG / "power_law_discovery.png", dpi=160)
print("Saved figures/power_law_discovery.png")
