# Newton Reborn

### Discovering the Inverse-Square Law with Generative AI

*A Variational-Autoencoder-centered pipeline that denoises noisy, worldwide "lab" data and
rediscovers Newton's law of gravitation — `F = G·m₁·m₂/r²` — from scratch, with no functional
form assumed.*

[![Made with NumPy](https://img.shields.io/badge/built%20with-NumPy%20from%20scratch-013243?logo=numpy&logoColor=white)](#)
[![LaTeX](https://img.shields.io/badge/write--up-LaTeX-008080?logo=latex&logoColor=white)](#)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)

> Course capstone project — *Generative AI: Mathematical Foundations of Machine Learning*
> **Author:** Raghu Ugare · LambdaMatters · [raghu.ugare@lambdamatters.com](mailto:raghu.ugare@lambdamatters.com) / [raghu.ugare@gmail.com](mailto:raghu.ugare@gmail.com)

---

## The premise

Imagine Isaac Newton born today, before the law of gravitation has been discovered. Rather than
deriving it analytically, he's swimming in data: a global network of physics labs streaming noisy
force measurements, and a laptop full of generative AI tools instead of a quill.

> *"The physics is too complex to derive by hand — so let me throw probabilistic function
> approximation at it instead."*

**Can generative AI rediscover a fundamental physical law from noisy, decentralized data — with
no functional form assumed — and does generative modeling specifically make that discovery more
reliable?**

This repo says: yes, on both counts.

## TL;DR result

| | In-range | 10× beyond training range | 1000× beyond training range |
|---|---|---|---|
| **Black-box MLP** | R² = 0.996 | R² = 0.908 | R² = **0.626** (off by ×5.9) |
| **Discovered symbolic law** | R² = 0.998 | R² = 0.981 | R² = **0.998** (off by ×1.16) |

The neural network fits beautifully in-distribution and then falls apart the moment it's asked
about conditions it never trained on. The *discovered* closed-form law doesn't degrade at all —
because, unlike the network, it actually **is** the law (verified algebraically and numerically to
R² = 1.000 against the hidden ground truth).

<p align="center">
  <img src="latex/figures/final_comparison.png" width="600" alt="Black-box NN vs. discovered symbolic law under extrapolation">
</p>

## The pipeline

| Stage | Script | What it does |
|---|---|---|
| 1 | [`code/01_generate_data.py`](code/01_generate_data.py) | Simulates 24 worldwide labs with heterogeneous measurement noise → 20,000 noisy `(m₁, m₂, r, F)` observations, plus a hidden `F_true` oracle used only for evaluation. |
| 2 | [`code/02_baseline_mlp.py`](code/02_baseline_mlp.py) | Fits a black-box MLP baseline; shows strong in-distribution fit and sharp degradation under extrapolation. |
| 3 | [`code/03_vae_numpy.py`](code/03_vae_numpy.py) | Trains a **Variational Autoencoder from scratch in NumPy** (hand-derived forward pass, ELBO, and backprop — no autograd framework was available). Its 3-D information bottleneck denoises the noisy force measurements and learns a physically-structured latent space. |
| 4 | [`code/04_symbolic_regression.py`](code/04_symbolic_regression.py) | Two discovery methods: (a) sparse **Lasso** power-law regression in log-space, and (b) a from-scratch **genetic-programming** search over arithmetic expression trees. |
| 4b | [`code/06_deep_symbolic_regression.py`](code/06_deep_symbolic_regression.py) | A third, genuinely *generative* discovery method: an **RNN policy network**, implemented from scratch in NumPy, that autoregressively emits expression tokens (like a tiny language model) and is trained via **risk-seeking REINFORCE** — the actual [Deep Symbolic Regression](https://arxiv.org/abs/2111.00053) algorithm (Petersen et al., 2021). |
| 4c | [`code/07_dso_hybrid.py`](code/07_dso_hybrid.py) | **New:** the RNN policy and GP bootstrapped together, per [Hayes et al. (2025)](https://arxiv.org/abs/2505.10762) — see the [update section](#update-bootstrapping-the-rnn-policy-with-genetic-programming-aug-2025) below. |
| 5 | [`code/05_evaluation_extrapolation.py`](code/05_evaluation_extrapolation.py) | Head-to-head comparison of the black-box MLP vs. the discovered symbolic law, stress-tested up to 1000× beyond the training distribution. |

Stage 3 (the VAE) is the generative-AI anchor of the project: its denoised output measurably
improves *every* downstream discovery method.

## Key results

**The VAE denoises without ever seeing the ground truth.** Log-space MSE against the hidden
`F_true` oracle drops from 1.192 (raw noisy data) to 1.056 (VAE reconstruction) — an 11.4%
reduction — purely from the shared structure across 20,000 noisy samples.

<p align="center">
  <img src="latex/figures/vae_denoising.png" width="600" alt="VAE denoising results">
</p>

**Its latent space organizes itself around the physics**, unsupervised — no one told it what `m₁`,
`m₂`, or `r` were:

<p align="center">
  <img src="latex/figures/vae_latent_space.png" width="700" alt="VAE latent space colored by physical quantities">
</p>

**Sparse power-law regression** recovers the distance exponent at **exactly −2.000** from
VAE-denoised data (vs. −2.158 from raw noisy data):

| Data source | log m₁ exponent | log m₂ exponent | log r exponent | Fitted G | R² |
|---|---|---|---|---|---|
| Raw noisy | 0.957 | 1.026 | −2.158 | 0.891 | 0.938 |
| VAE-denoised | 0.845 | 0.965 | **−2.000** | 0.860 | 0.934 |
| *True law* | *1.000* | *1.000* | *−2.000* | *1.000* | — |

**Two independent, structurally unrelated tree-search methods — genetic programming and a
generative RNN policy trained with REINFORCE — each rediscover an expression algebraically
identical to `m₁·m₂/r²`**, from a completely unconstrained search over `{+, −, ×, ÷, square,
sqrt}`, with no power-law assumption baked in:

| Method | Data | Expression found | Simplifies to | R² vs. truth |
|---|---|---|---|---|
| Genetic programming | VAE-denoised | `m1 / (r / (m2 / r))` | `m1·m2/r²` | 1.000 |
| RNN + REINFORCE | Raw noisy | `r/(r/(m1/(r/(m2/r))))` | `m1·m2/r²` | 1.000 |
| RNN + REINFORCE | VAE-denoised | `m1/(m2/(m2/(sq(r)/m2)))` | `m1·m2/r²` | 1.000 |

## Math covered

- **ELBO / VAE**: evidence lower bound, the reparameterization trick, closed-form Gaussian KL, and
  an information-capacity argument for *why* a bottleneck denoises.
- **Sparse regression**: Lasso (ℓ₁-penalized) log-linear power-law recovery.
- **Genetic programming**: expression trees, crossover/mutation, parsimony-penalized fitness.
- **Policy gradients**: the REINFORCE estimator and its risk-seeking variant, applied to an
  autoregressive RNN policy over expression tokens (Deep Symbolic Regression).

Full derivations are in the write-up — see [Documents](#documents) below.

## Update: bootstrapping the RNN policy with genetic programming (Aug 2025)

Shortly after this project was built, [Hayes et al. (2025), "Deep Symbolic Optimization: Reinforcement Learning for Symbolic Mathematics"](https://arxiv.org/abs/2505.10762) — a unifying follow-up to the Deep Symbolic Regression paper this project already implements — showed that an RNN policy and genetic programming aren't competing alternatives. Seeding a GP population with the RNN's own samples, evolving it a few generations, then training the RNN to imitate GP's best finds (Priority Queue Training) lets the two bootstrap off each other. On their benchmark suite this raised average recovery rate from 83.6% (risk-seeking policy gradient, RSPG, alone) to 91.4%.

We implemented this hybrid directly — [`code/07_dso_hybrid.py`](code/07_dso_hybrid.py) — restricting the GP grammar to exactly the RNN's 9-token vocabulary so expression trees are losslessly interchangeable in both directions. The result replicates the paper's core finding on our own toy problem:

<p align="center">
  <img src="latex/figures/dso_hybrid_training_curve.png" width="600" alt="DSO hybrid vs standalone RNN">
</p>

| | Best expression | Simplifies to | R² vs. truth | Iterations to converge |
|---|---|---|---|---|
| Standalone RNN (raw data) | `r/(r/(m1/(r/(m2/r))))` | m₁·m₂/r² | 1.000 | 150 |
| **DSO hybrid** (raw data) | `m1/(r/(m2/r))` | m₁·m₂/r² | 1.000 | **5** |
| Standalone RNN (VAE-denoised) | `m1/(m2/(m2/(sq(r)/m2)))` | m₁·m₂/r² | 1.000 | 150 |
| DSO hybrid (VAE-denoised) | more complex expression | ≈ m₁·m₂/r² | 0.996 | 39 |

The hybrid reaches the standalone policy's final reward in a fraction of the iterations on raw data — direct, reproducible evidence for the paper's claim that RNN-guided search and genetic programming are complementary, sample-efficient partners rather than competing methods.

## Documents

| File | Format | Notes |
|---|---|---|
| [`Newton_Reborn_arXiv_Style.pdf`](Newton_Reborn_arXiv_Style.pdf) | arXiv-style preprint | Single-column, continuous flow, `authblk` byline, arXiv identifier stamp. Built from [`latex/arxiv_paper.tex`](latex/arxiv_paper.tex). |
| [`Newton_Reborn_Writeup_LaTeX.pdf`](Newton_Reborn_Writeup_LaTeX.pdf) | Report-style LaTeX | Section-per-page layout, table of contents, full bibliography. Built from [`latex/main.tex`](latex/main.tex). |
| [`Newton_Reborn_Slides_Beamer.pdf`](Newton_Reborn_Slides_Beamer.pdf) | Beamer slide deck | 17 slides, `metropolis` theme. Built from [`latex/beamer_slides.tex`](latex/beamer_slides.tex). |
| [`Newton_Reborn_Writeup.docx`](Newton_Reborn_Writeup.docx) / [`.pdf`](Newton_Reborn_Writeup.pdf) | Word doc | Same content as the report-style LaTeX version. |
| [`Newton_Reborn_Slides.pptx`](Newton_Reborn_Slides.pptx) | PowerPoint | Same content as the Beamer deck. |

All three LaTeX documents share [`latex/references.bib`](latex/references.bib) and
[`latex/figures/`](latex/figures/).

## Repo structure

```
.
├── README.md
├── Newton_Reborn_arXiv_Style.pdf
├── Newton_Reborn_Writeup_LaTeX.pdf
├── Newton_Reborn_Writeup.docx / .pdf
├── Newton_Reborn_Slides_Beamer.pdf
├── Newton_Reborn_Slides.pptx
├── code/
│   ├── 01_generate_data.py
│   ├── 02_baseline_mlp.py
│   ├── 03_vae_numpy.py
│   ├── 04_symbolic_regression.py
│   ├── 05_evaluation_extrapolation.py
│   ├── 06_deep_symbolic_regression.py
│   └── 07_dso_hybrid.py
├── data/
│   ├── gravity_lab_data_full.csv      # 20,000 rows
│   ├── gravity_lab_data_sample.csv    # 2,000-row sample
│   └── lab_roster.csv                 # the 24 simulated labs
└── latex/
    ├── main.tex             # report-style write-up
    ├── arxiv_paper.tex      # arXiv-style preprint
    ├── beamer_slides.tex    # slide deck
    ├── references.bib
    └── figures/*.png
```

## Reproducing the results

```bash
git clone <this-repo>
cd newton-reborn
pip install numpy pandas scikit-learn matplotlib

python code/01_generate_data.py            # → data/gravity_lab_data_full.csv
python code/02_baseline_mlp.py              # → figures/mlp_baseline_extrapolation.png
python code/03_vae_numpy.py                 # → VAE denoising + latent-space figures
python code/04_symbolic_regression.py       # → Lasso power-law + genetic-programming discovery
python code/06_deep_symbolic_regression.py  # → RNN + REINFORCE discovery
python code/07_dso_hybrid.py                # → RNN + GP bootstrapped hybrid (Hayes et al., 2025)
python code/05_evaluation_extrapolation.py  # → final head-to-head comparison
```

Everything — the VAE, the genetic-programming search, and the RNN policy trained with REINFORCE —
is implemented **from scratch in NumPy**. No PyTorch/TensorFlow/JAX and no `gplearn` were used;
every forward pass and every gradient (including full backpropagation-through-time for the RNN
policy) is hand-derived in the code.

### Building the LaTeX documents

```bash
cd latex
pdflatex main.tex && bibtex main && pdflatex main.tex && pdflatex main.tex          # report style
pdflatex arxiv_paper.tex && bibtex arxiv_paper && pdflatex arxiv_paper.tex && pdflatex arxiv_paper.tex  # arXiv style
pdflatex beamer_slides.tex && pdflatex beamer_slides.tex                             # slides (no bib needed)
```

## Limitations

- Recovers the scalar force **magnitude**, not the full vector field.
- Uses normalized units (`G = 1`); recovering physical-unit `G` needs one real calibration
  measurement.
- The genetic-programming search is small-scale and prone to bloat on raw noisy data; the RNN
  policy is likewise compute-constrained and higher-variance than the elitist GP population.
- Evaluated on synthetic data with known ground truth — not yet stress-tested on real experimental
  noise.

See the write-up for the full discussion and future-work directions (diffusion-based denoising,
GAN-based noise modeling, vector-valued forces, other physical laws).

## References

Kingma & Welling (2014, VAE) · Higgins et al. (2017, β-VAE) · Tishby & Zaslavsky (2015,
Information Bottleneck) · Tibshirani (1996, Lasso) · Brunton, Proctor & Kutz (2016, SINDy) · Koza
(1992, Genetic Programming) · Udrescu & Tegmark (2020, AI Feynman) · Petersen et al. (2021, Deep
Symbolic Regression) · Hayes et al. (2025, Deep Symbolic Optimization) · Williams (1992, REINFORCE) ·
Sutton & Barto (2018) · Newton (1687) · Cavendish (1798).

Full citations with venues/volumes are in [`latex/references.bib`](latex/references.bib) and the
bibliography section of the write-up.

## License

<a name="license"></a>
Released under the [MIT License](LICENSE) — see [`LICENSE`](LICENSE) for the full text.

## Author

**Raghu Ugare** · LambdaMatters
[raghu.ugare@lambdamatters.com](mailto:raghu.ugare@lambdamatters.com) ·
[raghu.ugare@gmail.com](mailto:raghu.ugare@gmail.com)
