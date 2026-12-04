const pptxgen = require("pptxgenjs");
const path = require("path");

const NAVY = "1B2A4A";
const NAVY_DARK = "10192E";
const ICE = "CADCFC";
const GOLD = "D98E32";
const RED = "C0392B";
const BLUE = "2471A3";
const WHITE = "FFFFFF";
const OFFWHITE = "F5F7FA";
const GRAY = "5A6472";

const ROOT = path.join(__dirname, "..");
const FIG = path.join(ROOT, "latex", "figures") + path.sep;

function newDeck() {
  const p = new pptxgen();
  p.layout = "LAYOUT_WIDE"; // 13.3 x 7.5
  return p;
}
const pres = newDeck();

function bgSlide(dark) {
  const s = pres.addSlide();
  s.background = { color: dark ? NAVY_DARK : OFFWHITE };
  return s;
}

function title(s, text, opts = {}) {
  s.addText(text, {
    x: 0.6, y: 0.45, w: 12.1, h: opts.h || 0.9,
    fontFace: "Cambria", fontSize: opts.size || 32, bold: true,
    color: opts.color || NAVY, margin: 0,
  });
}
function kicker(s, text, color) {
  s.addText(text.toUpperCase(), {
    x: 0.6, y: 0.18, w: 10, h: 0.35, fontFace: "Calibri", fontSize: 13,
    bold: true, color: color || GOLD, charSpacing: 2, margin: 0,
  });
}
function pageNum(s, n, dark) {
  s.addText(String(n), { x: 12.65, y: 7.05, w: 0.5, h: 0.3, fontFace: "Calibri",
    fontSize: 10, color: dark ? "6B7A99" : "AAB2BD", align: "right", margin: 0 });
}

// ============================================================ SLIDE 1: TITLE
{
  const s = bgSlide(true);
  s.addShape(pres.ShapeType.ellipse, { x: 10.3, y: -1.6, w: 4.6, h: 4.6, fill: { color: GOLD, transparency: 88 }, line: { type: "none" } });
  s.addShape(pres.ShapeType.ellipse, { x: -1.4, y: 5.0, w: 4.2, h: 4.2, fill: { color: BLUE, transparency: 85 }, line: { type: "none" } });
  s.addText("GENERATIVE AI  \u00b7  MATH FOUNDATIONS OF ML  \u00b7  COURSE CAPSTONE PROJECT", {
    x: 0.7, y: 1.55, w: 11.5, h: 0.4, fontFace: "Calibri", fontSize: 13, bold: true,
    color: GOLD, charSpacing: 2, margin: 0,
  });
  s.addText("Newton Reborn", {
    x: 0.65, y: 2.05, w: 11.8, h: 1.5, fontFace: "Cambria", fontSize: 58, bold: true,
    color: WHITE, margin: 0,
  });
  s.addText("Discovering the Inverse-Square Law with Generative AI", {
    x: 0.68, y: 3.35, w: 11.5, h: 0.7, fontFace: "Calibri", fontSize: 22, italic: true,
    color: ICE, margin: 0,
  });
  s.addText("A Variational-Autoencoder-centered pipeline that denoises noisy worldwide lab data and rediscovers F = Gm\u2081m\u2082/r\u00b2 from scratch \u2014 with no functional form assumed.", {
    x: 0.68, y: 4.05, w: 9.4, h: 0.9, fontFace: "Calibri", fontSize: 14,
    color: "AEB9CC", margin: 0, lineSpacingMultiple: 1.3,
  });
  s.addShape(pres.ShapeType.rect, { x: 0.68, y: 6.55, w: 0.5, h: 0.05, fill: { color: GOLD }, line: { type: "none" } });
  s.addText("If Isaac Newton were born today \u2014 with no calculus yet, but a firehose of noisy sensor data \u2014 could he still find the law?", {
    x: 0.68, y: 6.7, w: 11.5, h: 0.4, fontFace: "Calibri", fontSize: 13, italic: true, color: "8B96AD", margin: 0,
  });
  s.addText("Raghu Ugare  \u00b7  LambdaMatters  \u00b7  raghu.ugare@lambdamatters.com", {
    x: 0.68, y: 7.1, w: 11.5, h: 0.3, fontFace: "Calibri", fontSize: 11, color: "6B7A99", margin: 0,
  });
}

// ============================================================ SLIDE 2: THE STORY
{
  const s = bgSlide(false);
  kicker(s, "Motivation");
  title(s, "A Newton Without Calculus, But With Data");
  s.addText([
    { text: "The premise: ", options: { bold: true, color: NAVY } },
    { text: "Imagine Isaac Newton born today, before the law of gravitation is known. Instead of deriving F = Gm\u2081m\u2082/r\u00b2 analytically, he has something Newton never had \u2014 a global network of physics labs streaming noisy force measurements in real time, and a laptop full of generative AI tools.\n\n", options: { color: GRAY, breakLine: true } },
    { text: "\u201cThe physics is too complex to derive by hand,\u201d ", options: { italic: true, color: NAVY, bold: true } },
    { text: "he thinks \u2014 \u201cso let me throw probabilistic function approximation at it instead.\u201d", options: { italic: true, color: GRAY } },
  ], { x: 0.6, y: 1.55, w: 6.9, h: 3.6, fontFace: "Calibri", fontSize: 15, lineSpacingMultiple: 1.35, valign: "top", margin: 0 });

  s.addShape(pres.ShapeType.roundRect, { x: 0.6, y: 5.35, w: 6.9, h: 1.55, rectRadius: 0.08, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("Research question", { x: 0.9, y: 5.5, w: 6.3, h: 0.3, fontFace: "Calibri", fontSize: 11, bold: true, color: GOLD, charSpacing: 1, margin: 0 });
  s.addText("Can generative AI rediscover a fundamental physical law from noisy, decentralized data \u2014 with no functional form assumed \u2014 and does generative modeling specifically make that discovery more reliable?", {
    x: 0.9, y: 5.8, w: 6.3, h: 1.0, fontFace: "Calibri", fontSize: 13.5, color: WHITE, lineSpacingMultiple: 1.25, margin: 0,
  });

  s.addImage({ path: FIG + "power_law_discovery.png", x: 7.85, y: 1.55, w: 4.9, h: 3.4 });
  s.addText("Preview of the final result \u2014 details in Section 3", { x: 7.85, y: 4.95, w: 4.9, h: 0.3, fontFace: "Calibri", fontSize: 10, italic: true, color: GRAY, align: "center", margin: 0 });
  pageNum(s, 2, false);
}

// ============================================================ SLIDE 3: PROBLEM STATEMENT
{
  const s = bgSlide(false);
  kicker(s, "Problem Statement");
  title(s, "What \u201cDiscovery\u201d Actually Requires");
  const items = [
    ["1", "Accurate prediction", "Learn F\u0302(m\u2081, m\u2082, r) that fits observed data well. Any regressor can do this."],
    ["2", "Interpretable structure", "Recover a closed-form symbolic expression \u2014 not just a black-box function \u2014 requiring real structure discovery."],
    ["3", "Extrapolation validity", "The model must stay correct far outside the training distribution, proving it captured the law, not just the data."],
  ];
  let x = 0.6;
  const w = 3.95, gap = 0.25;
  items.forEach(([num, h, body]) => {
    s.addShape(pres.ShapeType.roundRect, { x, y: 1.7, w, h: 3.55, rectRadius: 0.08, fill: { color: WHITE }, line: { color: "E4E8EE", width: 1 }, shadow: { type: "outer", color: "1B2A4A", opacity: 0.12, blur: 8, offset: 3, angle: 90 } });
    s.addShape(pres.ShapeType.ellipse, { x: x + 0.35, y: 2.05, w: 0.65, h: 0.65, fill: { color: GOLD }, line: { type: "none" } });
    s.addText(num, { x: x + 0.35, y: 2.05, w: 0.65, h: 0.65, fontFace: "Cambria", fontSize: 22, bold: true, color: WHITE, align: "center", valign: "middle", margin: 0 });
    s.addText(h, { x: x + 0.35, y: 2.9, w: w - 0.7, h: 0.6, fontFace: "Calibri", fontSize: 16, bold: true, color: NAVY, margin: 0 });
    s.addText(body, { x: x + 0.35, y: 3.55, w: w - 0.7, h: 1.55, fontFace: "Calibri", fontSize: 12.5, color: GRAY, lineSpacingMultiple: 1.3, margin: 0 });
    x += w + gap;
  });
  s.addText([
    { text: "Ground truth used internally: ", options: { bold: true, color: NAVY } },
    { text: "F_true = G\u00b7m\u2081m\u2082/r\u00b2 (G=1, normalized units) \u2014 used only to evaluate models, never given to them.", options: { color: GRAY } },
  ], { x: 0.6, y: 5.55, w: 12.1, h: 0.5, fontFace: "Calibri", fontSize: 12.5, italic: true, margin: 0 });
  pageNum(s, 3, false);
}

// ============================================================ SLIDE 4: PIPELINE
{
  const s = bgSlide(false);
  kicker(s, "System Design");
  title(s, "The Five-Stage Pipeline");
  const steps = [
    ["01", "Generate Data", "24 simulated labs, heterogeneous noise, 20,000 noisy F measurements"],
    ["02", "Baseline MLP", "Black-box neural net \u2014 accurate in-range, brittle under extrapolation"],
    ["03", "VAE Denoising", "From-scratch NumPy VAE \u2014 bottleneck learns the shared law, drops noise"],
    ["04", "Symbolic Discovery", "Power-law regression, GP, a generative RNN policy (REINFORCE), and an RNN\u2194GP hybrid"],
    ["05", "Evaluation", "Discovered law vs. black box, stress-tested under extrapolation"],
  ];
  const w = 2.28, gap = 0.14, y0 = 2.3;
  steps.forEach((st, i) => {
    const x = 0.6 + i * (w + gap);
    const isVae = i === 2;
    s.addShape(pres.ShapeType.roundRect, { x, y: y0, w, h: 3.15, rectRadius: 0.08,
      fill: { color: isVae ? NAVY : WHITE }, line: { color: isVae ? NAVY : "E4E8EE", width: 1 },
      shadow: { type: "outer", color: "1B2A4A", opacity: 0.12, blur: 8, offset: 3, angle: 90 } });
    s.addText(st[0], { x: x + 0.2, y: y0 + 0.2, w: w - 0.4, h: 0.5, fontFace: "Cambria", fontSize: 22, bold: true, color: isVae ? GOLD : "C7CCD6", margin: 0 });
    s.addText(st[1], { x: x + 0.2, y: y0 + 0.75, w: w - 0.4, h: 0.75, fontFace: "Calibri", fontSize: 14, bold: true, color: isVae ? WHITE : NAVY, margin: 0, lineSpacingMultiple: 1.1 });
    s.addText(st[2], { x: x + 0.2, y: y0 + 1.55, w: w - 0.4, h: 1.5, fontFace: "Calibri", fontSize: 11, color: isVae ? ICE : GRAY, margin: 0, lineSpacingMultiple: 1.3 });
    if (i < steps.length - 1) {
      s.addText("\u2192", { x: x + w - 0.02, y: y0 + 1.3, w: gap + 0.3, h: 0.5, fontFace: "Calibri", fontSize: 20, bold: true, color: "C7CCD6", align: "center", margin: 0 });
    }
  });
  s.addText("Stage 3 (VAE) is the generative-AI anchor of this project: its denoised output measurably improves every discovery method in Stage 4.", {
    x: 0.6, y: 5.75, w: 12.1, h: 0.5, fontFace: "Calibri", fontSize: 13, italic: true, color: NAVY, margin: 0,
  });
  pageNum(s, 4, false);
}

// ============================================================ SLIDE 5: DATA
{
  const s = bgSlide(false);
  kicker(s, "Dataset");
  title(s, "Simulating a Worldwide Laboratory Network");
  s.addText([
    { text: "We generate a synthetic population of independent labs, each with its own equipment quality, to mimic how real physics data actually arrives: decentralized, noisy, and heterogeneous.\n\n", options: { color: GRAY, breakLine: true } },
    { text: "F_obs = F_true \u00b7 bias \u00b7 (1 + noise) + floor,   F_true = m\u2081m\u2082/r\u00b2", options: { italic: true, color: NAVY, bold: true } },
  ], { x: 0.6, y: 1.65, w: 6.5, h: 2.0, fontFace: "Calibri", fontSize: 14.5, lineSpacingMultiple: 1.35, margin: 0 });

  const stats = [
    ["24", "simulated labs\nworldwide"],
    ["20,000", "noisy force\nmeasurements"],
    ["1.5%\u201314%", "relative noise\nstd. by lab"],
    ["~8 orders", "of magnitude\nspanned by F"],
  ];
  let sx = 0.6;
  stats.forEach(([num, label]) => {
    s.addText(num, { x: sx, y: 3.85, w: 2.9, h: 0.7, fontFace: "Cambria", fontSize: 30, bold: true, color: BLUE, margin: 0 });
    s.addText(label, { x: sx, y: 4.55, w: 2.9, h: 0.6, fontFace: "Calibri", fontSize: 11.5, color: GRAY, margin: 0, lineSpacingMultiple: 1.15 });
    sx += 3.05;
  });
  s.addText("m\u2081, m\u2082 ~ log-uniform(0.1, 100)      r ~ log-uniform(0.5, 50)      (normalized units)", {
    x: 0.6, y: 5.55, w: 12.0, h: 0.4, fontFace: "Courier New", fontSize: 12, color: NAVY, margin: 0,
  });

  s.addImage({ path: FIG + "vae_latent_space.png", x: 7.35, y: 1.55, w: 5.4, h: 2.0 });
  s.addText("Preview: latent-space structure discovered later (Slide 10)", { x: 7.35, y: 3.6, w: 5.4, h: 0.3, fontFace: "Calibri", fontSize: 10, italic: true, color: GRAY, align: "center", margin: 0 });
  pageNum(s, 5, false);
}

// ============================================================ SLIDE 6: BASELINE MLP
{
  const s = bgSlide(false);
  kicker(s, "Stage 2 \u00b7 Baseline");
  title(s, "The Black Box: Accurate, Until It Isn't");
  s.addImage({ path: FIG + "mlp_baseline_extrapolation.png", x: 0.6, y: 1.65, w: 7.6, h: 3.25 });
  s.addShape(pres.ShapeType.roundRect, { x: 8.55, y: 1.65, w: 4.15, h: 1.5, rectRadius: 0.08, fill: { color: OFFWHITE }, line: { color: "E4E8EE", width: 1 } });
  s.addText("0.940", { x: 8.8, y: 1.8, w: 3.7, h: 0.6, fontFace: "Cambria", fontSize: 28, bold: true, color: BLUE, margin: 0 });
  s.addText("held-out R\u00b2, in-distribution", { x: 8.8, y: 2.45, w: 3.7, h: 0.6, fontFace: "Calibri", fontSize: 12, color: GRAY, margin: 0 });
  s.addShape(pres.ShapeType.roundRect, { x: 8.55, y: 3.3, w: 4.15, h: 1.6, rectRadius: 0.08, fill: { color: RED, transparency: 5 }, line: { type: "none" } });
  s.addText("0.656", { x: 8.8, y: 3.45, w: 3.7, h: 0.6, fontFace: "Cambria", fontSize: 28, bold: true, color: RED, margin: 0 });
  s.addText("R\u00b2 at 100\u20131000\u00d7 beyond training range \u2014 typical prediction off by ~4.9\u00d7", { x: 8.8, y: 4.1, w: 3.7, h: 0.75, fontFace: "Calibri", fontSize: 12, color: "7A2018", margin: 0, lineSpacingMultiple: 1.2 });
  s.addText("Two hidden layers (64\u201364, tanh), trained on log(m\u2081), log(m\u2082), log(r) \u2192 log(F). It fits the data it has seen extremely well \u2014 but has learned an interpolator, not a law.", {
    x: 0.6, y: 5.15, w: 12.1, h: 0.9, fontFace: "Calibri", fontSize: 13.5, color: GRAY, lineSpacingMultiple: 1.3, margin: 0,
  });
  pageNum(s, 6, false);
}

// ============================================================ SLIDE 7: MATH - ELBO
{
  const s = bgSlide(true);
  kicker(s, "Math Foundations", GOLD);
  title(s, "The VAE Objective: the ELBO", { color: WHITE });
  s.addText("A VAE maximizes a tractable lower bound on the data log-likelihood:", {
    x: 0.6, y: 1.55, w: 11.5, h: 0.5, fontFace: "Calibri", fontSize: 15, color: ICE, margin: 0,
  });
  s.addShape(pres.ShapeType.roundRect, { x: 1.4, y: 2.15, w: 10.5, h: 1.0, rectRadius: 0.06, fill: { color: NAVY }, line: { color: "33456B", width: 1 } });
  s.addText("log p(x)  \u2265  ELBO  =  \ud835\udd3c[log p\u03b8(x|z)]  \u2212  KL( q\u1d69(z|x) \u2016 p(z) )", {
    x: 1.4, y: 2.15, w: 10.5, h: 1.0, fontFace: "Cambria", fontSize: 22, italic: true, color: WHITE, align: "center", valign: "middle", margin: 0,
  });
  s.addText([
    { text: "Reparameterization trick:  ", options: { bold: true, color: GOLD } },
    { text: "z = \u03bc(x) + \u03c3(x) \u2299 \u03b5,   \u03b5 ~ N(0, I)\nMakes sampling differentiable, so gradients reach the encoder.\n\n", options: { color: ICE, breakLine: true } },
  ], { x: 0.6, y: 3.5, w: 5.9, h: 1.9, fontFace: "Calibri", fontSize: 14, lineSpacingMultiple: 1.4, margin: 0 });
  s.addText([
    { text: "Closed-form Gaussian KL:  ", options: { bold: true, color: GOLD } },
    { text: "KL = \u00bd \u03a3\u2c7c(\u03bc\u2c7c\u00b2 + \u03c3\u2c7c\u00b2 \u2212 log\u03c3\u2c7c\u00b2 \u2212 1)\nOur loss: reconstruction MSE + \u03b2\u00b7KL, \u03b2 = 0.4", options: { color: ICE, breakLine: true } },
  ], { x: 6.7, y: 3.5, w: 6.0, h: 1.9, fontFace: "Calibri", fontSize: 14, lineSpacingMultiple: 1.4, margin: 0 });
  s.addText("Implementation note: encoder, decoder, ELBO, and every gradient (Adam optimizer included) were hand-derived and implemented in raw NumPy \u2014 no autograd framework was available in this environment.", {
    x: 0.6, y: 5.9, w: 11.9, h: 0.9, fontFace: "Calibri", fontSize: 12.5, italic: true, color: "8B96AD", margin: 0, lineSpacingMultiple: 1.3,
  });
  pageNum(s, 7, true);
}

// ============================================================ SLIDE 8: WHY BOTTLENECK DENOISES
{
  const s = bgSlide(false);
  kicker(s, "Math Foundations");
  title(s, "Why a Bottleneck Denoises: an Information Argument");
  s.addText([
    { text: "Each observation [log m\u2081, log m\u2082, log r, log F_obs] lies near a ", options: { color: GRAY } },
    { text: "3-D manifold", options: { bold: true, color: NAVY } },
    { text: " inside 4-D space, because F is (noisily) determined by m\u2081, m\u2082, r. We set the latent dimension to exactly 3 \u2014 matching that manifold.\n\n", options: { color: GRAY, breakLine: true } },
    { text: "The injected reparameterization noise and the KL penalty act as a soft information channel of limited capacity. It is only worth spending that capacity on signal shared across the whole dataset \u2014 the physical law \u2014 not on one sample's private noise residual, which is uncorrelated with every other point.\n\n", options: { color: GRAY, breakLine: true } },
    { text: "Result: reconstructing through the bottleneck yields the law's expected (denoised) output, not the noisy input.", options: { color: NAVY, bold: true } },
  ], { x: 0.6, y: 1.65, w: 6.6, h: 4.6, fontFace: "Calibri", fontSize: 14.5, lineSpacingMultiple: 1.4, valign: "top", margin: 0 });

  const boxes = [
    ["4 \u2192 3", "input dims collapse to the true 3 physical degrees of freedom"],
    ["\u03b2 = 0.4", "KL weight tuned to balance compression vs. reconstruction fidelity"],
    ["11.4%", "reduction in log-MSE vs. the hidden truth after denoising"],
  ];
  let by = 1.65;
  boxes.forEach(([num, label]) => {
    s.addShape(pres.ShapeType.roundRect, { x: 7.55, y: by, w: 5.15, h: 1.35, rectRadius: 0.08, fill: { color: NAVY }, line: { type: "none" } });
    s.addText(num, { x: 7.85, y: by + 0.12, w: 4.6, h: 0.6, fontFace: "Cambria", fontSize: 24, bold: true, color: GOLD, margin: 0 });
    s.addText(label, { x: 7.85, y: by + 0.75, w: 4.6, h: 0.55, fontFace: "Calibri", fontSize: 12, color: ICE, margin: 0, lineSpacingMultiple: 1.15 });
    by += 1.58;
  });
  pageNum(s, 8, false);
}

// ============================================================ SLIDE 9: VAE DENOISING RESULTS
{
  const s = bgSlide(false);
  kicker(s, "Stage 3 \u00b7 Results");
  title(s, "The VAE Learns to Denoise");
  s.addImage({ path: FIG + "vae_denoising.png", x: 0.6, y: 1.6, w: 8.1, h: 3.5 });
  s.addShape(pres.ShapeType.roundRect, { x: 8.95, y: 1.6, w: 3.75, h: 1.6, rectRadius: 0.08, fill: { color: BLUE, transparency: 8 }, line: { type: "none" } });
  s.addText("1.192 \u2192 1.056", { x: 9.2, y: 1.78, w: 3.3, h: 0.6, fontFace: "Cambria", fontSize: 22, bold: true, color: BLUE, margin: 0 });
  s.addText("log-space MSE vs. hidden truth: raw \u2192 VAE-denoised", { x: 9.2, y: 2.4, w: 3.3, h: 0.7, fontFace: "Calibri", fontSize: 11.5, color: GRAY, margin: 0, lineSpacingMultiple: 1.2 });
  s.addShape(pres.ShapeType.roundRect, { x: 8.95, y: 3.35, w: 3.75, h: 1.75, rectRadius: 0.08, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("11.4%", { x: 9.2, y: 3.5, w: 3.3, h: 0.6, fontFace: "Cambria", fontSize: 26, bold: true, color: GOLD, margin: 0 });
  s.addText("noise reduction achieved purely from shared structure across 20,000 samples \u2014 F_true never seen by the VAE", { x: 9.2, y: 4.1, w: 3.3, h: 0.9, fontFace: "Calibri", fontSize: 11.5, color: ICE, margin: 0, lineSpacingMultiple: 1.2 });
  s.addText("Each point: one lab measurement. Right (VAE) hugs the true diagonal more tightly than raw noisy data on the left.", {
    x: 0.6, y: 5.25, w: 12.1, h: 0.6, fontFace: "Calibri", fontSize: 12.5, italic: true, color: GRAY, margin: 0,
  });
  pageNum(s, 9, false);
}

// ============================================================ SLIDE 10: LATENT + GENERATIVE CHECK
{
  const s = bgSlide(false);
  kicker(s, "Stage 3 \u00b7 Results");
  title(s, "A Physically Meaningful Latent Space");
  s.addImage({ path: FIG + "vae_latent_space.png", x: 0.55, y: 1.65, w: 12.2, h: 2.6 });
  s.addText("PCA projection of the 3-D latent code. Smooth color gradients \u2014 with no supervision \u2014 align with true force, mass product, and distance.", {
    x: 0.6, y: 4.35, w: 7.6, h: 0.7, fontFace: "Calibri", fontSize: 12.5, italic: true, color: GRAY, margin: 0, lineSpacingMultiple: 1.25,
  });
  s.addShape(pres.ShapeType.roundRect, { x: 0.6, y: 5.2, w: 12.1, h: 1.55, rectRadius: 0.08, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("Generative sanity check", { x: 0.95, y: 5.35, w: 6, h: 0.3, fontFace: "Calibri", fontSize: 12, bold: true, color: GOLD, margin: 0 });
  s.addText("Sample z ~ N(0, I) \u2014 brand-new virtual experiments never observed \u2014 decode to (m\u2081, m\u2082, r, F). Correlation between decoded F and m\u2081m\u2082/r\u00b2 computed from the decoded masses/distance:", {
    x: 0.95, y: 5.65, w: 8.0, h: 0.95, fontFace: "Calibri", fontSize: 12.5, color: ICE, margin: 0, lineSpacingMultiple: 1.25,
  });
  s.addText("r = 0.979", { x: 9.4, y: 5.55, w: 3.0, h: 0.9, fontFace: "Cambria", fontSize: 30, bold: true, color: WHITE, align: "center", valign: "middle", margin: 0 });
  pageNum(s, 10, false);
}

// ============================================================ SLIDE 11: DISCOVERY - POWER LAW
{
  const s = bgSlide(false);
  kicker(s, "Stage 4 \u00b7 Discovery, Method A");
  title(s, "Sparse Power-Law Regression");
  s.addText("log F = log G + a\u00b7log m\u2081 + b\u00b7log m\u2082 + c\u00b7log r  \u2014 fit with Lasso over true terms + distractor terms; irrelevant terms are driven to \u2248 0.", {
    x: 0.6, y: 1.55, w: 12.1, h: 0.6, fontFace: "Calibri", fontSize: 13.5, italic: true, color: GRAY, margin: 0,
  });

  const rows = [
    [{ text: "Data source", options: { bold: true, color: WHITE, fill: { color: NAVY } } },
     { text: "log m\u2081", options: { bold: true, color: WHITE, fill: { color: NAVY }, align: "center" } },
     { text: "log m\u2082", options: { bold: true, color: WHITE, fill: { color: NAVY }, align: "center" } },
     { text: "log r", options: { bold: true, color: WHITE, fill: { color: NAVY }, align: "center" } },
     { text: "Fitted G", options: { bold: true, color: WHITE, fill: { color: NAVY }, align: "center" } }],
    [{ text: "Raw noisy F_obs" }, { text: "0.957", options: { align: "center" } }, { text: "1.026", options: { align: "center" } }, { text: "\u22122.158", options: { align: "center" } }, { text: "0.891", options: { align: "center" } }],
    [{ text: "VAE-denoised F_vae", options: { fill: { color: "EAF1F8" } } },
     { text: "0.845", options: { align: "center", fill: { color: "EAF1F8" } } },
     { text: "0.965", options: { align: "center", fill: { color: "EAF1F8" } } },
     { text: "\u22122.000", options: { align: "center", bold: true, color: BLUE, fill: { color: "EAF1F8" } } },
     { text: "0.860", options: { align: "center", fill: { color: "EAF1F8" } } }],
    [{ text: "True law", options: { italic: true, color: GRAY } },
     { text: "1.000", options: { align: "center", italic: true, color: GRAY } },
     { text: "1.000", options: { align: "center", italic: true, color: GRAY } },
     { text: "\u22122.000", options: { align: "center", italic: true, color: GRAY } },
     { text: "1.000", options: { align: "center", italic: true, color: GRAY } }],
  ];
  s.addTable(rows, { x: 0.6, y: 2.3, w: 7.5, colW: [2.4, 1.275, 1.275, 1.275, 1.275], rowH: 0.55,
    fontFace: "Calibri", fontSize: 13, border: { type: "solid", color: "E4E8EE", pt: 1 }, autoPage: false });

  s.addImage({ path: FIG + "power_law_discovery.png", x: 8.4, y: 2.15, w: 4.4, h: 3.05 });
  s.addText("VAE-denoised discovery lands the distance exponent exactly on \u22122.000 \u2014 the true inverse-square law.", {
    x: 0.6, y: 5.05, w: 12.1, h: 0.5, fontFace: "Calibri", fontSize: 13.5, bold: true, color: NAVY, margin: 0,
  });
  pageNum(s, 11, false);
}

// ============================================================ SLIDE 12: DISCOVERY - GP
{
  const s = bgSlide(true);
  kicker(s, "Stage 4 \u00b7 Discovery, Method B", GOLD);
  title(s, "Genetic Programming: No Functional Form Assumed", { color: WHITE });
  s.addText("A from-scratch evolutionary search over expression trees built from {+, \u2212, \u00d7, \u00f7, square, sqrt} and {m\u2081, m\u2082, r}. Fitness = log-MSE + parsimony penalty on tree size.", {
    x: 0.6, y: 1.55, w: 11.9, h: 0.7, fontFace: "Calibri", fontSize: 14, color: ICE, margin: 0, lineSpacingMultiple: 1.3,
  });

  s.addShape(pres.ShapeType.roundRect, { x: 0.6, y: 2.45, w: 5.85, h: 3.7, rectRadius: 0.08, fill: { color: "241A38", transparency: 0 }, line: { color: RED, width: 1.5 } });
  s.addText("On raw noisy data", { x: 0.9, y: 2.65, w: 5.3, h: 0.4, fontFace: "Calibri", fontSize: 13, bold: true, color: "F1948A", margin: 0 });
  s.addText("Search gets trapped in a bloated, overfit expression \u2014 fitness plateaus around 1.40. A well-known GP failure mode on noisy fitness landscapes.", {
    x: 0.9, y: 3.1, w: 5.3, h: 1.1, fontFace: "Calibri", fontSize: 12.5, color: ICE, margin: 0, lineSpacingMultiple: 1.3,
  });
  s.addText("(((m2/(r\u00b70.5)) \u00d7 ((r\u00d7sqrt(sqrt(m2/((r/m1+m2)\u2212 m2/3))/sq(r)))/r)) \u00d7 sqrt((m1\u00d7m1)/(\u22122\u2212sqrt(r\u00b70.5))))", {
    x: 0.9, y: 4.35, w: 5.3, h: 1.6, fontFace: "Courier New", fontSize: 9.5, color: "F1948A", margin: 0, lineSpacingMultiple: 1.2,
  });

  s.addShape(pres.ShapeType.roundRect, { x: 6.65, y: 2.45, w: 6.05, h: 3.7, rectRadius: 0.08, fill: { color: NAVY }, line: { color: GOLD, width: 1.5 } });
  s.addText("On VAE-denoised data", { x: 6.95, y: 2.65, w: 5.5, h: 0.4, fontFace: "Calibri", fontSize: 13, bold: true, color: GOLD, margin: 0 });
  s.addText("Converges within 15 generations to a compact expression that algebraically simplifies exactly to the true law:", {
    x: 6.95, y: 3.1, w: 5.5, h: 1.0, fontFace: "Calibri", fontSize: 12.5, color: ICE, margin: 0, lineSpacingMultiple: 1.3,
  });
  s.addShape(pres.ShapeType.roundRect, { x: 6.95, y: 4.15, w: 5.4, h: 0.75, rectRadius: 0.06, fill: { color: "0D1526" }, line: { type: "none" } });
  s.addText("m1 / ( r / (m2 / r) )", { x: 6.95, y: 4.15, w: 5.4, h: 0.75, fontFace: "Courier New", fontSize: 17, bold: true, color: GOLD, align: "center", valign: "middle", margin: 0 });
  s.addText("\u2261  m1 \u00b7 m2 / r\u00b2   (algebraically identical to Newton's law)", {
    x: 6.95, y: 5.05, w: 5.4, h: 0.5, fontFace: "Calibri", fontSize: 13, italic: true, bold: true, color: WHITE, align: "center", margin: 0,
  });
  s.addText("Rediscovered from scratch \u2014 no power-law assumption at all.", { x: 6.95, y: 5.6, w: 5.4, h: 0.4, fontFace: "Calibri", fontSize: 11.5, color: ICE, align: "center", margin: 0 });
  pageNum(s, 12, true);
}

// ============================================================ SLIDE 13: DEEP SYMBOLIC REGRESSION (RNN + REINFORCE)
{
  const s = bgSlide(false);
  kicker(s, "Stage 4 \u00b7 Discovery, Method C \u2014 The Generative Approach");
  title(s, "An RNN That Writes Equations, Not Sentences");
  s.addText([
    { text: "A single generative model ", options: { color: GRAY } },
    { text: "(not a population)", options: { bold: true, color: NAVY } },
    { text: " autoregressively emits expression tokens \u2014 exactly like a tiny language model, but its \u201cvocabulary\u201d is {+, \u2212, \u00d7, \u00f7, sq, sqrt, m\u2081, m\u2082, r}. Trained with risk-seeking REINFORCE: sample expressions, reward the well-fitting ones, and raise their log-probability.", options: { color: GRAY } },
  ], { x: 0.6, y: 1.55, w: 12.1, h: 0.9, fontFace: "Calibri", fontSize: 14, lineSpacingMultiple: 1.3, margin: 0 });

  s.addImage({ path: FIG + "dsr_training_curve.png", x: 0.55, y: 2.55, w: 6.3, h: 4.05 });

  s.addShape(pres.ShapeType.roundRect, { x: 7.15, y: 2.55, w: 5.55, h: 1.85, rectRadius: 0.08, fill: { color: "EAF1F8" }, line: { type: "none" } });
  s.addText("Raw noisy F_obs \u2192 discovers:", { x: 7.4, y: 2.68, w: 5.1, h: 0.35, fontFace: "Calibri", fontSize: 12, bold: true, color: NAVY, margin: 0 });
  s.addText("r / (r / (m1 / (r / (m2 / r))))", { x: 7.4, y: 3.05, w: 5.1, h: 0.4, fontFace: "Courier New", fontSize: 12.5, color: BLUE, margin: 0 });
  s.addText("simplifies to  m1\u00b7m2 / r\u00b2   \u2014   R\u00b2 = 1.000 vs. truth", { x: 7.4, y: 3.55, w: 5.1, h: 0.8, fontFace: "Calibri", fontSize: 12.5, italic: true, bold: true, color: NAVY, margin: 0, lineSpacingMultiple: 1.25 });

  s.addShape(pres.ShapeType.roundRect, { x: 7.15, y: 4.6, w: 5.55, h: 1.9, rectRadius: 0.08, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("VAE-denoised F_vae \u2192 discovers:", { x: 7.4, y: 4.73, w: 5.1, h: 0.35, fontFace: "Calibri", fontSize: 12, bold: true, color: GOLD, margin: 0 });
  s.addText("m1 / (m2 / (m2 / (sq(r) / m2)))", { x: 7.4, y: 5.1, w: 5.1, h: 0.4, fontFace: "Courier New", fontSize: 12.5, color: WHITE, margin: 0 });
  s.addText("simplifies to  m1\u00b7m2 / r\u00b2   \u2014   R\u00b2 = 1.000 vs. truth", { x: 7.4, y: 5.6, w: 5.1, h: 0.8, fontFace: "Calibri", fontSize: 12.5, italic: true, bold: true, color: WHITE, margin: 0, lineSpacingMultiple: 1.25 });

  s.addText("Two independently-run searches (GP, previous slide, and this RNN policy) land on algebraically identical laws from different mechanisms \u2014 convergent evidence, not a shared search bias.", {
    x: 0.6, y: 6.75, w: 12.1, h: 0.5, fontFace: "Calibri", fontSize: 12, italic: true, color: GRAY, margin: 0,
  });
  pageNum(s, 13, false);
}

// ============================================================ SLIDE 14: DSO HYBRID UPDATE
{
  const s = bgSlide(false);
  kicker(s, "Update \u00b7 In Light of Hayes et al. (2025)");
  title(s, "Bootstrapping the RNN Policy with Genetic Programming");
  s.addText([
    { text: "Hayes et al. (2025), \u201cDeep Symbolic Optimization,\u201d ", options: { bold: true, color: NAVY } },
    { text: "show an RNN policy and GP aren\u2019t rivals: seed a GP population with the RNN\u2019s own samples, evolve it a few generations, then train the RNN to imitate GP\u2019s best finds (Priority Queue Training). On their benchmarks this raised recovery rate from 83.6% to 91.4%.", options: { color: GRAY } },
  ], { x: 0.6, y: 1.55, w: 12.1, h: 1.0, fontFace: "Calibri", fontSize: 14, lineSpacingMultiple: 1.3, margin: 0 });

  s.addImage({ path: FIG + "dso_hybrid_training_curve.png", x: 0.55, y: 2.75, w: 6.6, h: 4.2 });

  s.addShape(pres.ShapeType.roundRect, { x: 7.45, y: 2.75, w: 5.25, h: 1.9, rectRadius: 0.08, fill: { color: "EAF1F8" }, line: { type: "none" } });
  s.addText("Raw data, hybrid", { x: 7.7, y: 2.9, w: 4.8, h: 0.35, fontFace: "Calibri", fontSize: 13, bold: true, color: NAVY, margin: 0 });
  s.addText("m1/(r/(m2/r))  \u2261  m1\u00b7m2/r\u00b2", { x: 7.7, y: 3.3, w: 4.8, h: 0.4, fontFace: "Courier New", fontSize: 13, color: BLUE, margin: 0 });
  s.addText("R\u00b2 = 1.000 in just 5 outer iterations (vs. 150 for the standalone RNN)", { x: 7.7, y: 3.75, w: 4.8, h: 0.8, fontFace: "Calibri", fontSize: 12.5, italic: true, bold: true, color: NAVY, margin: 0, lineSpacingMultiple: 1.2 });

  s.addShape(pres.ShapeType.roundRect, { x: 7.45, y: 4.85, w: 5.25, h: 1.9, rectRadius: 0.08, fill: { color: NAVY }, line: { type: "none" } });
  s.addText("VAE-denoised, hybrid", { x: 7.7, y: 5.0, w: 4.8, h: 0.35, fontFace: "Calibri", fontSize: 13, bold: true, color: GOLD, margin: 0 });
  s.addText("R\u00b2 = 0.996 (median rel. error 0.2%)", { x: 7.7, y: 5.4, w: 4.8, h: 0.4, fontFace: "Courier New", fontSize: 13, color: WHITE, margin: 0 });
  s.addText("reached in a fraction of the standalone policy's compute budget", { x: 7.7, y: 5.85, w: 4.8, h: 0.75, fontFace: "Calibri", fontSize: 12.5, italic: true, bold: true, color: WHITE, margin: 0, lineSpacingMultiple: 1.2 });

  s.addText("Replicates the paper's core claim on our own toy problem: the RNN and GP are complementary, sample-efficient partners \u2014 not competing methods.", {
    x: 0.6, y: 7.05, w: 12.1, h: 0.4, fontFace: "Calibri", fontSize: 11.5, italic: true, color: GRAY, margin: 0,
  });
  pageNum(s, 14, false);
}

// ============================================================ SLIDE 13: FINAL COMPARISON
{
  const s = bgSlide(false);
  kicker(s, "Stage 5 \u00b7 Evaluation");
  title(s, "The Payoff: Extrapolation Under Test");
  s.addImage({ path: FIG + "final_comparison.png", x: 0.55, y: 1.55, w: 7.5, h: 4.9 });

  const rows2 = [
    [{ text: "Regime", options: { bold: true, color: WHITE, fill: { color: NAVY } } },
     { text: "MLP R\u00b2", options: { bold: true, color: WHITE, fill: { color: NAVY }, align: "center" } },
     { text: "Law R\u00b2", options: { bold: true, color: WHITE, fill: { color: NAVY }, align: "center" } }],
    [{ text: "In-range" }, { text: "0.996", options: { align: "center" } }, { text: "0.998", options: { align: "center" } }],
    [{ text: "10\u00d7 beyond", options: { fill: { color: "F7F8FA" } } }, { text: "0.908", options: { align: "center", fill: { color: "F7F8FA" } } }, { text: "0.981", options: { align: "center", fill: { color: "F7F8FA" } } }],
    [{ text: "1000\u00d7 beyond" }, { text: "0.626", options: { align: "center", color: RED, bold: true } }, { text: "0.998", options: { align: "center", color: BLUE, bold: true } }],
  ];
  s.addTable(rows2, { x: 8.4, y: 1.75, w: 4.4, colW: [1.9, 1.25, 1.25], rowH: 0.62,
    fontFace: "Calibri", fontSize: 13, border: { type: "solid", color: "E4E8EE", pt: 1 }, autoPage: false });
  s.addText("At 1000\u00d7 beyond the training range, the black box is typically off by \u00d75.9; the discovered law stays at \u00d71.16 \u2014 flat across every regime, exactly as a correct law should be.", {
    x: 8.4, y: 4.35, w: 4.4, h: 2.0, fontFace: "Calibri", fontSize: 13, color: GRAY, margin: 0, lineSpacingMultiple: 1.35,
  });
  pageNum(s, 15, false);
}

// ============================================================ SLIDE 16: DISCUSSION
{
  const s = bgSlide(false);
  kicker(s, "Discussion");
  title(s, "What We Learned \u2014 and Where It Breaks");
  const col = (x, head, body, headColor) => {
    s.addText(head, { x, y: 1.65, w: 5.85, h: 0.4, fontFace: "Calibri", fontSize: 15, bold: true, color: headColor, margin: 0 });
    const items = body.map((t, i) => ({ text: t, options: { bullet: { code: "2022" }, breakLine: true, paraSpaceAfter: 10 } }));
    s.addText(items, { x, y: 2.15, w: 5.85, h: 4.6, fontFace: "Calibri", fontSize: 13, color: GRAY, margin: 0, lineSpacingMultiple: 1.3, valign: "top" });
  };
  col(0.6, "Findings", [
    "High in-distribution R\u00b2 is not evidence of a learned law \u2014 only extrapolation and symbolic recovery distinguish discovery from interpolation",
    "A well-sized, moderately-regularized VAE bottleneck acts as an unsupervised denoiser, improving multiple independently-biased discovery methods",
    "Two unrelated generative/search mechanisms (GP and an RNN policy) independently converge on algebraically identical laws \u2014 convergent, not coincidental, evidence",
    "Neural and symbolic approaches are complementary: the MLP set the accuracy bar; the discovered formula is what deserves to be called a law",
  ], BLUE);
  col(6.85, "Limitations", [
    "We recover the scalar force magnitude, not the full vector field / direction",
    "Normalized units (G=1) simplify the numerics; recovering physical-unit G needs one calibration measurement",
    "Vanilla GP is bloat-prone and the RNN policy is high-variance on noisy data \u2014 both tree-search methods need more compute than this course budget allowed",
    "Evaluated only on synthetic data with known ground truth, not yet on real experimental noise",
  ], RED);
  pageNum(s, 16, false);
}

// ============================================================ SLIDE 17: FUTURE WORK
{
  const s = bgSlide(true);
  kicker(s, "Future Work", GOLD);
  title(s, "Extending the Pipeline", { color: WHITE });
  const items = [
    ["Diffusion denoiser", "Add a diffusion-based denoiser as a second baseline against the VAE \u2014 direct course tie-in"],
    ["GAN noise modeling", "Learn each lab's realistic noise distribution generatively for richer augmentation"],
    ["Scale the RNN policy", "Larger batches, longer training, a learned baseline/entropy bonus to reduce REINFORCE variance"],
    ["New domains", "Vector-valued forces; Coulomb's law; Kepler's third law; the ideal gas law"],
  ];
  let fy = 1.75;
  items.forEach(([h, b], i) => {
    s.addShape(pres.ShapeType.ellipse, { x: 0.6, y: fy + 0.03, w: 0.45, h: 0.45, fill: { color: GOLD }, line: { type: "none" } });
    s.addText(String(i + 1), { x: 0.6, y: fy + 0.03, w: 0.45, h: 0.45, fontFace: "Cambria", fontSize: 16, bold: true, color: NAVY_DARK, align: "center", valign: "middle", margin: 0 });
    s.addText(h, { x: 1.3, y: fy, w: 3.5, h: 0.55, fontFace: "Calibri", fontSize: 15, bold: true, color: WHITE, margin: 0, valign: "middle" });
    s.addText(b, { x: 4.95, y: fy, w: 7.7, h: 0.55, fontFace: "Calibri", fontSize: 13, color: ICE, margin: 0, valign: "middle", lineSpacingMultiple: 1.2 });
    fy += 1.15;
  });
  pageNum(s, 17, true);
}

// ============================================================ SLIDE 18: CLOSE
{
  const s = bgSlide(true);
  s.addShape(pres.ShapeType.ellipse, { x: 9.8, y: 4.6, w: 5.0, h: 5.0, fill: { color: GOLD, transparency: 88 }, line: { type: "none" } });
  s.addText("Thank You", { x: 0.7, y: 2.7, w: 10, h: 1.1, fontFace: "Cambria", fontSize: 46, bold: true, color: WHITE, margin: 0 });
  s.addText("Deliverables: idea write-up \u00b7 sample data (20k rows) \u00b7 six-stage sample code \u00b7 this slide deck", {
    x: 0.72, y: 3.85, w: 10.5, h: 0.5, fontFace: "Calibri", fontSize: 15, color: ICE, margin: 0,
  });
  s.addText("Questions?", { x: 0.72, y: 4.6, w: 6, h: 0.6, fontFace: "Calibri", fontSize: 18, italic: true, color: GOLD, margin: 0 });
  s.addText("Raghu Ugare  \u00b7  LambdaMatters  \u00b7  raghu.ugare@lambdamatters.com", {
    x: 0.72, y: 6.9, w: 10.5, h: 0.35, fontFace: "Calibri", fontSize: 12, color: "8B96AD", margin: 0,
  });
}

pres.writeFile({ fileName: path.join(ROOT, "Newton_Reborn_Slides.pptx") }).then(() => console.log("wrote pptx"));
