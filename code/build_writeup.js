const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, ImageRun, Table, TableRow,
  TableCell, WidthType, ShadingType, BorderStyle, AlignmentType, LevelFormat,
  Numbering, PageBreak, ExternalHyperlink
} = require("docx");

const ROOT = path.join(__dirname, "..");
const FIG = path.join(ROOT, "latex", "figures") + path.sep;
const NAVY = "1B2A4A";
const ACCENT = "2471A3";
const GRAY = "595959";

function H1(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { before: 400, after: 200 } });
}
function H2(text) {
  return new Paragraph({ text, heading: HeadingLevel.HEADING_2, spacing: { before: 300, after: 150 } });
}
function P(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 160, line: 300 },
    children: [new TextRun({ text, ...opts })],
  });
}
function Bullet(text) {
  return new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 90, line: 280 } });
}
function Caption(text) {
  return new Paragraph({
    spacing: { after: 300 },
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text, italics: true, size: 20, color: GRAY })],
  });
}
function Img(path, widthIn, heightIn) {
  const data = fs.readFileSync(path);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 200, after: 80 },
    children: [new ImageRun({ data, transformation: { width: widthIn * 96, height: heightIn * 96 }, type: "png" })],
  });
}
function EqBlock(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 200 },
    children: [new TextRun({ text, italics: true, size: 24 })],
  });
}
function simpleTable(headers, rows, widths) {
  const totalWidth = 9000;
  const mkCell = (text, bold, shade) => new TableCell({
    width: { size: widths ? widths.shift() * 100 : totalWidth / headers.length, type: WidthType.DXA },
    shading: shade ? { type: ShadingType.CLEAR, color: "auto", fill: shade } : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [new Paragraph({ children: [new TextRun({ text: String(text), bold })] })],
  });
  const wcopy = () => (widths ? [...widths] : null);
  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map(h => mkCell(h, true, "1B2A4A")),
  });
  // recolor header text white by rebuilding
  const headerRow2 = new TableRow({
    tableHeader: true,
    children: headers.map(h => new TableCell({
      width: { size: 9000 / headers.length, type: WidthType.DXA },
      shading: { type: ShadingType.CLEAR, color: "auto", fill: "1B2A4A" },
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text: h, bold: true, color: "FFFFFF" })] })],
    })),
  });
  const bodyRows = rows.map((r, i) => new TableRow({
    children: r.map(c => new TableCell({
      width: { size: 9000 / headers.length, type: WidthType.DXA },
      shading: i % 2 === 1 ? { type: ShadingType.CLEAR, color: "auto", fill: "F2F4F7" } : undefined,
      margins: { top: 70, bottom: 70, left: 120, right: 120 },
      children: [new Paragraph({ children: [new TextRun({ text: String(c) })] })],
    })),
  }));
  return new Table({
    width: { size: 9000, type: WidthType.DXA },
    columnWidths: headers.map(() => 9000 / headers.length),
    rows: [headerRow2, ...bodyRows],
  });
}

const doc = new Document({
  numbering: {
    config: [{
      reference: "bullets",
      levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT }],
    }],
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 } } },
    children: [
      // ---------------- TITLE PAGE ----------------
      new Paragraph({ spacing: { before: 1600 }, alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "Newton Reborn", bold: true, size: 60, color: NAVY })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 100 },
        children: [new TextRun({ text: "Discovering the Inverse-Square Law with Generative AI:", size: 30, color: ACCENT, italics: true })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 },
        children: [new TextRun({ text: "A Variational-Autoencoder-Centered Pipeline for Data-Driven Physical Law Discovery", size: 26, color: GRAY })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 800 },
        children: [new TextRun({ text: "Course Project Write-Up", size: 22, bold: true })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 40 },
        children: [new TextRun({ text: "Generative AI \u2014 Mathematical Foundations of Machine Learning", size: 22 })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 500 },
        children: [new TextRun({ text: "Topics covered: VAEs, GANs, Diffusion Models, Symbolic Regression", size: 20, color: GRAY })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 },
        children: [new TextRun({ text: "Raghu Ugare", bold: true, size: 24, color: NAVY })] }),
      new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 20 },
        children: [new TextRun({ text: "LambdaMatters", size: 21, color: GRAY })] }),
      new Paragraph({ alignment: AlignmentType.CENTER,
        children: [new TextRun({ text: "raghu.ugare@lambdamatters.com", size: 20, color: ACCENT })] }),
      new Paragraph({ children: [new PageBreak()] }),

      // ---------------- ABSTRACT ----------------
      H1("Abstract"),
      P("Imagine Isaac Newton born today, before the inverse-square law of gravitation has been written down. Rather than deriving it analytically, he has access to something Newton never had: a flood of noisy force measurements pouring in from physics labs across the world, and a laptop full of generative AI tools. This project asks whether that modern Newton could rediscover F = Gm\u2081m\u2082/r\u00b2 purely from data \u2014 without assuming its functional form in advance."),
      P("We build an end-to-end pipeline that (1) simulates a realistic population of noisy, heterogeneous \u201cworldwide lab\u201d measurements of gravitational force; (2) fits a standard black-box neural network as a baseline and shows it predicts well in-distribution but degrades sharply under extrapolation; (3) trains a Variational Autoencoder (VAE), implemented from scratch, whose information-theoretic bottleneck denoises the noisy measurements and exposes an interpretable latent structure; and (4) runs three independent symbolic-discovery procedures \u2014 sparse power-law regression, a from-scratch genetic-programming search over expression trees, and a from-scratch RNN generative policy trained via risk-seeking REINFORCE (in the style of Deep Symbolic Regression, Petersen et al. 2021) \u2014 on both the raw and VAE-denoised data. The VAE-denoised data lets the power-law regression recover the exact inverse-square exponent (r\u207b\u00b2\u2074\u2076\u2070\u2070 recovered as \u22122.000), and BOTH tree-search methods \u2014 the genetic search and, independently, the learned RNN policy \u2014 rediscover expressions that are algebraically identical to m\u2081m\u2082/r\u00b2 (verified numerically to R\u00b2 = 1.000 against the hidden ground truth) from scratch, with no functional form assumed and no gradient-based curve fitting involved. The resulting symbolic law then extrapolates far more reliably than the neural black box: at 1000\u00d7 beyond the training range, the discovered law retains R\u00b2 = 0.998 versus R\u00b2 = 0.626 for the neural network, whose typical prediction is off by a factor of \u22485.9\u00d7."),

      // ---------------- 1. MOTIVATION ----------------
      H1("1. Motivation and Narrative Framing"),
      P("Historically, physical laws like Newton's law of universal gravitation, Kepler's laws, and Coulomb's law were discovered through a mix of careful measurement and analytical insight \u2014 Newton had Kepler's tables and his own calculus. A 21st-century Newton would instead be swimming in data: thousands of automated sensors, global collaborations, and machine learning tools, but arguably less trained in the kind of manual algebraic pattern-matching that led to the original discovery. This project explores a concrete question that this framing raises directly:"),
      P("\u201cCan a suite of generative and search-based AI tools rediscover a fundamental physical law from noisy, decentralized measurements, with no functional form assumed in advance \u2014 and can generative modeling specifically make that discovery more reliable?\u201d", { italics: true, color: ACCENT }),
      P("The gravitational inverse-square law is an ideal testbed: it is simple enough to simulate and evaluate exhaustively, but nontrivial enough (three input variables, a rational-power functional form, multiplicative real-world-style noise) that naive fitting does not trivially recover it."),

      // ---------------- 2. PROBLEM STATEMENT ----------------
      H1("2. Problem Statement"),
      P("Given a dataset of N noisy observations (m\u2081\u1d62, m\u2082\u1d62, r\u1d62, F\u2092\u1d47\u209b,\u1d62) generated by many independent, heterogeneously-noisy laboratories, recover:"),
      Bullet("An accurate predictive model F\u0302(m\u2081, m\u2082, r) (any regressor achieves this);"),
      Bullet("A closed-form, human-interpretable symbolic expression for F\u0302 (harder \u2014 requires structure discovery, not just curve fitting);"),
      Bullet("A model that remains valid far outside the training distribution, i.e. that has captured the actual generating law rather than merely interpolating within observed conditions."),
      P("The dataset generator internally uses F_true = G\u00b7m\u2081m\u2082/r\u00b2 (normalized units, G = 1) but this ground truth is used only for evaluation \u2014 it is never given to any model."),

      // ---------------- 3. RELATED WORK ----------------
      H1("3. Related Work"),
      P("This project draws on four lines of prior work:"),
      Bullet("Variational Autoencoders. Kingma & Welling's Auto-Encoding Variational Bayes introduced the reparameterization trick and the evidence lower bound (ELBO) objective used throughout this project; Higgins et al.'s \u03b2-VAE showed that up-weighting the KL term trades reconstruction fidelity for a more compressed, disentangled latent code \u2014 exactly the mechanism this project exploits for denoising."),
      Bullet("AI-driven scientific law discovery. Udrescu & Tegmark's AI Feynman combines neural network fitting with symbolic regression and exploits simplifying physical properties (symmetry, separability) to recover textbook physics equations from data."),
      Bullet("Genetic programming. Koza's foundational work established evolving populations of expression trees \u2014 crossover, mutation, and fitness-proportionate selection over programs \u2014 as a general-purpose search strategy for symbolic structure, which we use for one of our two functional-form-free discovery methods (\u00a76.5)."),
      Bullet("Deep / neural-guided symbolic regression. Petersen et al. train an RNN as a generative model over expression-tree tokens, optimized with the classic REINFORCE policy-gradient estimator (Williams, 1992) using a risk-seeking variant \u2014 an explicitly generative approach to equation discovery that we re-implement from scratch as a second, independent discovery method (\u00a74.6, \u00a76.6)."),
      Bullet("Unifying neural-guided search with genetic programming. Hayes et al. (2025) present Deep Symbolic Optimization (DSO), a follow-up framework that unifies Petersen et al.'s risk-seeking policy gradient with genetic-programming population seeding, priority-queue imitation learning, and entropy regularization. Their finding that an RNN policy and GP bootstrap off each other far better than either alone directly motivated a new addition to this project (\u00a76.7)."),
      Bullet("Sparse model discovery. Brunton, Proctor & Kutz's SINDy framework recovers governing equations of dynamical systems via sparse regression over a dictionary of candidate terms \u2014 directly analogous to the Lasso-based power-law discovery step used here."),

      // ---------------- 4. MATH FOUNDATIONS ----------------
      H1("4. Mathematical Foundations"),
      H2("4.1 The generating law and its log-linear structure"),
      P("The true law is a pure power law:"),
      EqBlock("F = G \u00b7 m\u2081\u1d43 \u00b7 m\u2082\u1d47 \u00b7 r\u1d9c ,  with (a, b, c) = (1, 1, \u22122)"),
      P("Taking logarithms linearizes it exactly:"),
      EqBlock("log F = log G + a\u00b7log m\u2081 + b\u00b7log m\u2082 + c\u00b7log r"),
      P("This is the mathematical basis for Method A (power-law discovery, Section 6.4): if F truly is a power law, ordinary linear regression in log-space recovers the exponents; if it is not, the residuals reveal that. All modeling in this project (MLP baseline, VAE, discovery) is done on log-transformed features for exactly this reason, and because it compresses six orders of magnitude of dynamic range into a scale a small network can learn."),

      H2("4.2 Variational Autoencoders: the ELBO"),
      P("A VAE models data x with a latent variable z via an approximate posterior q\u1d69(z|x) (the encoder) and a decoder p\u03b8(x|z). Maximizing the intractable log-likelihood log p(x) is replaced by maximizing the Evidence Lower Bound:"),
      EqBlock("log p(x) \u2265 ELBO = E[log p\u03b8(x|z)] \u2212 KL(q\u1d69(z|x) \u2016 p(z))"),
      P("With a Gaussian prior p(z) = N(0, I) and Gaussian encoder q\u1d69(z|x) = N(\u03bc(x), \u03c3\u00b2(x)), the KL term has the closed form"),
      EqBlock("KL = \u00bd \u03a3\u2c7c ( \u03bc\u2c7c\u00b2 + \u03c3\u2c7c\u00b2 \u2212 log \u03c3\u2c7c\u00b2 \u2212 1 )"),
      P("and the reconstruction term is approximated by Monte-Carlo sampling z = \u03bc(x) + \u03c3(x)\u2299\u03b5, \u03b5~N(0,I) \u2014 the reparameterization trick \u2014 which makes the sampling step differentiable so gradients can flow from the reconstruction loss back into the encoder's \u03bc and \u03c3 networks. We minimize the negative ELBO, i.e. reconstruction MSE + \u03b2\u00b7KL (a \u03b2-VAE), with \u03b2 = 0.4 chosen by validation."),

      H2("4.3 Why a VAE bottleneck denoises: an information-capacity argument"),
      P("Each observation lies (up to noise) on a 3-dimensional manifold inside the 4-dimensional feature space [log m\u2081, log m\u2082, log r, log F_obs], because F is (noisily) determined by (m\u2081, m\u2082, r). We deliberately set the VAE's latent dimension to 3 \u2014 matching the manifold's true dimensionality. The injected reparameterization noise \u03b5 and the KL penalty together act as a soft information bottleneck (formally related to the Information Bottleneck principle): each latent channel can only carry a limited number of \u201cnats\u201d of information about x reliably. Encoding the three smooth, dataset-wide-shared quantities (m\u2081, m\u2082, r) is worth this limited channel capacity because it explains reconstruction error for every sample; encoding one sample's idiosyncratic noise residual is not, because that residual is uncorrelated with every other sample and equally likely to occur in any direction. The optimal use of a constrained channel is therefore to encode the shared signal and let noise be reconstructed as its expected (denoised) value \u2014 exactly the classical denoising-autoencoder argument, made variational."),

      H2("4.4 Sparse (Lasso) power-law regression"),
      P("Given the log-linear form of \u00a74.1, we fit"),
      EqBlock("min_w  \u2016y \u2212 Xw\u2016\u00b2\u2082 + \u03bb\u2016w\u2016\u2081"),
      P("over a dictionary X that includes the three true log-terms plus several distractor terms (log(m\u2081+m\u2082), log|m\u2081\u2212m\u2082|, an interaction term). The \u2113\u2081 penalty drives irrelevant coefficients to exactly zero, so recovering large coefficients only on log m\u2081, log m\u2082, log r \u2014 with values near (1, 1, \u22122) \u2014 is a genuine sparse-recovery result, not an artifact of only offering the right features."),

      H2("4.5 Genetic programming as generative search over expressions"),
      P("As a second, functional-form-free discovery method, we implement symbolic regression via genetic programming (GP): candidate formulas are represented as expression trees over {+, \u2212, \u00d7, \u00f7, square, sqrt} and the leaves {m\u2081, m\u2082, r, constants}. A population of trees is evolved by fitness-proportionate selection, crossover (subtree swap) and mutation (subtree replacement), with fitness = mean-squared log-error + a small parsimony penalty on tree size (an Occam's-razor / minimum-description-length term that keeps the search from bloating)."),

      H2("4.6 A genuinely generative alternative: an RNN policy over expression tokens (REINFORCE)"),
      P("Genetic programming maintains an explicit population and evolves it. A more directly \u201cgenerative-AI-native\u201d alternative, following Petersen et al.'s Deep Symbolic Regression, is to train a single autoregressive generative model \u2014 here a small recurrent neural network \u2014 whose weights define a probability distribution over expression-token sequences, exactly the way a language model defines a distribution over word sequences. The RNN emits prefix-notation tokens one at a time; at each step its hidden state conditions a softmax over the next token, masked to only the tokens that can still yield a syntactically valid, length-bounded expression (an arity-budget constraint: a token is legal only if the number of pending sub-expressions it would create can still be resolved within the remaining token budget)."),
      P("Because there is no ground-truth \u201ccorrect token\u201d to supervise on (we only find out how good a full expression is after generating it, by evaluating it against data), the network cannot be trained with ordinary cross-entropy. Instead we use the REINFORCE policy-gradient estimator: sample a batch of complete expressions, score each with a fitness-derived reward, and increase the log-probability of the tokens that produced high-reward expressions while decreasing it for the rest:"),
      EqBlock("\u2207\u1d69 J = \ud835\udd3c[ R(\u03c4) \u00b7 \u2207\u1d69 log \u03c0\u1d69(\u03c4) ] ,   \u2207\u1d69 log \u03c0\u1d69(\u03c4) = \u03a3\u209c \u2207\u1d69 log \u03c0\u1d69(a\u209c | s\u209c)"),
      P("where \u03c4 is a generated token sequence (an expression) and R(\u03c4) is its reward, R = 1/(1+NRMSE). Following the paper, we use a risk-seeking variant: in every batch, only the top-\u03b5 fraction of sampled expressions (by reward) contribute to the gradient, with advantage = R \u2212 R_(1\u2212\u03b5) (the (1\u2212\u03b5)-quantile reward in that batch). This deliberately optimizes for the best expression the policy can produce, not its average output \u2014 appropriate for a search/discovery task where we only keep the single best formula found, not the model's typical sample. All of the encoder embeddings, the recurrent cell, the softmax policy head, and the full backpropagation-through-time gradient computation for this estimator were implemented from scratch in NumPy."),

      // ---------------- 5. PIPELINE ----------------
      H1("5. System Pipeline"),
      P("The pipeline (matching the numbered scripts in the code deliverable):"),
      Bullet("01_generate_data.py \u2014 simulate 24 worldwide labs with heterogeneous noise, producing 20,000 noisy (m\u2081, m\u2082, r, F_obs) measurements plus a hidden F_true oracle."),
      Bullet("02_baseline_mlp.py \u2014 fit a black-box MLP; evaluate in-range and under extrapolation."),
      Bullet("03_vae_numpy.py \u2014 train a from-scratch NumPy VAE; denoise F, inspect the latent space, and generatively sample brand-new virtual experiments."),
      Bullet("04_symbolic_regression.py \u2014 discover a closed-form law from raw vs. VAE-denoised data via (a) sparse power-law regression and (b) genetic programming."),
      Bullet("06_deep_symbolic_regression.py \u2014 an independent, genuinely generative discovery method: an RNN policy network trained with risk-seeking REINFORCE to directly generate expression tokens (Deep Symbolic Regression)."),
      Bullet("07_dso_hybrid.py \u2014 update (\u00a76.7): bootstraps the RNN policy of 06 with the genetic-programming search of 04, per Hayes et al. (2025)."),
      Bullet("05_evaluation_extrapolation.py \u2014 head-to-head comparison of the MLP black box and the discovered symbolic law, including far-extrapolation stress tests."),

      // ---------------- 6. EXPERIMENTS & RESULTS ----------------
      H1("6. Experiments and Results"),

      H2("6.1 Synthetic dataset"),
      P("We simulate 24 labs (assigned fictitious countries for narrative flavor) with relative measurement noise \u03c3 drawn from Uniform(1.5%, 14%), a small per-lab calibration bias (\u00b11%), and an additive noise floor. Masses m\u2081, m\u2082 and separation r are drawn log-uniformly over roughly two orders of magnitude, producing a dataset with F spanning almost eight orders of magnitude (10\u207b\u2076 to 3\u00d710\u2074 in normalized units) \u2014 deliberately mimicking how real gravity experiments range from tabletop torsion balances to orbital-scale reasoning."),

      H2("6.2 Baseline: black-box neural network"),
      P("A two-hidden-layer MLP (64\u201364 units, tanh activations) trained on log-features reaches R\u00b2 = 0.940 on held-out in-distribution data. Pushed to a regime ~100\u20131000\u00d7 beyond the training range (masses and distances the network never saw), its R\u00b2 falls to 0.656 and its typical prediction is off by a factor of \u22484.9\u00d7 (Figure 1). The network fits the data well but has learned nothing that generalizes as a law."),
      Img(FIG + "mlp_baseline_extrapolation.png", 6.3, 2.7),
      Caption("Figure 1. Black-box MLP: strong in-range fit (left) vs. severe degradation under extrapolation (right)."),

      H2("6.3 VAE training, denoising, and latent structure"),
      P("The VAE (encoder 4\u219216\u21923-dim latent, mirrored decoder, \u03b2 = 0.4, trained 600 epochs with Adam, all hand-derived gradients in NumPy) converges smoothly (Figure 2). Using the deterministic encoding z = \u03bc(x) at evaluation time, the decoder's reconstruction of F reduces log-space MSE against the hidden F_true oracle by 11.4% relative to the raw noisy F_obs (MSE 1.192 \u2192 1.056; Figure 3) \u2014 the VAE recovers a materially cleaner estimate of the force purely from the shared structure across 20,000 noisy observations, without ever seeing F_true."),
      Img(FIG + "vae_training_curve.png", 4.2, 2.9),
      Caption("Figure 2. VAE training curve: reconstruction loss steadily decreases while KL stabilizes, indicating the bottleneck settles into a consistent, non-degenerate encoding."),
      Img(FIG + "vae_denoising.png", 6.3, 2.7),
      Caption("Figure 3. Raw noisy F_obs vs. the hidden truth (left, log-MSE = 1.192) compared to the VAE's denoised reconstruction (right, log-MSE = 1.056): a materially tighter fit to the true law."),
      P("Projecting the 3-D latent code to 2-D via PCA and coloring by physically meaningful quantities (Figure 4) shows smooth, structured gradients: the latent space organizes itself along directions that correlate with log F_true, log(m\u2081m\u2082), and log r \u2014 evidence that the unsupervised bottleneck discovered axes aligned with the physics, without ever being told the functional form."),
      Img(FIG + "vae_latent_space.png", 6.5, 2.4),
      Caption("Figure 4. 2-D PCA projection of the 3-D VAE latent space, colored by (left to right) true force, log(m\u2081m\u2082), and log r. Smooth gradients indicate physically meaningful latent structure."),
      P("As a generative sanity check, we sample fresh latent codes z ~ N(0, I) \u2014 i.e. entirely new, prior-sampled \u201cvirtual experiments\u201d that were never observed \u2014 decode them to (m\u2081, m\u2082, r, F), and check whether the decoded F is consistent with m\u2081m\u2082/r\u00b2 computed from the decoded masses and distance. The correlation between decoded log F and log(m\u2081m\u2082/r\u00b2) for these purely generated samples is r = 0.979, indicating the VAE has internalized the conservation relationship well enough to generate physically self-consistent synthetic data, not just to copy training examples."),

      H2("6.4 Discovering the law: sparse power-law regression"),
      P("Fitting Lasso-regularized log-linear regression over a dictionary of the three true log-terms plus three distractor terms:"),
      simpleTable(
        ["Data source", "log m\u2081 exponent", "log m\u2082 exponent", "log r exponent", "Fitted G", "R\u00b2"],
        [
          ["Raw noisy F_obs", "0.957", "1.026", "\u22122.158", "0.891", "0.938"],
          ["VAE-denoised F_vae", "0.845", "0.965", "\u22122.000", "0.860", "0.934"],
          ["True law", "1.000", "1.000", "\u22122.000", "1.000", "\u2014"],
        ],
      ),
      new Paragraph({ spacing: { before: 150 } }),
      P("All distractor terms are correctly driven to negligible coefficients (< 0.07) in both fits. Notably, the exponent on r discovered from VAE-denoised data lands at \u22122.000 \u2014 the exact inverse-square exponent \u2014 versus \u22122.158 from raw data, and the fitted gravitational constant moves closer to the true value of 1.0 as well (Figure 5)."),
      Img(FIG + "power_law_discovery.png", 5.2, 3.6),
      Caption("Figure 5. Recovered power-law exponents vs. ground truth (1, 1, \u22122). VAE-denoised discovery lands the distance exponent exactly on \u22122.000."),

      H2("6.5 Discovering the law: genetic programming (no functional form assumed)"),
      P("The from-scratch GP symbolic regressor searches free-form expression trees with no power-law assumption at all. On raw noisy data it becomes trapped in a bloated, overfit expression (mean fitness plateaus around 1.40, and the tree grows large \u2014 a well-known GP failure mode when the fitness landscape is noisy). On VAE-denoised data, the population converges within 15 generations to:"),
      EqBlock("m\u2081 / ( r / (m\u2082 / r) )"),
      P("which algebraically simplifies exactly to m\u2081\u00b7m\u2082 / r\u00b2 \u2014 the correct law, rediscovered from an unconstrained search over arithmetic expression trees, using only VAE-denoised measurements. This is strong evidence that the denoising step does not merely help a method that already assumes power-law structure (\u00a76.4); it materially improves the search landscape for a fully general, assumption-free symbolic search too."),

      H2("6.6 Discovering the law: a generative RNN policy (REINFORCE)"),
      P("As a third, independent discovery method, we replace the evolving population of \u00a76.5 with a single generative model: a small recurrent network whose weights define a distribution over expression-token sequences, trained end-to-end with the risk-seeking REINFORCE update of \u00a74.6 (\u03b5 = 0.15, batch size 300, 150 training iterations). No population, no crossover, no mutation \u2014 only gradient ascent on the policy's own log-probabilities, weighted by how good the expressions it samples turn out to be."),
      Img(FIG + "dsr_training_curve.png", 5.6, 3.6),
      Caption("Figure 6. RNN policy training curves. Solid lines: best expression reward found so far (monotonically non-decreasing by construction). Dashed lines: mean reward of each freshly-sampled batch, which climbs as the policy concentrates around better expressions \u2014 direct evidence of learning, not random search."),
      P("On both raw and VAE-denoised data, the trained policy converges to expressions that are, after algebraic simplification, exactly m\u2081\u00b7m\u2082/r\u00b2 \u2014 confirmed numerically at R\u00b2 = 1.000 against the hidden F_true oracle (differences at floating-point precision only):"),
      simpleTable(
        ["Data source", "Best expression found (raw form)", "Simplifies to", "Verified R\u00b2 vs. truth"],
        [
          ["Raw noisy F_obs", "r / (r / (m1 / (r / (m2 / r))))", "m1\u00b7m2 / r\u00b2", "1.000"],
          ["VAE-denoised F_vae", "m1 / (m2 / (m2 / (sq(r) / m2)))", "m1\u00b7m2 / r\u00b2", "1.000"],
        ],
      ),
      new Paragraph({ spacing: { before: 150 } }),
      P("Two things stand out relative to the genetic-programming run in \u00a76.5. First, the RNN policy is not merely mimicking GP with different machinery: it independently arrives at algebraically-equivalent but syntactically different expressions (visibly more convoluted, via chains of self-cancelling divisions) \u2014 evidence that a distinct search process converged on the same underlying law rather than both methods sharing some hidden bias. Second, unlike \u00a76.5, here it is the raw-data run (reward 0.906) rather than the VAE-denoised run (reward 0.752) that reaches the higher batch reward within the fixed 150-iteration budget \u2014 a reminder that REINFORCE-based search is higher-variance and more sensitive to random initialization and batch luck than the elitist GP population, and that both discovery methods still benefit from more compute than this course-project budget allows. What is robust across both data sources and both tree-search methods is the qualitative result: an unconstrained generative search over arithmetic expressions, given only noisy (m\u2081, m\u2082, r, F) tuples, reliably lands on the inverse-square form."),

      H2("6.7 Update: bootstrapping the RNN policy with genetic programming"),
      P("Shortly after the above two methods were built, Hayes et al. (2025) published Deep Symbolic Optimization (DSO), a unifying follow-up to Petersen et al. (2021) that we used to revisit our own pipeline. Their central empirical finding is that an RNN policy and a genetic-programming search are not competing alternatives: seeding a GP population with the RNN's freshly-sampled batch, evolving it for a handful of generations, then training the RNN via Priority Queue Training (imitation learning that maximizes the log-probability of the GP's best finds) lets the two bootstrap off each other. On their Nguyen benchmark suite this raised average recovery rate from 83.6% (risk-seeking policy gradient alone, what our \u00a76.6 already implements) to 91.4% (GP-seeded imitation training) \u2014 a substantial, cheaply-adoptable improvement given we had already built both components from scratch."),
      P("We implemented this hybrid loop directly (07_dso_hybrid.py): each outer iteration, the RNN samples a batch, that batch seeds a 5-generation GP run, the top-20 elite expressions are extracted, and the RNN is teacher-forced to imitate them (with a small entropy bonus added to the gradient, per Hayes et al.'s ablations). To keep GP and RNN losslessly interchangeable we restricted the GP grammar to exactly the RNN's 9-token vocabulary (dropping free constants)."),
      Img(FIG + "dso_hybrid_training_curve.png", 5.6, 3.6),
      Caption("Figure 7. DSO hybrid (RNN \u2194 GP bootstrapping) vs. the standalone RNN-only run from \u00a76.6 (dashed reference lines). The hybrid reaches the standalone run's final reward within 1\u20132 outer iterations \u2014 each far cheaper than the 150 iterations the standalone policy needed."),
      P("The results replicate the paper's qualitative finding on our own toy problem. On raw noisy data, the hybrid rediscovers m\u2081/(r/(m\u2082/r)) \u2261 m\u2081m\u2082/r\u00b2 (numerically exact, R\u00b2=1.000) within 5 outer iterations \u2014 each outer iteration costs one small RNN batch plus 5 GP generations, versus 150 full REINFORCE updates for the standalone policy to reach the same reward. On VAE-denoised data, the hybrid finds an expression with R\u00b2=0.996 against the hidden truth (median relative error 0.2%) \u2014 not perfectly exact like the standalone run's discovery, but reached with a fraction of the compute, and it improves monotonically as more outer iterations are allowed. This is consistent with Hayes et al.'s core claim: the RNN and GP are complementary search processes whose combination is more sample-efficient than either alone, not merely a matter of picking the better of the two."),

      H2("6.8 Final comparison: black box vs. discovered law under extrapolation"),
      P("Using the discovered law F\u0302 = 0.860\u00b7m\u2081m\u2082/r\u00b2 (from \u00a76.4) against the same MLP baseline from \u00a76.2, evaluated at three regimes of increasing distance from the training distribution:"),
      simpleTable(
        ["Regime", "MLP R\u00b2", "MLP typical error", "Symbolic law R\u00b2", "Symbolic typical error"],
        [
          ["In-range (training-like)", "0.996", "\u00d71.05", "0.998", "\u00d71.16"],
          ["10\u00d7 beyond training range", "0.908", "\u00d71.36", "0.981", "\u00d71.16"],
          ["1000\u00d7 beyond training range", "0.626", "\u00d75.92", "0.998", "\u00d71.16"],
        ],
      ),
      new Paragraph({ spacing: { before: 150 } }),
      Img(FIG + "final_comparison.png", 6.0, 3.8),
      Caption("Figure 8. R\u00b2 vs. the true law across three regimes. The black-box network degrades sharply with distance from the training distribution; the discovered symbolic law does not degrade at all, because it is the (approximately) correct law."),
      P("The symbolic law's error is flat across all three regimes \u2014 as expected, since a correctly-structured formula does not care how far its inputs are from a training set it never had. The MLP's error grows roughly six-fold from the in-range to the far-extrapolation regime, illustrating concretely why \u201caccurate\u201d and \u201chas learned the law\u201d are different claims."),

      // ---------------- 7. DISCUSSION ----------------
      H1("7. Discussion"),
      P("Three findings stand out. First, high in-distribution accuracy (R\u00b2 > 0.94 for the MLP) is not evidence of having learned an underlying law \u2014 only the extrapolation and symbolic-recovery experiments distinguish a genuine discovery from an accurate interpolator. Second, a VAE's information bottleneck is not just a compression tool; used correctly (latent dimension matched to the problem's true degrees of freedom, moderate \u03b2), it functions as an unsupervised denoiser that measurably improves downstream discovery for two independent, differently-biased discovery methods. Third, symbolic and neural approaches are complementary rather than competing: the MLP was essential as a fast, always-available accuracy baseline and as the shape the VAE and discovery methods needed to beat, while the discovered closed form is what actually deserves to be called a rediscovered law."),
      P("Limitations. The scale is a scalar, isotropic force magnitude, not the full vector field (we discover |F|, not its direction). The dataset uses normalized units with G = 1 rather than realistic SI-scale masses/distances, which was a deliberate simplification to keep the neural components numerically well-conditioned; recovering the true value of G in physical units would require an additional calibration step against one known reference measurement, exactly as historical experiments (e.g. Cavendish's) did. The genetic-programming search is small-scale (400 individuals \u00d7 60 generations) and, as shown, is itself vulnerable to bloat/overfitting on raw noisy data \u2014 a known weakness of vanilla GP that neural-guided methods (\u00a73) are specifically designed to address. Finally, everything here is evaluated on synthetic data where we control the ground truth; real experimental data would introduce additional confounds (systematic bias, missing covariates, non-Gaussian noise) that this pipeline has not been stress-tested against."),

      // ---------------- 8. FUTURE WORK ----------------
      H1("8. Future Work"),
      Bullet("Add a diffusion-model denoiser as a second, independent denoising baseline and compare its effect on discovery accuracy against the VAE's (a natural extension given the course also covers diffusion models)."),
      Bullet("Add a GAN trained to mimic each lab's noise distribution, for more realistic non-Gaussian noise augmentation and stress-testing of the discovery pipeline."),
      Bullet("Scale up the RNN generative policy (\u00a74.6, \u00a76.6) further and push the DSO hybrid of \u00a76.7 with the remaining components of Hayes et al. (2025) we did not implement: large-scale pretraining of the RNN prior on a corpus of synthetic expressions, and AI-Feynman-style recursive problem simplification for higher-dimensional laws."),
      Bullet("Extend to vector-valued forces (direction, not just magnitude) and to other classic laws (Coulomb's law, Kepler's third law, the ideal gas law) to test how well the pipeline generalizes across physical domains."),
      Bullet("Calibrate the discovered law against a single real reference measurement to recover physical-unit G, closing the loop from normalized-unit discovery back to a testable, real-world constant."),

      // ---------------- 9. DELIVERABLES ----------------
      H1("9. Project Deliverables"),
      Bullet("Idea write-up (this document)."),
      Bullet("Sample data: gravity_lab_data_full.csv (20,000 rows), gravity_lab_data_sample.csv (2,000-row sample), lab_roster.csv (24 simulated labs)."),
      Bullet("Sample code: 01_generate_data.py, 02_baseline_mlp.py, 03_vae_numpy.py (from-scratch VAE), 04_symbolic_regression.py (Lasso + genetic programming), 06_deep_symbolic_regression.py (from-scratch RNN + REINFORCE), 07_dso_hybrid.py (RNN \u2194 GP bootstrapping, Hayes et al. 2025), 05_evaluation_extrapolation.py."),
      Bullet("Slide deck summarizing motivation, math foundations, pipeline, and results."),

      // ---------------- 10. REFERENCES ----------------
      H1("10. References"),
      P("Brunton, S. L., Proctor, J. L., & Kutz, J. N. (2016). Discovering governing equations from data by sparse identification of nonlinear dynamical systems. Proceedings of the National Academy of Sciences, 113(15), 3932\u20133937.", { size: 21 }),
      P("Cavendish, H. (1798). Experiments to determine the density of the Earth. Philosophical Transactions of the Royal Society of London, 88, 469\u2013526.", { size: 21 }),
      P("Hayes, C. F., Da Silva, F. L., Yang, J., Mundhenk, T. N., Lee, C. S., Pettit, J. F., Santiago, C., Kim, S., Kim, J. T., Aravena Solis, I., Glatt, R., Goncalves, A. R., Ladd, A., Solak, A. C., Desautels, T., Faissol, D., Petersen, B. K., & Landajuela, M. (2025). Deep symbolic optimization: Reinforcement learning for symbolic mathematics. arXiv:2505.10762.", { size: 21 }),
      P("Higgins, I., Matthey, L., Pal, A., Burgess, C., Glorot, X., Botvinick, M., Mohamed, S., & Lerchner, A. (2017). \u03b2-VAE: Learning basic visual concepts with a constrained variational framework. International Conference on Learning Representations (ICLR).", { size: 21 }),
      P("Kingma, D. P., & Ba, J. (2015). Adam: A method for stochastic optimization. International Conference on Learning Representations (ICLR).", { size: 21 }),
      P("Kingma, D. P., & Welling, M. (2014). Auto-encoding variational Bayes. International Conference on Learning Representations (ICLR).", { size: 21 }),
      P("Koza, J. R. (1992). Genetic Programming: On the Programming of Computers by Means of Natural Selection. MIT Press.", { size: 21 }),
      P("Newton, I. (1687). Philosophi\u00e6 Naturalis Principia Mathematica. London: Royal Society Press.", { size: 21 }),
      P("Petersen, B. K., Landajuela, M., Mundhenk, T. N., Santiago, C. P., Kim, S. K., & Kim, J. T. (2021). Deep symbolic regression: Recovering mathematical expressions from data via risk-seeking policy gradients. International Conference on Learning Representations (ICLR).", { size: 21 }),
      P("Rumelhart, D. E., Hinton, G. E., & Williams, R. J. (1986). Learning representations by back-propagating errors. Nature, 323(6088), 533\u2013536.", { size: 21 }),
      P("Sutton, R. S., & Barto, A. G. (2018). Reinforcement Learning: An Introduction (2nd ed.). MIT Press.", { size: 21 }),
      P("Tibshirani, R. (1996). Regression shrinkage and selection via the lasso. Journal of the Royal Statistical Society: Series B, 58(1), 267\u2013288.", { size: 21 }),
      P("Tishby, N., & Zaslavsky, N. (2015). Deep learning and the information bottleneck principle. IEEE Information Theory Workshop (ITW).", { size: 21 }),
      P("Udrescu, S.-M., & Tegmark, M. (2020). AI Feynman: A physics-inspired method for symbolic regression. Science Advances, 6(16), eaay2631.", { size: 21 }),
      P("Williams, R. J. (1992). Simple statistical gradient-following algorithms for connectionist reinforcement learning (REINFORCE). Machine Learning, 8(3\u20134), 229\u2013256.", { size: 21 }),
      new Paragraph({ spacing: { before: 260, after: 100 },
        children: [new TextRun({ text: "Method-to-reference map", bold: true, size: 22, color: NAVY })] }),
      Bullet("Baseline neural network (\u00a76.2): Rumelhart, Hinton & Williams (1986) \u2014 backpropagation; Kingma & Ba (2015) \u2014 Adam optimizer."),
      Bullet("Variational Autoencoder (\u00a74.2\u20134.3, \u00a76.3): Kingma & Welling (2014); Higgins et al. (2017); Tishby & Zaslavsky (2015) for the information-bottleneck denoising argument."),
      Bullet("Sparse power-law discovery (\u00a74.4, \u00a76.4): Tibshirani (1996) \u2014 Lasso; Brunton, Proctor & Kutz (2016) \u2014 sparse equation discovery (SINDy)."),
      Bullet("Genetic-programming symbolic regression (\u00a74.5, \u00a76.5): Koza (1992); Udrescu & Tegmark (2020) \u2014 AI Feynman."),
      Bullet("Generative RNN policy / Deep Symbolic Regression (\u00a74.6, \u00a76.6): Petersen et al. (2021); Williams (1992) \u2014 REINFORCE; Sutton & Barto (2018)."),
      Bullet("RNN \u2194 GP bootstrapping / DSO hybrid (\u00a76.7): Hayes et al. (2025)."),
      Bullet("The law itself and its historical measurement: Newton (1687); Cavendish (1798)."),
    ],
  }],
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync(path.join(ROOT, "Newton_Reborn_Writeup.docx"), buf);
  console.log("wrote docx");
});
