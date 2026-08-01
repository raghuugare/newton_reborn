"""
02_baseline_mlp.py
-------------------
The "easy way out": a plain neural network black box that fits F given
(m1, m2, r) very accurately INSIDE the range of the training data, but
gives us no insight into *why*, and quietly falls apart when asked to
extrapolate to conditions no lab ever tested (e.g. planetary distances).
This motivates the rest of the project: we want a model that is not just
accurate, but *interpretable* and *extrapolatable* -- a real law.
"""
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.neural_network import MLPRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import r2_score, mean_squared_error
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
FIG = ROOT / "figures"
FIG.mkdir(exist_ok=True)

df = pd.read_csv(DATA / "gravity_lab_data_full.csv")

# Work in log-space: strictly positive quantities, and it puts the huge
# dynamic range (1e-6 to 1e4) on a scale a small MLP can actually learn.
X = np.log(df[["m1", "m2", "r"]].values)
y = np.log(df["F_obs"].values)

X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0)

mlp = MLPRegressor(hidden_layer_sizes=(64, 64), activation="tanh",
                    alpha=1e-4, max_iter=3000, random_state=0)
mlp.fit(X_train, y_train)

pred_test = mlp.predict(X_test)
r2 = r2_score(y_test, pred_test)
rmse = np.sqrt(mean_squared_error(y_test, pred_test))
print(f"[MLP baseline] held-out R^2 (log F) = {r2:.4f}   RMSE(log F) = {rmse:.4f}")

# --- Extrapolation stress test -----------------------------------------
# Training range was m1,m2 in [0.1,100], r in [0.5,50] (normalized units).
# Now ask it about masses/distances 10-1000x outside that range, where the
# TRUE law still trivially applies (F = m1 m2 / r^2), and compare.
rng = np.random.default_rng(7)
m1_ex = np.exp(rng.uniform(np.log(1e4), np.log(1e6), size=2000))
m2_ex = np.exp(rng.uniform(np.log(1e4), np.log(1e6), size=2000))
r_ex = np.exp(rng.uniform(np.log(1e3), np.log(1e5), size=2000))
F_true_ex = m1_ex * m2_ex / r_ex**2

X_ex = np.log(np.column_stack([m1_ex, m2_ex, r_ex]))
pred_ex = np.exp(mlp.predict(X_ex))

extrap_r2 = r2_score(np.log(F_true_ex), np.log(pred_ex))
median_mult_error = np.median(np.abs(np.log(pred_ex) - np.log(F_true_ex)))
print(f"[MLP baseline] EXTRAPOLATION R^2 (log F), ~100-1000x beyond training range = {extrap_r2:.4f}")
print(f"[MLP baseline] EXTRAPOLATION median |log-error| = {median_mult_error:.3f} "
      f"(i.e. typical prediction off by a factor of {np.exp(median_mult_error):.1f}x)")

fig, axes = plt.subplots(1, 2, figsize=(11, 4.5))
axes[0].scatter(y_test, pred_test, s=4, alpha=0.3, color="#3b6fa0")
lims = [y_test.min(), y_test.max()]
axes[0].plot(lims, lims, "k--", lw=1)
axes[0].set_xlabel("log F (true, in-range)")
axes[0].set_ylabel("log F (MLP prediction)")
axes[0].set_title(f"In-range fit  (R$^2$={r2:.3f})")

axes[1].scatter(np.log(F_true_ex), np.log(pred_ex), s=4, alpha=0.3, color="#c0392b")
lims2 = [np.log(F_true_ex).min(), np.log(F_true_ex).max()]
axes[1].plot(lims2, lims2, "k--", lw=1)
axes[1].set_xlabel("log F (true, extrapolated regime)")
axes[1].set_ylabel("log F (MLP prediction)")
axes[1].set_title(f"Extrapolation  (R$^2$={extrap_r2:.3f})")
plt.tight_layout()
plt.savefig(FIG / "mlp_baseline_extrapolation.png", dpi=160)
print("Saved figures/mlp_baseline_extrapolation.png")

pd.DataFrame({
    "r2_in_range": [r2], "rmse_in_range": [rmse], "r2_extrapolation": [extrap_r2]
}).to_csv(DATA / "mlp_baseline_metrics.csv", index=False)
