"""
07_dso_hybrid.py
------------------
Updates this project in light of Hayes et al. (2025), "Deep Symbolic
Optimization: Reinforcement Learning for Symbolic Mathematics" (arXiv:2505.10762)
-- the unified follow-up to Petersen et al.'s Deep Symbolic Regression that our
06_deep_symbolic_regression.py already implements.

The single most actionable, cheaply-adoptable finding from that paper for us:
an RNN policy (our Method C, 06) and a genetic-programming search (our Method B,
04) are NOT competitors -- bootstrapped together, they beat either one alone by
a wide margin. Concretely, Hayes et al. show that:

  1. Seeding a GP population with the RNN's own freshly-sampled batch, evolving
     it for a few generations, then training the RNN via imitation learning
     (Priority Queue Training, PQT) on the GP's best finds -- lets the RNN and
     GP bootstrap off each other. On their benchmark suite this raised average
     recovery rate from 83.6% (RSPG-only, what our script 06 already does) to
     91.4% (GP-seeded PQT).
  2. An entropy bonus in the policy-gradient objective helps exploration.

This script implements exactly that hybrid loop, from scratch in NumPy, reusing
the RNN architecture from 06 and the expression-tree machinery from 04 (grammar
restricted to match the RNN's vocabulary exactly, so trees are losslessly
convertible to/from token sequences in both directions).

Loop (per outer iteration):
  (a) RNN samples a batch of N expressions -- T_AR
  (b) T_AR seeds the initial GP population -- T_GP^(0) = T_AR
  (c) GP evolves this population for S generations -- T_GP^(S)
  (d) The top-M elite expressions from T_GP^(S) are extracted
  (e) The RNN is trained via Priority Queue Training: maximize the
      log-probability of the elite expressions (teacher-forced), i.e.
      imitation learning from the GP "expert"
  (f) A small entropy bonus is added to encourage exploration (Hayes et al., 2025)
"""
import numpy as np
import pandas as pd
import json
from pathlib import Path
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
FIG = ROOT / "figures"
rng = np.random.default_rng(5)

df = pd.read_csv(DATA / "gravity_lab_data_with_vae.csv")

# =======================================================================
# Shared grammar: IDENTICAL vocabulary for the RNN and the GP component,
# so any GP tree can be losslessly serialized as an RNN token sequence
# and vice versa (unlike 04's GP, we drop free constants for this reason).
# =======================================================================
TOKENS = ["+", "-", "*", "/", "sq", "sqrt", "m1", "m2", "r"]
ARITY = {0: 2, 1: 2, 2: 2, 3: 2, 4: 1, 5: 1, 6: 0, 7: 0, 8: 0}
VOCAB = len(TOKENS)
MAX_LEN = 13
MAX_DEPTH = 4

# ---- expression tree (used by the GP half) ----
class Node:
    __slots__ = ("tok", "left", "right")
    def __init__(self, tok, left=None, right=None):
        self.tok, self.left, self.right = tok, left, right

def random_tree(depth=0):
    if depth >= MAX_DEPTH or (depth > 0 and rng.random() < 0.35):
        return Node(6 + rng.integers(3))          # a terminal: m1, m2, or r
    if rng.random() < 0.7:
        return Node(rng.integers(4), random_tree(depth + 1), random_tree(depth + 1))
    else:
        return Node(4 + rng.integers(2), random_tree(depth + 1))

def eval_tree(node, m1, m2, r):
    t = node.tok
    if t == 6: return m1
    if t == 7: return m2
    if t == 8: return r
    if t == 4: return eval_tree(node.left, m1, m2, r) ** 2
    if t == 5:
        x = eval_tree(node.left, m1, m2, r)
        return np.sqrt(np.abs(x) + 1e-9)
    a = eval_tree(node.left, m1, m2, r)
    b = eval_tree(node.right, m1, m2, r)
    if t == 0: return a + b
    if t == 1: return a - b
    if t == 2: return a * b
    if t == 3: return a / (b + np.sign(b + 1e-12) * 1e-6 + 1e-6)

def tree_to_tokens(node, out=None):
    if out is None: out = []
    out.append(node.tok)
    if node.left is not None: tree_to_tokens(node.left, out)
    if node.right is not None: tree_to_tokens(node.right, out)
    return out

def tokens_to_tree(tokens):
    pos = [0]
    def rec():
        tok = tokens[pos[0]]; pos[0] += 1
        if ARITY[tok] == 0: return Node(tok)
        if ARITY[tok] == 1: return Node(tok, rec())
        left = rec(); right = rec()
        return Node(tok, left, right)
    return rec()

def to_string(node):
    t = node.tok
    if ARITY[t] == 0: return TOKENS[t]
    if ARITY[t] == 1: return f"{TOKENS[t]}({to_string(node.left)})"
    return f"({to_string(node.left)} {TOKENS[t]} {to_string(node.right)})"

def complexity(node):
    if node.left is None and node.right is None: return 1
    c = 1
    if node.left is not None: c += complexity(node.left)
    if node.right is not None: c += complexity(node.right)
    return c

def copy_tree(node):
    return Node(node.tok,
                copy_tree(node.left) if node.left is not None else None,
                copy_tree(node.right) if node.right is not None else None)

def all_nodes(node, acc):
    acc.append(node)
    if node.left is not None: all_nodes(node.left, acc)
    if node.right is not None: all_nodes(node.right, acc)
    return acc

def mutate(node):
    node = copy_tree(node)
    nodes = all_nodes(node, [])
    target = nodes[rng.integers(len(nodes))]
    fresh = random_tree(0)
    target.tok, target.left, target.right = fresh.tok, fresh.left, fresh.right
    return node

def crossover(a, b):
    a, b = copy_tree(a), copy_tree(b)
    na, nb = all_nodes(a, []), all_nodes(b, [])
    ta, tb = na[rng.integers(len(na))], nb[rng.integers(len(nb))]
    ta.tok, ta.left, ta.right, tb.tok, tb.left, tb.right = \
        tb.tok, tb.left, tb.right, ta.tok, ta.left, ta.right
    return a

# =======================================================================
# Reward: same robust (trimmed) NRMSE-based reward as 06, so results are
# directly comparable to the standalone RNN run.
# =======================================================================
def make_reward_fn(F_col, n_sub=500):
    idx = rng.choice(len(df), size=n_sub, replace=False)
    m1s = df["m1"].values[idx]; m2s = df["m2"].values[idx]
    rs = df["r"].values[idx]; ys = df[F_col].values[idx]
    logy = np.log(ys)
    def reward(node):
        try:
            with np.errstate(all="ignore"):
                pred = eval_tree(node, m1s, m2s, rs)
            if not np.all(np.isfinite(pred)) or np.any(pred <= 0):
                return 0.0
            abs_err = np.abs(np.log(pred) - logy)
            if not np.all(np.isfinite(abs_err)):
                return 0.0
            trimmed = np.sort(abs_err)[: int(0.9 * len(abs_err))]
            nrmse = np.sqrt(np.mean(trimmed ** 2))
            return 1.0 / (1.0 + nrmse) if np.isfinite(nrmse) else 0.0
        except Exception:
            return 0.0
    return reward

def gp_fitness(node, reward_fn, parsimony=0.002):
    return reward_fn(node) - parsimony * complexity(node)

def gp_generation(pop, reward_fn, elitism=6):
    fits = [gp_fitness(ind, reward_fn) for ind in pop]
    order = np.argsort(fits)[::-1]
    pop = [pop[i] for i in order]
    fits = [fits[i] for i in order]
    new_pop = [copy_tree(p) for p in pop[:elitism]]
    n = len(pop)
    while len(new_pop) < n:
        i, j = rng.integers(0, n // 2, size=2)
        p1 = pop[i] if fits[i] > fits[j] else pop[j]
        i, j = rng.integers(0, n // 2, size=2)
        p2 = pop[i] if fits[i] > fits[j] else pop[j]
        child = crossover(p1, p2) if rng.random() < 0.7 else copy_tree(p1)
        if rng.random() < 0.3:
            child = mutate(child)
        new_pop.append(child)
    return new_pop, pop[0], fits[0]

# =======================================================================
# RNN policy (same architecture/rollout machinery as 06)
# =======================================================================
HID = 24
EMB = 12
IN = EMB + 2
START = VOCAB
LR = 5e-3
B1, B2, EPS = 0.9, 0.999, 1e-8
ENTROPY_COEF = 0.01     # NEW vs. 06: entropy bonus, per Hayes et al. (2025)

def init(fi, fo):
    limit = np.sqrt(6.0 / (fi + fo))
    return rng.uniform(-limit, limit, size=(fi, fo))

def new_policy():
    return dict(Wemb=init(VOCAB + 1, EMB), Wxh=init(IN, HID), Whh=init(HID, HID),
                bh=np.zeros(HID), Why=init(HID, VOCAB), by=np.zeros(VOCAB))

def softmax(x):
    x = x - x.max(axis=-1, keepdims=True)
    e = np.exp(x)
    return e / e.sum(axis=-1, keepdims=True)

def build_mask(stack_depth, t):
    remaining_after = MAX_LEN - (t + 1)
    mask = np.zeros((stack_depth.shape[0], VOCAB), dtype=bool)
    for tok in range(VOCAB):
        new_depth = stack_depth - 1 + ARITY[tok]
        mask[:, tok] = new_depth <= remaining_after
    done = stack_depth == 0
    mask[done] = False
    mask[done, 0] = True
    return mask

def rollout(params, batch_size):
    h = np.zeros((batch_size, HID))
    prev_tok = np.full(batch_size, START)
    stack = np.ones(batch_size, dtype=int)
    done = np.zeros(batch_size, dtype=bool)
    tokens = np.zeros((batch_size, MAX_LEN), dtype=int)
    lengths = np.zeros(batch_size, dtype=int)
    for t in range(MAX_LEN):
        emb = params["Wemb"][prev_tok]
        ctx = np.stack([stack / 5.0, np.full(batch_size, t / MAX_LEN)], axis=1)
        x_t = np.concatenate([emb, ctx], axis=1)
        pre = x_t @ params["Wxh"] + h @ params["Whh"] + params["bh"]
        h = np.tanh(pre)
        logits = h @ params["Why"] + params["by"]
        mask = build_mask(stack, t)
        probs = softmax(np.where(mask, logits, -1e9))
        cumsum = np.cumsum(probs, axis=1)
        u = rng.random(batch_size)[:, None]
        action = (u < cumsum).argmax(axis=1)
        was_active = ~done
        tokens[was_active, t] = action[was_active]
        lengths += was_active.astype(int)
        a_arity = np.array([ARITY[a] for a in action])
        stack = np.where(was_active, stack - 1 + a_arity, stack)
        done = done | (stack == 0)
        prev_tok = np.where(was_active, action, prev_tok)
    return tokens, lengths, (stack == 0)

def teacher_force_and_train(params, adam_m, adam_v, adam_t, token_seqs):
    """Priority Queue Training: maximize log p(elite expression | policy),
    i.e. imitation learning from the GP 'expert', plus an entropy bonus."""
    B = len(token_seqs)
    L = max(len(s) for s in token_seqs)
    tok_pad = np.zeros((B, L), dtype=int)
    active = np.zeros((B, L), dtype=bool)
    for i, s in enumerate(token_seqs):
        tok_pad[i, :len(s)] = s
        active[i, :len(s)] = True

    h = np.zeros((B, HID))
    prev_tok = np.full(B, START)
    cache = []
    for t in range(L):
        emb = params["Wemb"][prev_tok]
        stack_dummy = np.full(B, 2.0)  # not used for masking during teacher forcing
        ctx = np.stack([stack_dummy / 5.0, np.full(B, t / MAX_LEN)], axis=1)
        x_t = np.concatenate([emb, ctx], axis=1)
        h_prev = h
        pre = x_t @ params["Wxh"] + h_prev @ params["Whh"] + params["bh"]
        h = np.tanh(pre)
        logits = h @ params["Why"] + params["by"]
        probs = softmax(logits)
        cache.append(dict(x_t=x_t, h_prev=h_prev, h=h, probs=probs,
                           action=tok_pad[:, t], active=active[:, t].copy(), prev_tok=prev_tok.copy()))
        prev_tok = tok_pad[:, t]

    grads = {k: np.zeros_like(v) for k, v in params.items()}
    dh_next = np.zeros((B, HID))
    for t in reversed(range(L)):
        c = cache[t]
        onehot = np.zeros((B, VOCAB))
        onehot[np.arange(B), c["action"]] = 1.0
        active_mask = c["active"][:, None]
        # NLL gradient (maximize log-prob of the elite/expert tokens)
        dlogits_nll = (c["probs"] - onehot) * active_mask
        # entropy bonus gradient: maximize H(p) = -sum p*log p
        # d(-H)/dlogits = p * (log p - sum(p*log p))   [encourages higher entropy]
        logp = np.log(c["probs"] + 1e-12)
        ent_term = c["probs"] * (logp - np.sum(c["probs"] * logp, axis=1, keepdims=True))
        dlogits = (dlogits_nll - ENTROPY_COEF * ent_term) * active_mask / max(B, 1)

        grads["Why"] += c["h"].T @ dlogits
        grads["by"] += dlogits.sum(0)
        dh = dlogits @ params["Why"].T + dh_next
        dpre = dh * (1 - c["h"] ** 2)
        grads["Wxh"] += c["x_t"].T @ dpre
        grads["Whh"] += c["h_prev"].T @ dpre
        grads["bh"] += dpre.sum(0)
        dx = dpre @ params["Wxh"].T
        demb = dx[:, :EMB] * active_mask
        np.add.at(grads["Wemb"], c["prev_tok"], demb)
        dh_next = dpre @ params["Whh"].T

    adam_t += 1
    for k in params:
        g = np.clip(grads[k], -5.0, 5.0)
        adam_m[k] = B1 * adam_m[k] + (1 - B1) * g
        adam_v[k] = B2 * adam_v[k] + (1 - B2) * (g ** 2)
        mhat = adam_m[k] / (1 - B1 ** adam_t)
        vhat = adam_v[k] / (1 - B2 ** adam_t)
        params[k] -= LR * mhat / (np.sqrt(vhat) + EPS)
    return adam_t

# =======================================================================
# The DSO hybrid loop
# =======================================================================
def run_dso_hybrid(F_col, label, n_outer=40, batch_size=200, gp_generations=5, elite_m=20):
    reward_fn = make_reward_fn(F_col)
    params = new_policy()
    adam_m = {k: np.zeros_like(v) for k, v in params.items()}
    adam_v = {k: np.zeros_like(v) for k, v in params.items()}
    adam_t = 0

    best_reward, best_expr = -1.0, None
    history = []

    for it in range(n_outer):
        # (a) RNN samples a batch
        tokens, lengths, valid = rollout(params, batch_size)
        ar_pop = [tokens_to_tree(tokens[i, :lengths[i]].tolist())
                  for i in range(batch_size) if valid[i] and lengths[i] > 0]
        if len(ar_pop) < 10:
            ar_pop += [random_tree(0) for _ in range(10)]

        # (b)+(c) seed GP with the RNN batch, evolve S generations
        pop = ar_pop
        gen_best_fit = -1e9
        for g in range(gp_generations):
            pop, gen_best, gen_best_fit = gp_generation(pop, reward_fn)

        # (d) elite top-M from the final GP population
        fits = [gp_fitness(ind, reward_fn) for ind in pop]
        order = np.argsort(fits)[::-1]
        elite = [pop[i] for i in order[:elite_m]]
        elite_tokens = [tree_to_tokens(e) for e in elite if len(tree_to_tokens(e)) <= MAX_LEN]
        if not elite_tokens:
            continue

        # track best-so-far (evaluated on true reward, not the parsimony-penalized fitness)
        for e in elite[:5]:
            r = reward_fn(e)
            if r > best_reward:
                best_reward = r
                best_expr = to_string(e)

        # (e)+(f) Priority Queue Training: RNN imitates GP's elite, + entropy bonus
        adam_t = teacher_force_and_train(params, adam_m, adam_v, adam_t, elite_tokens)

        history.append(best_reward)
        if it % 5 == 0 or it == n_outer - 1:
            print(f"  [{label}] outer-iter {it:3d}  GP-pop best fitness={max(fits):.4f}  "
                  f"best_reward_so_far={best_reward:.4f}  best_expr={best_expr}")

    return {"label": label, "best_reward": float(best_reward), "best_expr": best_expr,
            "history": history}

print("=== DSO-style hybrid: RNN policy <-> GP bootstrapping (Hayes et al., 2025) ===")
res_obs = run_dso_hybrid("F_obs", "raw F_obs")
res_vae = run_dso_hybrid("F_vae", "VAE-denoised F_vae")

print("\nFinal discovered expressions (DSO hybrid):")
print("  From raw noisy data    :", res_obs["best_expr"], f"(reward={res_obs['best_reward']:.3f})")
print("  From VAE-denoised data :", res_vae["best_expr"], f"(reward={res_vae['best_reward']:.3f})")

# ---- compare against the standalone RNN-only run (06) if available ----
try:
    with open(DATA / "dsr_results.json") as f:
        standalone = json.load(f)
    print("\nFor comparison, standalone RNN-only (06) results:")
    print("  raw          :", standalone["raw"]["best_expr"], f"(reward={standalone['raw']['best_reward']:.3f})")
    print("  VAE-denoised :", standalone["vae_denoised"]["best_expr"], f"(reward={standalone['vae_denoised']['best_reward']:.3f})")
except FileNotFoundError:
    standalone = None

with open(DATA / "dso_hybrid_results.json", "w") as f:
    json.dump({"raw": {k: v for k, v in res_obs.items() if k != "history"},
               "vae_denoised": {k: v for k, v in res_vae.items() if k != "history"}}, f, indent=2)

fig, ax = plt.subplots(figsize=(7, 4.5))
ax.plot(res_obs["history"], label="raw F_obs: DSO hybrid (RNN + GP)", color="#c0392b")
ax.plot(res_vae["history"], label="VAE-denoised F_vae: DSO hybrid (RNN + GP)", color="#2471a3")
if standalone is not None:
    ax.axhline(standalone["raw"]["best_reward"], ls="--", color="#c0392b", alpha=0.5,
               label="raw: standalone RNN-only (06) final reward")
    ax.axhline(standalone["vae_denoised"]["best_reward"], ls="--", color="#2471a3", alpha=0.5,
               label="VAE: standalone RNN-only (06) final reward")
ax.set_xlabel("outer iteration"); ax.set_ylabel("best reward so far")
ax.set_title("DSO hybrid (RNN \u2194 GP bootstrapping) vs. RNN-only")
ax.legend(fontsize=8)
plt.tight_layout()
plt.savefig(FIG / "dso_hybrid_training_curve.png", dpi=160)
print("Saved figures/dso_hybrid_training_curve.png")
