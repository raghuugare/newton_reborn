"""
05_evaluation_extrapolation.py
-------------------------------
The payoff comparison: once we have a closed-form candidate law
    F_hat = G_fit * m1 * m2 / r^2
(discovered from VAE-denoised data via sparse power-law regression AND
independently rediscovered, algebraically equivalent, by the from-scratch
genetic-programming search), how does it compare to the MLP black box --
especially far outside the training distribution, which is exactly the
regime a real scientific law must survive and a black box was never asked
to?
"""
import numpy as np
import pandas as pd
import json
from pathlib import Path
from sklearn.neural_network import MLPRegressor
from sklearn.metrics import r2_score
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
FIG = ROOT / "figures"

df = pd.read_csv(DATA / "gravity_lab_data_with_vae.csv")
with open(DATA / "power_law_discovery.json") as f:
    disco = json.load(f)
G_fit = disco["vae_denoised"]["G_fit"]

# retrain the same MLP baseline (fast) for a head-to-head comparison
X = np.log(df[["m1", "m2", "r"]].values)
y = np.log(df["F_obs"].values)
mlp = MLPRegressor(hidden_layer_sizes=(64, 64), activation="tanh",
                    alpha=1e-4, max_iter=3000, random_state=0).fit(X, y)

def symbolic_law(m1, m2, r):
    return G_fit * m1 * m2 / r**2

regimes = {
    "in-range\n(training-like)": (0.5, 50, 0.5, 50, 0.5, 50),
    "10x beyond\ntraining range": (500, 2000, 500, 2000, 100, 500),
    "1000x beyond\ntraining range": (1e4, 1e6, 1e4, 1e6, 1e3, 1e5),
}
rng = np.random.default_rng(11)
rows = []
for name, (m1lo, m1hi, m2lo, m2hi, rlo, rhi) in regimes.items():
    n = 2000
    m1v = np.exp(rng.uniform(np.log(m1lo), np.log(m1hi), n))
    m2v = np.exp(rng.uniform(np.log(m2lo), np.log(m2hi), n))
    rv = np.exp(rng.uniform(np.log(rlo), np.log(rhi), n))
    F_true = m1v * m2v / rv**2

    pred_mlp = np.exp(mlp.predict(np.log(np.column_stack([m1v, m2v, rv]))))
    pred_sym = symbolic_law(m1v, m2v, rv)

    r2_mlp = r2_score(np.log(F_true), np.log(pred_mlp))
    r2_sym = r2_score(np.log(F_true), np.log(pred_sym))
    err_mlp = np.median(np.abs(np.log(pred_mlp) - np.log(F_true)))
    err_sym = np.median(np.abs(np.log(pred_sym) - np.log(F_true)))
    rows.append({"regime": name, "R2_MLP": r2_mlp, "R2_symbolic": r2_sym,
                 "median_log_error_MLP": err_mlp, "median_log_error_symbolic": err_sym})
    print(f"{name:>28s} | MLP R2={r2_mlp:6.3f} (typ. x{np.exp(err_mlp):5.1f} off)  |  "
          f"Symbolic R2={r2_sym:6.3f} (typ. x{np.exp(err_sym):5.2f} off)")

results = pd.DataFrame(rows)
results.to_csv(DATA / "final_comparison.csv", index=False)

fig, ax = plt.subplots(figsize=(7.5, 4.8))
x = np.arange(len(results))
w = 0.35
ax.bar(x - w/2, results["R2_MLP"], width=w, label="Neural network (black box)", color="#c0392b")
ax.bar(x + w/2, results["R2_symbolic"], width=w, label="Discovered symbolic law", color="#2471a3")
ax.set_xticks(x); ax.set_xticklabels(results["regime"])
ax.set_ylabel("R$^2$ (log F, vs. true law)")
ax.set_ylim(0, 1.05)
ax.axhline(1.0, color="gray", lw=0.8, ls=":")
ax.set_title("Black-box NN vs. discovered symbolic law under extrapolation")
ax.legend()
plt.tight_layout()
plt.savefig(FIG / "final_comparison.png", dpi=160)
print("\nSaved figures/final_comparison.png")
print(f"\nDiscovered law:  F = {G_fit:.3f} * m1 * m2 / r^2   (true G = 1.000 in these normalized units)")
