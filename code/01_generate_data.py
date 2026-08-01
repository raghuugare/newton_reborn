"""
01_generate_data.py
--------------------
"Newton, reborn today, has no calculus yet -- but the world's physics labs
keep emailing him force-vs-mass-vs-distance measurements."

We simulate a population of independent laboratories around the world, each
measuring the attractive force F between two masses m1, m2 separated by a
distance r. Internally we use the TRUE law

        F_true = m1 * m2 / r^2        (normalized units, G = 1)

and corrupt it with realistic, heteroscedastic measurement noise that varies
lab-to-lab (cheap vs. precision equipment, small calibration bias, an
additive noise floor). Newton never sees F_true or the functional form --
only (lab, country, m1, m2, r, F_obs). We keep F_true in the file ONLY as a
hidden evaluation oracle (dropped before any model ever "looks" at the data).
"""
import numpy as np
import pandas as pd
from pathlib import Path

rng = np.random.default_rng(42)

OUT_DIR = Path(__file__).resolve().parents[1] / "data"
OUT_DIR.mkdir(parents=True, exist_ok=True)

# ---------------------------------------------------------------------
# 1. A roster of 24 fictitious worldwide labs with heterogeneous quality
# ---------------------------------------------------------------------
countries = [
    "Kenya", "Norway", "Brazil", "Japan", "India", "Canada", "Chile", "Egypt",
    "Germany", "New Zealand", "South Korea", "Nigeria", "Mexico", "Finland",
    "Vietnam", "Peru", "Poland", "Australia", "Morocco", "Sweden",
    "Argentina", "Thailand", "Portugal", "Indonesia",
]
n_labs = len(countries)

# Each lab has: a noise "quality" (relative std of measurement noise),
# a tiny fixed calibration bias, and an additive noise floor.
lab_quality = rng.uniform(0.015, 0.14, size=n_labs)          # relative noise std
lab_bias = 1.0 + rng.normal(0, 0.01, size=n_labs)             # +/-1% calibration
lab_floor = rng.uniform(1e-4, 3e-3, size=n_labs)              # additive noise floor

labs = pd.DataFrame({
    "lab_id": np.arange(n_labs),
    "country": countries,
    "lab_quality": lab_quality,
    "lab_bias": lab_bias,
    "lab_floor": lab_floor,
})

# ---------------------------------------------------------------------
# 2. Sample experiment conditions (masses, distance) in normalized units.
#    Log-uniform sampling => experiments span several orders of magnitude,
#    like real gravity experiments do (tabletop torsion balances up to
#    planetary-scale reasoning).
# ---------------------------------------------------------------------
N_TOTAL = 20000

lab_id = rng.integers(0, n_labs, size=N_TOTAL)
m1 = np.exp(rng.uniform(np.log(0.1), np.log(100.0), size=N_TOTAL))
m2 = np.exp(rng.uniform(np.log(0.1), np.log(100.0), size=N_TOTAL))
r = np.exp(rng.uniform(np.log(0.5), np.log(50.0), size=N_TOTAL))

F_true = m1 * m2 / r**2

quality = lab_quality[lab_id]
bias = lab_bias[lab_id]
floor = lab_floor[lab_id]

# Multiplicative (instrument-precision) noise + small additive noise floor
mult_noise = rng.normal(0, quality, size=N_TOTAL)
add_noise = rng.normal(0, floor, size=N_TOTAL)
F_obs = F_true * bias * (1.0 + mult_noise) + add_noise
F_obs = np.clip(F_obs, 1e-6, None)  # forces are recorded as positive magnitudes

df = pd.DataFrame({
    "lab_id": lab_id,
    "country": [countries[i] for i in lab_id],
    "m1": m1,
    "m2": m2,
    "r": r,
    "F_obs": F_obs,
    "F_true": F_true,   # HIDDEN ORACLE -- for evaluation plots only, never fed to any model
})

df.to_csv(OUT_DIR / "gravity_lab_data_full.csv", index=False)
df.sample(2000, random_state=1).sort_index().to_csv(OUT_DIR / "gravity_lab_data_sample.csv", index=False)
labs.to_csv(OUT_DIR / "lab_roster.csv", index=False)

print(f"Generated {N_TOTAL} noisy observations from {n_labs} simulated labs.")
print(df[["m1", "m2", "r", "F_obs", "F_true"]].describe())
