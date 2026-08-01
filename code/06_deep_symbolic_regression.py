"""
06_deep_symbolic_regression.py
--------------------------------
Genuinely GENERATIVE symbolic regression: an RNN policy network that
autoregressively emits math tokens (prefix notation) one at a time, like a
tiny language model writing an equation instead of a sentence. It is
trained with a risk-seeking REINFORCE policy gradient (Petersen et al.,
"Deep Symbolic Regression", ICLR 2021) to make expressions that fit the
data more likely, and expressions that fit badly less likely.

This replaces the population-based genetic-programming search in
04_symbolic_regression.py with a learned generative model over the same
expression grammar -- the RNN's weights ARE the search: as training
proceeds its output distribution concentrates around good expressions
instead of maintaining an explicit population.

Everything (embedding, RNN forward pass, softmax policy, sampling,
and the full backprop-through-time policy-gradient update) is
implemented from scratch in NumPy -- no autograd framework was available
in this environment.

Grammar (prefix / Polish notation, arity-aware, matches 04's GP grammar
for a fair comparison):
    binary ops (arity 2): + - * /
    unary ops  (arity 1): sq sqrt
    terminals  (arity 0): m1 m2 r
"""
import numpy as np
import pandas as pd
import json
from pathlib import Path
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
FIG = ROOT / "figures"
rng = np.random.default_rng(3)

df = pd.read_csv(DATA / "gravity_lab_data_with_vae.csv")

# =======================================================================
# Grammar / vocabulary
# =======================================================================
TOKENS = ["+", "-", "*", "/", "sq", "sqrt", "m1", "m2", "r"]
ARITY = {0: 2, 1: 2, 2: 2, 3: 2, 4: 1, 5: 1, 6: 0, 7: 0, 8: 0}
VOCAB = len(TOKENS)
MAX_LEN = 13

def eval_prefix(tokens, m1, m2, r):
    """Evaluate a prefix-notation token list against data arrays."""
    pos = [0]
    def rec():
        tok = tokens[pos[0]]; pos[0] += 1
        if tok == 6: return m1
        if tok == 7: return m2
        if tok == 8: return r
        if tok == 4: return rec() ** 2
        if tok == 5: x = rec(); return np.sqrt(np.abs(x) + 1e-9)
        a = rec(); b = rec()
        if tok == 0: return a + b
        if tok == 1: return a - b
        if tok == 2: return a * b
        if tok == 3: return a / (b + np.sign(b + 1e-12) * 1e-6 + 1e-6)
    return rec()

def prefix_to_string(tokens):
    pos = [0]
    def rec():
        tok = tokens[pos[0]]; pos[0] += 1
        name = TOKENS[tok]
        if ARITY[tok] == 0: return name
        if ARITY[tok] == 1: return f"{name}({rec()})"
        a = rec(); b = rec()
        return f"({a} {name} {b})"
    return rec()

# =======================================================================
# RNN policy network (vanilla tanh RNN, hand-rolled forward+BPTT)
# =======================================================================
HID = 24
EMB = 12
IN = EMB + 2  # + [stack_depth/5, t/MAX_LEN] contextual features

def init(fi, fo):
    limit = np.sqrt(6.0 / (fi + fo))
    return rng.uniform(-limit, limit, size=(fi, fo))

net_params = dict(
    Wemb=init(VOCAB + 1, EMB), Wxh=init(IN, HID), Whh=init(HID, HID),
    bh=np.zeros(HID), Why=init(HID, VOCAB), by=np.zeros(VOCAB),
)
adam_m = {k: np.zeros_like(v) for k, v in net_params.items()}
adam_v = {k: np.zeros_like(v) for k, v in net_params.items()}
adam_t = 0
LR = 6e-3
B1, B2, EPS = 0.9, 0.999, 1e-8
START = VOCAB  # start-token index into Wemb

def softmax(x):
    x = x - x.max(axis=-1, keepdims=True)
    e = np.exp(x)
    return e / e.sum(axis=-1, keepdims=True)

def build_mask(stack_depth, t):
    """mask[i, tok] = True if token is a legal next choice for sample i."""
    remaining_after = MAX_LEN - (t + 1)
    mask = np.zeros((stack_depth.shape[0], VOCAB), dtype=bool)
    for tok in range(VOCAB):
        a = ARITY[tok]
        new_depth = stack_depth - 1 + a
        mask[:, tok] = new_depth <= remaining_after
    done = stack_depth == 0
    mask[done] = False
    mask[done, 0] = True
    return mask

def rollout_with_prevtok(batch_size, Wemb, Wxh, Whh, bh, Why, by):
    h = np.zeros((batch_size, HID))
    prev_tok = np.full(batch_size, START)
    stack = np.ones(batch_size, dtype=int)
    done = np.zeros(batch_size, dtype=bool)
    tokens = np.zeros((batch_size, MAX_LEN), dtype=int)
    cache = []
    prev_tok_hist = []
    for t in range(MAX_LEN):
        emb = Wemb[prev_tok]
        ctx = np.stack([stack / 5.0, np.full(batch_size, t / MAX_LEN)], axis=1)
        x_t = np.concatenate([emb, ctx], axis=1)
        h_prev = h
        pre = x_t @ Wxh + h_prev @ Whh + bh
        h = np.tanh(pre)
        logits = h @ Why + by
        mask = build_mask(stack, t)
        masked_logits = np.where(mask, logits, -1e9)
        probs = softmax(masked_logits)
        cumsum = np.cumsum(probs, axis=1)
        u = rng.random(batch_size)[:, None]
        action = (u < cumsum).argmax(axis=1)
        was_active = ~done
        tokens[was_active, t] = action[was_active]
        cache.append(dict(x_t=x_t, h_prev=h_prev, h=h, probs=probs, action=action, active=was_active.copy()))
        prev_tok_hist.append(prev_tok.copy())
        a_arity = np.array([ARITY[a] for a in action])
        new_stack = stack - 1 + a_arity
        stack = np.where(was_active, new_stack, stack)
        done = done | (stack == 0)
        prev_tok = np.where(was_active, action, prev_tok)
    valid = (stack == 0)
    lengths = np.array([c["active"] for c in cache]).T.sum(axis=1)
    return tokens, cache, prev_tok_hist, valid, lengths

def backward_and_update_v2(cache, advantage, prev_tok_hist, Wxh, Whh, Why):
    B = advantage.shape[0]
    grads = {k: np.zeros_like(v) for k, v in net_params.items()}
    dh_next = np.zeros((B, HID))
    for t in reversed(range(len(cache))):
        c = cache[t]
        onehot = np.zeros((B, VOCAB))
        onehot[np.arange(B), c["action"]] = 1.0
        dlogits = (c["probs"] - onehot) * advantage[:, None] * c["active"][:, None]
        grads["Why"] += c["h"].T @ dlogits
        grads["by"] += dlogits.sum(0)
        dh = dlogits @ Why.T + dh_next
        dpre = dh * (1 - c["h"] ** 2)
        grads["Wxh"] += c["x_t"].T @ dpre
        grads["Whh"] += c["h_prev"].T @ dpre
        grads["bh"] += dpre.sum(0)
        dx = dpre @ Wxh.T
        demb = dx[:, :EMB] * c["active"][:, None]
        np.add.at(grads["Wemb"], prev_tok_hist[t], demb)
        dh_next = dpre @ Whh.T
    return grads

def adam_step(grads, clip=5.0):
    global adam_t
    adam_t += 1
    for k in net_params:
        g = np.clip(grads[k], -clip, clip)
        adam_m[k] = B1 * adam_m[k] + (1 - B1) * g
        adam_v[k] = B2 * adam_v[k] + (1 - B2) * (g ** 2)
        mhat = adam_m[k] / (1 - B1 ** adam_t)
        vhat = adam_v[k] / (1 - B2 ** adam_t)
        net_params[k] -= LR * mhat / (np.sqrt(vhat) + EPS)

# =======================================================================
# Reward function
# =======================================================================
def make_reward_fn(F_col, n_sub=500):
    idx = rng.choice(len(df), size=n_sub, replace=False)
    m1s = df["m1"].values[idx]; m2s = df["m2"].values[idx]
    rs = df["r"].values[idx]; ys = df[F_col].values[idx]
    logy = np.log(ys)
    def reward(tokens, length):
        toks = tokens[:length].tolist()
        try:
            with np.errstate(all="ignore"):
                pred = eval_prefix(toks, m1s, m2s, rs)
            if np.isscalar(pred) or pred.shape != ys.shape:
                return 0.0, np.inf
            if not np.all(np.isfinite(pred)) or np.any(pred <= 0):
                return 0.0, np.inf
            abs_err = np.abs(np.log(pred) - logy)
            if not np.all(np.isfinite(abs_err)):
                return 0.0, np.inf
            # robust to a handful of noise-floor-clipped outlier measurements:
            # trimmed RMSE over the best 90% of residuals
            trimmed = np.sort(abs_err)[: int(0.9 * len(abs_err))]
            nrmse = np.sqrt(np.mean(trimmed ** 2))
            if not np.isfinite(nrmse):
                return 0.0, np.inf
            r = 1.0 / (1.0 + nrmse)
            return r, nrmse
        except Exception:
            return 0.0, np.inf
    return reward

# =======================================================================
# Training loop: risk-seeking policy gradient (top-epsilon of each batch)
# =======================================================================
def train_dsr(F_col, label, n_iters=150, batch_size=300, epsilon=0.15):
    Wemb = init(VOCAB + 1, EMB); Wxh = init(IN, HID); Whh = init(HID, HID)
    bh = np.zeros(HID); Why = init(HID, VOCAB); by = np.zeros(VOCAB)
    net_params["Wemb"], net_params["Wxh"], net_params["Whh"] = Wemb, Wxh, Whh
    net_params["bh"], net_params["Why"], net_params["by"] = bh, Why, by
    for k in adam_m: adam_m[k][:] = 0
    for k in adam_v: adam_v[k][:] = 0
    global adam_t
    adam_t = 0

    reward_fn = make_reward_fn(F_col)
    best_reward, best_expr, best_nrmse = -1, None, np.inf
    history = []

    for it in range(n_iters):
        tokens, cache, prev_tok_hist, valid, lengths = rollout_with_prevtok(
            batch_size, net_params["Wemb"], net_params["Wxh"], net_params["Whh"],
            net_params["bh"], net_params["Why"], net_params["by"])
        rewards = np.zeros(batch_size)
        for i in range(batch_size):
            if not valid[i]:
                rewards[i] = 0.0
                continue
            r, nrmse = reward_fn(tokens[i], lengths[i])
            rewards[i] = r
            if r > best_reward:
                best_reward, best_nrmse = r, nrmse
                best_expr = prefix_to_string(tokens[i, :lengths[i]].tolist())

        thresh = np.quantile(rewards, 1 - epsilon)
        keep = rewards >= thresh
        if keep.sum() < 2:
            keep = rewards >= np.quantile(rewards, 0.5)
        advantage = np.where(keep, rewards - thresh, 0.0)

        grads = backward_and_update_v2(cache, advantage, prev_tok_hist,
                                        net_params["Wxh"], net_params["Whh"], net_params["Why"])
        adam_step(grads)

        history.append((float(rewards.mean()), float(rewards.max()), float(best_reward)))
        if it % 15 == 0 or it == n_iters - 1:
            print(f"  [{label}] iter {it:3d}  batch_mean_R={rewards.mean():.3f}  "
                  f"batch_max_R={rewards.max():.3f}  best_so_far={best_reward:.3f}  "
                  f"best_expr={best_expr}")

    return {"label": label, "best_reward": float(best_reward), "best_nrmse": float(best_nrmse),
            "best_expr": best_expr, "history": history}

print("=== Deep Symbolic Regression: RNN policy trained via risk-seeking REINFORCE ===")
res_obs = train_dsr("F_obs", "raw F_obs")
res_vae = train_dsr("F_vae", "VAE-denoised F_vae")

print("\nFinal discovered expressions:")
print("  From raw noisy data    :", res_obs["best_expr"], f"(reward={res_obs['best_reward']:.3f})")
print("  From VAE-denoised data :", res_vae["best_expr"], f"(reward={res_vae['best_reward']:.3f})")

with open(DATA / "dsr_results.json", "w") as f:
    json.dump({"raw": {k: v for k, v in res_obs.items() if k != "history"},
               "vae_denoised": {k: v for k, v in res_vae.items() if k != "history"}}, f, indent=2)

fig, ax = plt.subplots(figsize=(7, 4.5))
ax.plot([h[2] for h in res_obs["history"]], label="raw F_obs: best reward so far", color="#c0392b")
ax.plot([h[2] for h in res_vae["history"]], label="VAE-denoised F_vae: best reward so far", color="#2471a3")
ax.plot([h[0] for h in res_obs["history"]], "--", alpha=0.4, color="#c0392b", label="raw: batch-mean reward")
ax.plot([h[0] for h in res_vae["history"]], "--", alpha=0.4, color="#2471a3", label="VAE: batch-mean reward")
ax.set_xlabel("training iteration"); ax.set_ylabel("reward  =  1 / (1 + NRMSE)")
ax.set_title("Deep Symbolic Regression: RNN policy converging via REINFORCE")
ax.legend(fontsize=9)
plt.tight_layout()
plt.savefig(FIG / "dsr_training_curve.png", dpi=160)
print("Saved figures/dsr_training_curve.png")
