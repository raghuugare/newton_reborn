"""
03_vae_numpy.py
----------------
The centerpiece of this project: a Variational Autoencoder, implemented
from scratch in NumPy (forward pass + hand-derived backward pass + Adam),
trained on the noisy worldwide lab measurements.

Why a VAE here?
Each observation is a 4-vector  x = [log m1, log m2, log r, log F_obs].
Because F_obs is (noisily) determined by m1, m2, r through a smooth,
low-dimensional physical law, the *clean* data would lie almost exactly on
a 3-D manifold inside this 4-D space. Per-observation measurement noise
pushes points off that manifold in essentially random, uncorrelated
directions. A VAE trained to reconstruct x through a bottleneck is forced
to spend its limited latent capacity on the *shared, repeatable* structure
across the dataset -- the physical law -- rather than on idiosyncratic
per-sample noise. Its reconstruction therefore acts as a learned denoiser,
and its latent code gives us an unsupervised, low-dimensional coordinate
system for the experiment space that we can inspect for physical meaning.

Concretely we:
  1. Train VAE(x) -> ELBO = reconstruction MSE + beta * KL(q(z|x) || N(0,I))
  2. Use the decoder's reconstruction of F as a denoised estimate F_vae
  3. Show F_vae tracks the hidden F_true oracle much better than F_obs does
  4. Inspect the 2-D latent space for physically meaningful structure
  5. Sample fresh z ~ N(0,I), decode, and sanity-check that GENERATED
     virtual experiments respect m1*m2/r^2 -- evidence the VAE learned the
     conservation law, not just how to copy its inputs.
"""
import numpy as np
import pandas as pd
from pathlib import Path
import matplotlib.pyplot as plt

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
FIG = ROOT / "figures"
FIG.mkdir(exist_ok=True)

rng = np.random.default_rng(0)

# ---------------------------------------------------------------------
# Data prep: work with standardized log-features
# ---------------------------------------------------------------------
df = pd.read_csv(DATA / "gravity_lab_data_full.csv")
X_raw = np.log(df[["m1", "m2", "r", "F_obs"]].values)          # (N, 4)
mu_x, sd_x = X_raw.mean(0), X_raw.std(0)
X = (X_raw - mu_x) / sd_x

N, D = X.shape
train_idx, test_idx = train_test_split_idx = np.split(
    rng.permutation(N), [int(0.85 * N)]
)
X_train, X_test = X[train_idx], X[test_idx]

# ---------------------------------------------------------------------
# VAE architecture (all NumPy, hand-rolled autodiff for this fixed graph)
#   encoder: D -> H -> (mu_z, logvar_z), latent dim = LATENT
#   decoder: LATENT -> H -> D
# ---------------------------------------------------------------------
H = 32
LATENT = 3            # matches the 3 true physical degrees of freedom (m1, m2, r)
BETA = 0.4             # beta-VAE weight: strong enough to squeeze idiosyncratic noise
LR = 2e-3
EPOCHS = 600
BATCH = 256

def init_layer(fan_in, fan_out):
    limit = np.sqrt(6.0 / (fan_in + fan_out))
    return rng.uniform(-limit, limit, size=(fan_in, fan_out)), np.zeros(fan_out)

# Encoder params
W1, b1 = init_layer(D, H)
Wmu, bmu = init_layer(H, LATENT)
Wlv, blv = init_layer(H, LATENT)
# Decoder params
W2, b2 = init_layer(LATENT, H)
W3, b3 = init_layer(H, D)

params = dict(W1=W1, b1=b1, Wmu=Wmu, bmu=bmu, Wlv=Wlv, blv=blv,
              W2=W2, b2=b2, W3=W3, b3=b3)

# Adam state
adam_m = {k: np.zeros_like(v) for k, v in params.items()}
adam_v = {k: np.zeros_like(v) for k, v in params.items()}
adam_t = 0
BETA1, BETA2, EPS = 0.9, 0.999, 1e-8

def tanh(x):
    return np.tanh(x)

def dtanh(a):  # a = tanh(x) already
    return 1 - a**2

def forward(x_batch, eps_noise):
    """Full VAE forward pass; eps_noise is the reparameterization noise."""
    h1 = tanh(x_batch @ params["W1"] + params["b1"])                  # (B,H)
    z_mu = h1 @ params["Wmu"] + params["bmu"]                          # (B,L)
    z_logvar = h1 @ params["Wlv"] + params["blv"]                     # (B,L)
    z_std = np.exp(0.5 * z_logvar)
    z = z_mu + eps_noise * z_std                                       # reparameterization trick

    h2 = tanh(z @ params["W2"] + params["b2"])                         # (B,H)
    x_hat = h2 @ params["W3"] + params["b3"]                           # (B,D)

    cache = dict(x=x_batch, h1=h1, z_mu=z_mu, z_logvar=z_logvar,
                 z_std=z_std, z=z, eps=eps_noise, h2=h2, x_hat=x_hat)
    return x_hat, cache

def loss_and_grads(cache):
    x, x_hat = cache["x"], cache["x_hat"]
    B = x.shape[0]
    recon_err = x_hat - x
    recon_loss = np.mean(np.sum(recon_err**2, axis=1))
    z_mu, z_logvar = cache["z_mu"], cache["z_logvar"]
    kl = -0.5 * np.mean(np.sum(1 + z_logvar - z_mu**2 - np.exp(z_logvar), axis=1))
    total = recon_loss + BETA * kl

    # ---- backward pass ----
    dxhat = 2.0 * recon_err / B                                        # d recon_loss / d x_hat
    dW3 = cache["h2"].T @ dxhat
    db3 = dxhat.sum(0)
    dh2 = dxhat @ params["W3"].T
    dpre_h2 = dh2 * dtanh(cache["h2"])
    dW2 = cache["z"].T @ dpre_h2
    db2 = dpre_h2.sum(0)
    dz = dpre_h2 @ params["W2"].T

    # reparameterization: z = mu + eps * std, std = exp(0.5*logvar)
    dz_mu_recon = dz.copy()
    dz_std = dz * cache["eps"]
    dz_logvar_recon = dz_std * 0.5 * cache["z_std"]

    # KL grads (mean over batch)
    dz_mu_kl = z_mu / B
    dz_logvar_kl = 0.5 * (np.exp(z_logvar) - 1) / B

    dz_mu = dz_mu_recon + BETA * dz_mu_kl
    dz_logvar = dz_logvar_recon + BETA * dz_logvar_kl

    dWmu = cache["h1"].T @ dz_mu
    dbmu = dz_mu.sum(0)
    dWlv = cache["h1"].T @ dz_logvar
    dblv = dz_logvar.sum(0)

    dh1 = dz_mu @ params["Wmu"].T + dz_logvar @ params["Wlv"].T
    dpre_h1 = dh1 * dtanh(cache["h1"])
    dW1 = cache["x"].T @ dpre_h1
    db1 = dpre_h1.sum(0)

    grads = dict(W1=dW1, b1=db1, Wmu=dWmu, bmu=dbmu, Wlv=dWlv, blv=dblv,
                 W2=dW2, b2=db2, W3=dW3, b3=db3)
    return total, recon_loss, kl, grads

def adam_step():
    global adam_t
    adam_t += 1
    for k in params:
        adam_m[k] = BETA1 * adam_m[k] + (1 - BETA1) * grads[k]
        adam_v[k] = BETA2 * adam_v[k] + (1 - BETA2) * (grads[k]**2)
        mhat = adam_m[k] / (1 - BETA1**adam_t)
        vhat = adam_v[k] / (1 - BETA2**adam_t)
        params[k] -= LR * mhat / (np.sqrt(vhat) + EPS)

# ---------------------------------------------------------------------
# Training loop
# ---------------------------------------------------------------------
history = []
n_train = X_train.shape[0]
for epoch in range(EPOCHS):
    perm = rng.permutation(n_train)
    ep_recon, ep_kl, nb = 0.0, 0.0, 0
    for start in range(0, n_train, BATCH):
        idx = perm[start:start + BATCH]
        xb = X_train[idx]
        eps_noise = rng.normal(size=(xb.shape[0], LATENT))
        x_hat, cache = forward(xb, eps_noise)
        total, recon_loss, kl, grads = loss_and_grads(cache)
        adam_step()
        ep_recon += recon_loss; ep_kl += kl; nb += 1
    history.append((ep_recon / nb, ep_kl / nb))
    if epoch % 50 == 0 or epoch == EPOCHS - 1:
        print(f"epoch {epoch:4d}  recon={ep_recon/nb:.4f}  KL={ep_kl/nb:.4f}")

# ---------------------------------------------------------------------
# Evaluate: does the VAE reconstruction denoise F better than raw F_obs?
# We deterministically encode with z = mu (no sampling noise) at eval time.
# ---------------------------------------------------------------------
def encode_decode(x_batch):
    h1 = tanh(x_batch @ params["W1"] + params["b1"])
    z_mu = h1 @ params["Wmu"] + params["bmu"]
    h2 = tanh(z_mu @ params["W2"] + params["b2"])
    x_hat = h2 @ params["W3"] + params["b3"]
    return x_hat, z_mu

X_hat_all, Z_all = encode_decode(X)
X_hat_unstd = X_hat_all * sd_x + mu_x    # back to log-space
F_vae = np.exp(X_hat_unstd[:, 3])
F_obs = df["F_obs"].values
F_true = df["F_true"].values

mse_obs = np.mean((np.log(F_obs) - np.log(F_true))**2)
mse_vae = np.mean((np.log(F_vae) - np.log(F_true))**2)
print(f"\nMSE(log F_obs, log F_true) [raw noisy data]      = {mse_obs:.4f}")
print(f"MSE(log F_vae, log F_true) [VAE-denoised estimate] = {mse_vae:.4f}")
print(f"Noise reduction: {100*(1 - mse_vae/mse_obs):.1f}% lower log-MSE after VAE denoising")

df["F_vae"] = F_vae
for i in range(LATENT):
    df[f"z{i+1}"] = Z_all[:, i]

# quick PCA (2 components) of the latent code, purely for 2D visualization
Zc = Z_all - Z_all.mean(0)
U, S, Vt = np.linalg.svd(Zc, full_matrices=False)
Z_pca = Zc @ Vt[:2].T
df["zpc1"], df["zpc2"] = Z_pca[:, 0], Z_pca[:, 1]
df.to_csv(DATA / "gravity_lab_data_with_vae.csv", index=False)

# ---------------------------------------------------------------------
# Latent space inspection: color by physically meaningful combinations
# ---------------------------------------------------------------------
fig, axes = plt.subplots(1, 3, figsize=(15, 4.3))
sub = df.sample(4000, random_state=2)
sc0 = axes[0].scatter(sub["zpc1"], sub["zpc2"], c=np.log(sub["F_true"]), cmap="viridis", s=6)
axes[0].set_title("Latent space (PCA-2D) colored by log F_true")
plt.colorbar(sc0, ax=axes[0])
sc1 = axes[1].scatter(sub["zpc1"], sub["zpc2"], c=np.log(sub["m1"] * sub["m2"]), cmap="magma", s=6)
axes[1].set_title("Latent space colored by log(m1*m2)")
plt.colorbar(sc1, ax=axes[1])
sc2 = axes[2].scatter(sub["zpc1"], sub["zpc2"], c=np.log(sub["r"]), cmap="plasma", s=6)
axes[2].set_title("Latent space colored by log r")
plt.colorbar(sc2, ax=axes[2])
for ax in axes:
    ax.set_xlabel("latent PC1"); ax.set_ylabel("latent PC2")
plt.tight_layout()
plt.savefig(FIG / "vae_latent_space.png", dpi=160)
print("Saved figures/vae_latent_space.png")

# denoising scatter comparison
fig2, axes2 = plt.subplots(1, 2, figsize=(11, 4.5))
s = df.sample(3000, random_state=3)
axes2[0].scatter(np.log(s["F_true"]), np.log(s["F_obs"]), s=4, alpha=0.25, color="#c0392b")
lims = [np.log(df["F_true"]).min(), np.log(df["F_true"]).max()]
axes2[0].plot(lims, lims, "k--", lw=1)
axes2[0].set_title(f"Raw noisy F_obs vs truth\n(log-MSE={mse_obs:.3f})")
axes2[0].set_xlabel("log F_true"); axes2[0].set_ylabel("log F_obs")

axes2[1].scatter(np.log(s["F_true"]), np.log(s["F_vae"]), s=4, alpha=0.25, color="#2471a3")
axes2[1].plot(lims, lims, "k--", lw=1)
axes2[1].set_title(f"VAE-denoised F_vae vs truth\n(log-MSE={mse_vae:.3f})")
axes2[1].set_xlabel("log F_true"); axes2[1].set_ylabel("log F_vae")
plt.tight_layout()
plt.savefig(FIG / "vae_denoising.png", dpi=160)
print("Saved figures/vae_denoising.png")

# ---------------------------------------------------------------------
# Generative sanity check: sample brand-new virtual experiments from the
# prior z ~ N(0, I), decode them, and see whether they respect F=m1 m2/r^2
# ---------------------------------------------------------------------
z_prior = rng.normal(size=(3000, LATENT))
h2 = tanh(z_prior @ params["W2"] + params["b2"])
x_gen_std = h2 @ params["W3"] + params["b3"]
x_gen = x_gen_std * sd_x + mu_x
m1_g, m2_g, r_g, F_g = np.exp(x_gen[:, 0]), np.exp(x_gen[:, 1]), np.exp(x_gen[:, 2]), np.exp(x_gen[:, 3])
F_g_expected = m1_g * m2_g / r_g**2
gen_corr = np.corrcoef(np.log(F_g), np.log(F_g_expected))[0, 1]
print(f"\n[Generative check] correlation between decoded log F and m1*m2/r^2 "
      f"for PURELY PRIOR-SAMPLED virtual experiments: r = {gen_corr:.3f}")

pd.DataFrame({
    "mse_obs_logF": [mse_obs], "mse_vae_logF": [mse_vae],
    "noise_reduction_pct": [100*(1 - mse_vae/mse_obs)],
    "generative_consistency_corr": [gen_corr],
}).to_csv(DATA / "vae_metrics.csv", index=False)

np.savez(DATA / "vae_training_history.npz",
         recon=[h[0] for h in history], kl=[h[1] for h in history])

fig3, ax3 = plt.subplots(figsize=(6, 4))
ax3.plot([h[0] for h in history], label="reconstruction loss")
ax3.plot([h[1] for h in history], label="KL divergence")
ax3.set_xlabel("epoch"); ax3.set_ylabel("loss"); ax3.legend()
ax3.set_title("VAE training curve (ELBO components)")
plt.tight_layout()
plt.savefig(FIG / "vae_training_curve.png", dpi=160)
print("Saved figures/vae_training_curve.png")
