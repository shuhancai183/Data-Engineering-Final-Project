// 7-minute Project 6 talk (9 timed slides) + backup slides for Q&A. Usage: node build_7min.js <out.pptx>
// Numbers: data_hpc.json (prep_hpc.py) and the design-value sweep summary; the few values computed later
// (F1 mode with LR only, Qwen-label breakdown) are in LATE below with their source.
const pptxgen = require("pptxgenjs");
const fs = require("fs");
const path = require("path");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const D = JSON.parse(fs.readFileSync(path.join(__dirname, "data_hpc.json"), "utf8"));
const SWP = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "hpc_results", "unz_sweep", "results", "sweep_summary", "sweep_summary.json"), "utf8"));
const OUT = process.argv[2] || "talk.pptx";

const THEME = {
  name: "Needle", headFontFace: "Cambria", bodyFontFace: "Calibri",
  colors: { dk1: "1B2430", lt1: "FFFFFF", dk2: "0F4C5C", lt2: "EEF3F4", accent1: "E09F3E", accent2: "0F4C5C", accent3: "9AA5AE", accent4: "5F6B76", accent5: "C8553D", accent6: "5B8E7D", hlink: "0F4C5C", folHlink: "5F6B76" },
};
const HEX = { ink: "1B2430", teal: "0F4C5C", amber: "E09F3E", grey: "9AA5AE", dgrey: "5F6B76", rust: "C8553D", mist: "EEF3F4", green: "5B8E7D", white: "FFFFFF", line: "D5DCDF", sand: "FBE7C6" };
const MCOL = { chung: HEX.grey, lts_bert: HEX.dgrey, anchoral_lr_oracle: "5C93A1", seals: HEX.rust, qsb: HEX.amber, qsb_switch: HEX.teal };
const SHORT = { chung: "Chung", lts_bert: "LTS", anchoral_lr_oracle: "AnchorAL*", seals: "SEALS", qsb: "QSB", qsb_switch: "Switch (F1 mode)" };

// Computed from results/all_hpc.csv after data_hpc.json was written (see README "F1 mode: with BERT or with LR only").
const LATE = { lr_only_f1_gold: 0.417, lr_only_f1_qwen: 0.396, lr_only_reuse_s: 13.3, bert_wl: "39–16", qwen_bert_wl: "15–38", kinds_reuse_s: 3.4 };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Finding rare positives fast";
pres.author = "Group 7";
const C = pres.SchemeColor;

pres.defineSlideMaster({
  title: "TITLE_DARK", background: { color: HEX.ink },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 1.7, w: 11.7, h: 1.7, fontSize: 44, bold: true, color: C.background1, valign: "bottom", align: "left", fontFace: THEME.headFontFace }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 3.6, w: 11.7, h: 2.8, fontSize: 20, color: "CADCE0", valign: "top" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT", background: { color: HEX.white }, margin: [0.5, 0.6, 0.6, 0.6],
  objects: [{ placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.35, w: 12.1, h: 0.95, fontSize: 28, bold: true, color: C.text1, valign: "middle", fontFace: THEME.headFontFace }, text: "" } }],
  slideNumber: { x: 12.45, y: 7.0, w: 0.5, h: 0.3, fontSize: 10, color: HEX.dgrey },
});

const content = (sec, title) => { const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: sec }); s.addText(title, { placeholder: "title" }); return s; };
const txt = (s, t, o) => s.addText(t, { isTextBox: true, margin: 0, fontSize: 15, color: HEX.ink, valign: "top", ...o });
const card = (s, x, y, w, h, fill) => s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: fill || HEX.mist }, line: { color: fill || HEX.mist }, rectRadius: 0.08 });
const f2 = v => v.toFixed(2), f3 = v => v.toFixed(3);
const G = D.gold.overall, Q = D.llm.overall, WG = D.gold.wins, WQ = D.llm.wins;
const tbl = { border: { type: "solid", pt: 0.5, color: HEX.line }, valign: "middle", color: HEX.ink, fontFace: "Calibri" };
const hrow = cells => cells.map(t => ({ text: t, options: { bold: true, color: HEX.white, fill: { color: HEX.teal } } }));
const zebra = (rows, boldRows = []) => rows.map((r, i) => r.map(c => ({ text: c, options: { fill: { color: i % 2 ? HEX.mist : HEX.white }, bold: boldRows.includes(i) } })));
const chartBase = () => ({
  catAxisLabelColor: HEX.dgrey, valAxisLabelColor: HEX.dgrey, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", titleFontFace: "+mn-lt",
  catAxisLabelFontSize: 11, valAxisLabelFontSize: 11, dataLabelFontSize: 11, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false, showValue: true,
  dataLabelColor: HEX.ink, titleColor: HEX.ink, titleFontSize: 14, showTitle: true, valAxisHidden: true,
});
const sub = (base, s) => [{ text: base }, { text: s, options: { subscript: true } }];
const pt = (c, cond, v) => SWP.points[`${c}|${cond}`].find(p => Math.abs(p.value - v) < 1e-9);
const KM = { gold: pt("random", "gold", 0.05), llm: pt("random", "llm", 0.05) };
const ppcX = G.qsb.ppc_true / G.chung.ppc_true, ppcL = G.qsb.ppc_true / G.lts_bert.ppc_true, spd = G.lts_bert.t_total_s / G.qsb.t_total_s;

// ============================================================ 1 title (0:15)
pres.addSection({ title: "Talk" });
let s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Talk" });
s.addText("Finding rare positives fast", { placeholder: "title" });
s.addText([
  { text: "QSB and QSB-Switch: more needles per LLM call and a better proxy, at query-engine speed", options: { breakLine: true } },
  { text: "Project 6, Direction B · NYU Data Engineering · Fall 2026", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 10 } },
  { text: "Group 7: Shuhan Cai · Heyao Tang · Raffael Davila", options: { bold: true, color: "FFFFFF", breakLine: true } },
  { text: "github.com/shuhancai183/Data-Engineering-Final-Project" },
], { placeholder: "body" });
s.addNotes("[0:15] We are Group 7: Shuhan, Heyao and Raffael. Our project is Direction B: finding rare positives cheaply, and our code and results are on GitHub.");

// ============================================================ 2 problem (0:50)
s = content("Talk", "Cheap proxies fail exactly when positives are rare");
card(s, 0.6, 1.5, 12.1, 1.05, HEX.sand);
txt(s, [{ text: "WHERE AI.IF('the ad sells a real shark product', title)", options: { fontFace: "Consolas", bold: true } }, { text: "  costs one LLM call per row. Shortcut: label a sample, train a cheap proxy, run it on the rest.", options: {} }], { x: 0.85, y: 1.68, w: 11.7, h: 0.75, fontSize: 16, valign: "middle" });
[["Chung et al., SIGMOD 2026", "Random sample → LR proxy, 100× cheaper than the LLM.", `At 0.5% positives, 500 random labels hold only 1–5 positives. Its fallback check still keeps the proxy in ${Math.round((1 - D.gold.chung_fallback_rate) * 100)}% of runs.`],
 ["LTS, SIGMOD 2025", "Cluster bandit + BERT retrained every round; finds rare positives.", `Runs for hours. Its reward (F1 gain on a validation set) rarely fires without positives: ${D.gold.lts_accepted.toFixed(1)} of 10 rounds.`]].forEach(([h, a, b], i) => {
  const x = 0.6 + i * 6.15;
  card(s, x, 2.8, 5.9, 2.75);
  txt(s, h, { x: x + 0.3, y: 2.98, w: 5.3, h: 0.45, fontSize: 19, bold: true, color: HEX.teal, fontFace: THEME.headFontFace });
  txt(s, a, { x: x + 0.3, y: 3.5, w: 5.3, h: 0.7, fontSize: 15 });
  txt(s, b, { x: x + 0.3, y: 4.25, w: 5.3, h: 1.2, fontSize: 15, color: HEX.rust });
});
txt(s, [{ text: "Our question: ", options: { bold: true, color: HEX.teal } }, { text: "with a fixed budget of LLM labels, can a sampler find more, and more varied, positives per call than both papers, train a better proxy, and still run at query speed?" }], { x: 0.6, y: 5.8, w: 12.1, h: 0.9, fontSize: 17 });
s.addNotes("[0:50] A semantic filter calls an LLM on every row, which is too expensive at scale. Chung et al. label a random sample and train a small proxy. That works when positives are common, but at half a percent, five hundred random labels hold one to five positives, and their safety check still keeps the bad proxy. LTS goes looking for rare positives, but it retrains BERT every round, runs for hours, and its reward rarely fires without positives. Our question: with a fixed label budget, can we find more and more varied positives than both papers, train a better proxy, and still be fast?");

// ============================================================ 3 setup (0:40)
s = content("Talk", "Same data, labels, budget and hardware for every method");
s.addTable([hrow(["Dataset", "Role", "Positive rates run"]), ...zebra([
  ["Toxic Conversations", "Chung's benchmark", "7.9%, 1%, 0.5%"],
  ["Jigsaw threat", "naturally rare", "0.30%"],
  ["Jigsaw severe", "naturally rare", "1.9%, 0.5%"],
  ["LTS Shark (eBay ads)", "nuanced predicate", "5.5%, 1%, 0.5%"],
])], { ...tbl, x: 0.6, y: 1.55, w: 6.6, colW: [2.5, 2.0, 2.1], fontSize: 15, rowH: 0.62 });
txt(s, [
  { text: "Baselines re-implemented: Chung, LTS, AnchorAL, SEALS, plus Qwen-written keywords and examples", options: { bullet: true, breakLine: true } },
  { text: "Budgets 500 and 2,000 labels (plus 1,000 and 5,000), 5 seeds: 90 paired runs per method", options: { bullet: true, breakLine: true } },
  { text: "Two labelers: Qwen2.5-14B labelling every row, and gold labels used as a perfect, strong LLM", options: { bullet: true, breakLine: true } },
  { text: "F1 always measured on human labels", options: { bullet: true, breakLine: true } },
  { text: "All on NYU Burst A100s: about 60 GPU-hours", options: { bullet: true } },
], { x: 7.6, y: 1.55, w: 5.1, h: 3.6, fontSize: 15, paraSpaceAfter: 8 });
card(s, 0.6, 5.0, 12.1, 1.3);
txt(s, [
  { text: "Three values, as the handout asks\n", options: { bold: true, color: HEX.teal } },
  { text: "Positives per call", options: { bold: true } }, { text: " = true positives found / LLM calls.   " },
  { text: "Kinds", options: { bold: true } }, { text: " = share of 20 clusters of the positives that the sample hits.   " },
  { text: "F1", options: { bold: true } }, { text: " = the final proxy's F1 on a held-out test set." },
], { x: 0.85, y: 5.12, w: 11.6, h: 1.1, fontSize: 16 });
s.addNotes("[0:40] We used four datasets with human labels: Toxic Conversations to reproduce Chung, two naturally rare Jigsaw labels, and LTS's shark ads, at nine positive rates. Every method gets the same budget and labels. We ran everything twice: with Qwen 2.5 14B labelling every row on NYU's A100s, and with the gold labels standing in for a perfect, strong LLM. We measure true positives per LLM call, kinds of positives covered, and the proxy's F1 on human labels.");

// ============================================================ 4 QSB (0:55)
s = content("Talk", "QSB: an LTS-style bandit that finds needles in milliseconds");
{
  // flow: setup (1-2, seeds labelled) -> loop (3 reward -> 4 clusters -> 5 rows -> 6 label -> 3) -> exit from 3 when the budget is spent
  const W = 2.1, H = 1.52, R1 = 1.75, R2 = 3.55;
  const X = { s1: 0.6, s2: 2.95, l3: 5.4, l4: 8.1, out: 10.6 };
  const seg = (x1, y1, x2, y2, head) => s.addShape(pres.shapes.LINE, { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1),
    flipH: x2 < x1, flipV: y2 < y1, line: { color: HEX.dgrey, width: 1.75, ...(head ? { endArrowType: "triangle" } : {}) } });
  const arrow = (x1, y1, x2, y2) => seg(x1, y1, x2, y2, true);
  const box = (x, y, n, h, d, fill) => {
    card(s, x, y, W, H, fill || HEX.white);
    s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w: W, h: H, fill: { type: "none" }, line: { color: HEX.line, width: 1 }, rectRadius: 0.08 });
    s.addShape(pres.shapes.OVAL, { x: x + 0.1, y: y + 0.1, w: 0.32, h: 0.32, fill: { color: HEX.amber }, line: { color: HEX.amber } });
    txt(s, n, { x: x + 0.1, y: y + 0.1, w: 0.32, h: 0.32, fontSize: 12, bold: true, align: "center", valign: "middle" });
    txt(s, h, { x: x + 0.5, y: y + 0.1, w: W - 0.58, h: 0.32, fontSize: 13, bold: true, color: HEX.teal, valign: "middle" });
    txt(s, d, { x: x + 0.12, y: y + 0.48, w: W - 0.22, h: H - 0.52, fontSize: 11 });
  };
  txt(s, "Once, before labelling", { x: 0.6, y: 1.42, w: 4.5, h: 0.3, fontSize: 12, bold: true, color: HEX.dgrey });
  card(s, X.l3 - 0.12, 1.38, X.l4 + W + 0.12 - (X.l3 - 0.12), R2 + H + 0.12 - 1.38);
  txt(s, "The loop", { x: X.l3, y: 1.42, w: 1.2, h: 0.3, fontSize: 12, bold: true, color: HEX.teal });
  box(X.s1, R1, "1", "Make 50 clusters", "We split the rows into 50 clusters once. Clusters near the query get a head start in step 4.");
  box(X.s2, R1, "2", "Pick seeds", "Up to 10% of the label budget (50 of 500) goes to the rows nearest the query, at most 3 per cluster. The LLM labels them.");
  box(X.l3, R1, "3", "Reward, retrain", "Each positive is a win for its cluster, and each negative is a loss. The LR is retrained in milliseconds.");
  box(X.l4, R1, "4", "Pick clusters", "For each of 21 slots, every cluster draws a random score from its wins and losses. The top score wins.");
  box(X.l4, R2, "5", "Pick 25 rows", "The LR picks its likeliest positives in those clusters. Four random rows (15%) come from the whole table.");
  box(X.l3, R2, "6", "LLM labels rows", "The LLM labels the 25 rows positive or negative. These labels go back to step 3.");
  box(X.out, R1, "7", "Output", "When the label budget (500 or 2,000) is spent, the last LR runs over the whole table.", HEX.sand);
  const m1 = R1 + H / 2, m2 = R2 + H / 2;
  arrow(X.s1 + W, m1, X.s2, m1);
  arrow(X.s2 + W, m1, X.l3, m1);
  arrow(X.l3 + W, m1, X.l4, m1);
  txt(s, "budget left", { x: X.l3 + W, y: m1 - 0.42, w: X.l4 - X.l3 - W, h: 0.38, fontSize: 9, color: HEX.dgrey, align: "center" });
  arrow(X.l4 + W / 2, R1 + H, X.l4 + W / 2, R2);
  arrow(X.l4, m2, X.l3 + W, m2);
  arrow(X.l3 + W / 2, R2, X.l3 + W / 2, R1 + H);
  // exit from step 3, routed above step 4
  const ex = X.l3 + W - 0.35, ey = 1.6, ox = X.out + W / 2;
  seg(ex, R1, ex, ey, false);
  seg(ex, ey, ox, ey, false);
  arrow(ox, ey, ox, R1);
  txt(s, "budget spent: exit", { x: X.l4 + 0.2, y: 1.39, w: 2.2, h: 0.2, fontSize: 9, color: HEX.dgrey, align: "center" });
}
card(s, 0.6, 5.28, 12.1, 1.66, HEX.sand);
txt(s, "Where do the first labels go? Example: the shark task", { x: 0.85, y: 5.31, w: 11.6, h: 0.3, fontSize: 14, bold: true, color: HEX.teal });
card(s, 0.85, 5.63, 5.75, 0.88, HEX.white);
txt(s, [
  { text: "QSB: the query (the filter's condition)", options: { bold: true, breakLine: true } },
    { text: "\"The ad sells a product made from a real shark, ray or chimaera … Exclude fossils, single teeth, replicas.\"", options: { italic: true } },
], { x: 1.0, y: 5.66, w: 5.5, h: 0.83, fontSize: 12 });
card(s, 6.75, 5.63, 5.7, 0.88, HEX.white);
txt(s, [
  { text: "QSB-Synth: 20 examples written by the LLM", options: { bold: true, breakLine: true } },
  { text: "\"Ray Skin Wallets - Durable and Stylish\"", options: { italic: true, breakLine: true } },
  { text: "\"Shark Jaw Decor for Your Living Room\"", options: { italic: true, breakLine: true } },
  { text: "\"Genuine Shark Teeth Set, Perfect for Collectors\" …", options: { italic: true } },
], { x: 6.9, y: 5.66, w: 5.45, h: 0.83, fontSize: 12 });
txt(s, "Step 2 seeds near the query (QSB) or near the examples (QSB-Synth, used by our final method). The examples look like real ads, so they find positives sooner.", { x: 0.85, y: 6.56, w: 11.6, h: 0.33, fontSize: 12 });
s.addNotes("[0:45] QSB keeps LTS's cluster bandit and fixes what breaks on needles. First, fifty clusters, and seeds: the rows nearest the query, which the LLM labels. Then the loop. Each positive is a win for its cluster, each negative a loss, and the logistic regression is retrained in milliseconds. Thompson sampling: each cluster draws a random score from its record, clusters near the query with a head start, and the highest wins. The LR picks its likeliest positives there, plus four random rows, and the LLM labels them. When the budget is spent, the last LR runs over the table. QSB-Synth seeds from LLM-written examples instead; our final method uses it.");

// ============================================================ 5 results (1:00)
s = content("Talk", "Each QSB-Switch mode beats both papers on its own value");
{
  // Each chart: the two papers, QSB, and the one QSB-Switch mode chosen for that value
  // (positives mode = SEALS unchanged; kinds mode = QSB-Synth with 5% random rows, from the sweep; F1 mode = QSB-Synth, LR).
  const BASE = ["chung", "lts_bert", "qsb"];
  const LB = { chung: "Chung", lts_bert: "LTS", qsb: "QSB" };
  const CB = { chung: HEX.grey, lts_bert: HEX.dgrey, qsb: HEX.amber };
  [["ppc_true", "True positives per LLM call", "0.000", "QSB-Switch \npositives mode", G.seals],
   ["kinds_coverage", "Kinds covered", "0.00", "QSB-Switch \nkinds mode", KM.gold],
   ["proxy_f1", "Gold F1 of the proxy", "0.000", "QSB-Switch \nF1 mode", G.qsb_synth]].forEach(([k, t, fmt, ml, mv], i) => {
    const vals = [...BASE.map(m => G[m][k]), mv[k]];
    s.addChart(pres.charts.BAR, [{ name: t, labels: [...BASE.map(m => LB[m]), ml], values: vals.map(v => +v.toFixed(3)) }], {
      ...chartBase(), x: 0.5 + i * 4.15, y: 1.4, w: 4.0, h: 4.1, barDir: "col", title: t, chartColors: [...BASE.map(m => CB[m]), HEX.teal], barGapWidthPct: 55,
      dataLabelPosition: "outEnd", dataLabelFormatCode: fmt, dataLabelFontSize: 11, catAxisLabelFontSize: 10,
      valAxisMaxVal: Math.max(...vals) * 1.18, valAxisMinVal: 0,
    });
  });
}
txt(s, [
  { text: `In the handout's 0.1–5% range the F1 mode beats both papers on all three values in 14 of 14 settings with gold labels and 13 of 14 with Qwen's labels. `, options: { bold: true } },
  { text: `QSB alone: ${ppcX.toFixed(1)}× more true positives per call than Chung and ${ppcL.toFixed(1)}× more than LTS, ${spd.toFixed(1)}× faster than LTS; it loses only where positives are common (Shark 5.5%, Toxic 7.9%). Gold labels, 90 runs each; the positives mode runs SEALS unchanged.` },
], { x: 0.6, y: 5.65, w: 12.1, h: 1.1, fontSize: 13 });
s.addNotes(`[0:50] Here are the three values with gold labels, ninety paired runs each. QSB, in amber, finds nine times more true positives per call than Chung and almost four times more than LTS, and runs three times faster than LTS. The last bar in each chart is QSB-Switch in the mode built for that value, and each beats both papers clearly. Inside the handout's range, the F1 mode beats both papers on all three values in every setting with gold labels, and in all but one with Qwen's labels. The next slide shows why one mode cannot win all three.`);

// ============================================================ 6 trade-off (1:00)
s = content("Talk", "No method tops all three values: the trade-off is built in");
card(s, 0.6, 1.5, 6.6, 5.2);
txt(s, "Why the three values pull apart", { x: 0.85, y: 1.65, w: 6.1, h: 0.4, fontSize: 18, bold: true, color: HEX.teal });
txt(s, [
  { text: "More positives vs more kinds. ", options: { bold: true, color: HEX.teal } },
  { text: "The most positives per call come from staying where positives are easiest to find. Every rare kind you cover costs labels spent where positives are scarce. Larger budgets make this cost smaller.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 8 } },
  { text: "More positives vs better F1. ", options: { bold: true, color: HEX.teal } },
  { text: "Chasing positives packs the sample into a small corner of the table. A model trained on that corner has not seen the rest: SEALS finds the most positives, but 23% of the test data looks like nothing it labelled.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 8 } },
  { text: "What F1 needs. ", options: { bold: true, color: HEX.teal } },
  { text: "Both enough positives and a sample that looks like the whole table. Random sampling has the second, SEALS the first; the best F1 sits in between." },
], { x: 0.85, y: 2.2, w: 6.1, h: 4.4, fontSize: 16 });
txt(s, [{ text: "We changed only how many rows in each batch are picked at random. ", options: { bold: true, color: HEX.teal } }, { text: "Each value is best at a different share:" }], { x: 7.5, y: 1.5, w: 5.2, h: 0.8, fontSize: 15 });
[["ppc_true", "Positives per call peak at", 0, f3], ["kinds_coverage", "Kinds peak at", 0.05, f2], ["proxy_f1", "F1 peaks at", 0.3, f3]].forEach(([k, lab, v, fm], i) => {
  const y = 2.45 + i * 1.42;
  card(s, 7.5, y, 5.2, 1.25, i === 2 ? HEX.sand : HEX.mist);
  txt(s, `${Math.round(v * 100)}%`, { x: 7.7, y: y + 0.15, w: 1.6, h: 1.0, fontSize: 40, bold: true, color: HEX.teal, fontFace: THEME.headFontFace, valign: "middle" });
  txt(s, [{ text: `${lab} ${Math.round(v * 100)}% random`, options: { bold: true, breakLine: true } }, { text: `${fm(pt("random", "gold", v)[k])} (default 15%: ${fm(pt("random", "gold", 0.15)[k])})` }], { x: 9.4, y: y + 0.2, w: 3.2, h: 0.95, fontSize: 14, valign: "middle" });
});
s.addNotes("[1:00] This is not an accident of our methods. First, you find the most positives by staying where they are easiest to find, so every rare kind you cover costs some positives per call. Second, chasing positives packs the sample into a small corner of the table, and a model trained there has not seen the rest: SEALS leaves almost a quarter of the test data unlike anything it labelled. F1 needs both enough positives and a representative sample. Inside one method, changing only the share of random rows, positives per call peak at zero percent, kinds at five, and F1 at thirty percent random rows. The paper gives formal bounds.");

// ============================================================ 7 QSB-Switch (1:00)
s = content("Talk", "QSB-Switch: the requirement picks the mode; only LLM labels");
const R7 = [
  ["F1 (default)", "QSB-Synth: QSB seeded by the LLM's 20 example positives, 15% random rows, LR proxy", f3(G.qsb_synth.ppc_true), f2(G.qsb_synth.kinds_coverage), f3(G.qsb_synth.proxy_f1), f3(Q.qsb_synth.proxy_f1), LATE.lr_only_reuse_s.toFixed(1)],
  ["Positives", "SEALS: neighbours of labelled rows, most likely positives first", f3(G.seals.ppc_true), f2(G.seals.kinds_coverage), f3(G.seals.proxy_f1), f3(Q.seals.proxy_f1), G.seals.t_per_query_reused_emb_s.toFixed(1)],
  ["Kinds", "QSB-Synth with 5% random rows (from the sweep)", f3(KM.gold.ppc_true), f2(KM.gold.kinds_coverage), f3(KM.gold.proxy_f1), f3(KM.llm.proxy_f1), LATE.kinds_reuse_s.toFixed(1)],
  ["LTS (reference)", "bandit + BERT every round", f3(G.lts_bert.ppc_true), f2(G.lts_bert.kinds_coverage), f3(G.lts_bert.proxy_f1), f3(Q.lts_bert.proxy_f1), G.lts_bert.t_per_query_reused_emb_s.toFixed(0)],
];
const best = [[2, 1], [3, 2], [4, 0], [5, 2]]; // [column, row] of the best value: positives (SEALS), kinds (kinds mode), F1 gold (F1 mode), F1 Qwen (kinds mode)
const body7 = zebra(R7).map((r, ri) => r.map((c, ci) => ({ ...c, options: { ...c.options, bold: ci === 0 || best.some(([bc, br]) => bc === ci && br === ri), color: ri === 3 ? HEX.dgrey : HEX.ink } })));
s.addTable([hrow(["Mode", "Engine", "Positives / call", "Kinds", "F1, gold labels", "F1, Qwen labels", "s / query*"]), ...body7], { ...tbl, x: 0.6, y: 1.5, w: 12.1, colW: [1.55, 4.65, 1.25, 0.9, 1.25, 1.25, 1.25], fontSize: 13, rowH: 0.6 });
txt(s, [
  { text: "Every label comes from the LLM; human labels only measure quality. ", options: { bold: true } },
  { text: `With Qwen's labels the F1 mode ties SEALS for the best F1 of all methods (${f3(Q.qsb_synth.proxy_f1)} vs ${f3(Q.seals.proxy_f1)}), and every mode runs in seconds. The F1 and kinds modes differ only in the random share. *Per query once the table's embeddings exist.` },
], { x: 0.6, y: 4.75, w: 12.1, h: 1.3, fontSize: 14 });
s.addNotes("[0:50] So our final method, QSB-Switch, has three modes, and the user's requirement picks one. All three use only the LLM's labels, as Direction B asks; human labels only measure the result. The default is F1: QSB seeded by the LLM's example positives, with an LR proxy, about thirteen seconds per query. With Qwen's labels it ties SEALS for the best F1 of all methods. The positives mode is SEALS, unchanged, because nothing we built beat it on that value. The kinds mode uses five percent random rows, which the sweep found.");

// ============================================================ 8 real LLM (0:40)
s = content("Talk", "Reflection: challenges and limitations");
card(s, 0.6, 1.5, 5.9, 4.6);
card(s, 6.8, 1.5, 5.9, 4.6);
txt(s, "Challenges", { x: 0.9, y: 1.7, w: 5.3, h: 0.5, fontSize: 22, bold: true, color: HEX.teal });
txt(s, [
  { text: "Too few positives to learn from. ", options: { bold: true } },
  { text: "At 0.5% positives, 500 random labels hold only 1–5. We had to find positives first: seeds from the query and from LLM-written examples.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 8 } },
  { text: "A real LLM labeler is noisy. ", options: { bold: true } },
  { text: "Gemini was closed to new keys, so Qwen2.5-14B labelled every row on NYU's A100s. Most of its \"yes\" answers on toxic comments are wrong, yet QSB still beats both papers in 12 of 18 settings.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 8 } },
  { text: "One method cannot win all three values, ", options: { bold: true } },
  { text: "so QSB-Switch has three modes." },
], { x: 0.9, y: 2.35, w: 5.3, h: 3.6, fontSize: 17 });
txt(s, "Limitations", { x: 7.1, y: 1.7, w: 5.3, h: 0.5, fontSize: 22, bold: true, color: HEX.rust });
txt(s, [
  { text: "One labeler, one small embedding. ", options: { bold: true } },
  { text: "With MiniLM, even every row's label gives an LR proxy only 0.07 F1 on Toxic at 1%.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 8 } },
  { text: "Rarest rate 0.30%, ", options: { bold: true } },
  { text: "not the handout's 0.1%: our 0.1% test on Toxic gave F1 0 for every method." },
], { x: 7.1, y: 2.35, w: 5.3, h: 3.6, fontSize: 18 });
s.addNotes("[0:45] Reflection. Our first challenge: with so few positives, a random sample has almost nothing to learn from, so we had to find positives first, from the query and from examples the LLM wrote. Second, the labeler: Gemini was closed to new keys, so Qwen labelled every row on NYU's A100s. Most of its yes answers on toxic comments are wrong, yet QSB still beats both papers in 12 of 18 settings. Third, no single method wins all three values, so QSB-Switch has three modes. Limitations: one labeler and a small embedding; and our rarest rate is 0.3 percent, and our test at 0.1 percent gave F1 zero for every method.");

// ============================================================ 9 conclusion (0:20)
s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Talk" });
s.addText("Yes, for needles, at query speed", { placeholder: "title" });
s.addText([
  { text: `QSB beats Chung and LTS on all three values whenever positives are rare, ${spd.toFixed(1)}× faster than LTS`, options: { bullet: true, breakLine: true } },
  { text: "No method tops all three: we bound the trade-off and measure it", options: { bullet: true, breakLine: true } },
  { text: "QSB-Switch: three modes, LLM labels only; in the handout's range its F1 mode beats both papers on all three values in 14 of 14 settings (13 of 14 with Qwen)", options: { bullet: true, breakLine: true } },
  { text: "Code, results and paper: github.com/shuhancai183/Data-Engineering-Final-Project", options: { bullet: true } },
], { placeholder: "body" });
s.addNotes("[0:20] To conclude: for needle queries, QSB beats both papers on all three values at query speed. No method can top all three, and we bound and measure why. QSB-Switch lets the requirement choose, using only the LLM's labels. Everything is on GitHub. Thank you.");

// ============================================================ backup
pres.addSection({ title: "Backup" });
s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Backup" });
s.addText("Backup slides", { placeholder: "title" });
s.addText("For questions: trade-off formulas · speed and tokens · why no BERT · BERT with Qwen labels · design-value sweep · where QSB wins · positive rates vs the handout", { placeholder: "body" });

// B0 trade-off formulas
s = content("Backup", "The trade-off in formulas (proof sketches in the paper)");
card(s, 0.6, 1.5, 12.1, 5.2);
txt(s, [
  { text: "Positives per call vs kinds. ", options: { bold: true, color: HEX.teal } },
  { text: "Kind j yields a positive with probability q", options: {} }, ...sub("", "j"), { text: " per label spent where it lives (q" }, ...sub("", "1"),
  { text: " the easiest). Finding it with probability 1 − δ costs about ln(1/δ)/q" }, ...sub("", "j"), { text: " labels, each yielding q" }, ...sub("", "j"), { text: " instead of q" }, ...sub("", "1"), { text: ":", options: { breakLine: true } },
  ...sub("        ppc ≤ q", "1"), { text: " − ln(1/δ)/B · Σ" }, ...sub("", "covered j ≠ 1"), { text: " (q" }, ...sub("", "1"), { text: "/q" }, ...sub("", "j"), { text: " − 1)", options: { breakLine: true } },
  { text: "Example: q", options: {} }, ...sub("", "1"), { text: " = 0.5, q" }, ...sub("", "j"), { text: " = 0.05, δ = 0.1: covering that kind costs up to 0.041 positives per call at B = 500, and 0.004 at B = 5,000.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 8 } },
  { text: "Positives per call vs F1. ", options: { bold: true, color: HEX.teal } },
  { text: "Positives sit in a region holding a share ρ of the table; reaching ppc puts a share a of the labels there. The divergence that governs learning under distribution shift (Cortes, Mansour and Mohri, 2010):", options: { breakLine: true } },
  ...sub("        d", "2"), { text: "(table ‖ sample) ≥ (1 − ρ)²/(1 − a) + ρ²/a,     error bound ∝ √(d" }, ...sub("", "2"), { text: "/B)", options: { breakLine: true } },
  { text: "Random sampling (a = ρ) gives 1. With ρ = 0.05: a = 0.9 gives d" }, ...sub("", "2"), { text: " ≥ 9 (bound about 3× random's); a = 0.99 gives about 90 (about 9.5×).", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 8 } },
  { text: "Measured on 885 gold-label runs. ", options: { bold: true, color: HEX.teal } },
  { text: "F1 ≈ 0.081 · ln(positives found) + 0.111 · n" }, ...sub("", "eff"), { text: "/B   (R² = 0.45), where n" }, ...sub("", "eff"),
  { text: "/B is how representative the sample is (1 = like a random sample). The fit predicts QSB's F1 lead over SEALS at +0.030; observed +0.036.", options: { breakLine: true } },
  { text: " ", options: { breakLine: true, fontSize: 8 } },
  { text: "These bound what can be guaranteed; they do not prove that every algorithm must lose F1.", options: { italic: true, color: HEX.dgrey } },
], { x: 0.9, y: 1.7, w: 11.5, h: 4.9, fontSize: 15 });

// B1 speed and tokens
s = content("Backup", "Speed and LLM tokens (gold labels, 90 runs each)");
const TK = { chung: [13367, 13367], lts_bert: [4959, 5157], anchoral_lr_oracle: [2641, 6273], qsb: [1525, 1869], seals: [1255, 1447] };
const RB1 = [["Chung (random + LR)", "chung"], ["LTS (bandit + BERT)", "lts_bert"], ["AnchorAL, oracle start", "anchoral_lr_oracle"], ["QSB (LR)", "qsb"]]
  .map(([n, m]) => [n, G[m].t_total_s.toFixed(0), G[m].t_per_query_reused_emb_s.toFixed(1), TK[m][0].toLocaleString("en-US"), TK[m][1].toLocaleString("en-US")]);
RB1.push(["QSB-Switch, F1 mode", "60", LATE.lr_only_reuse_s.toFixed(1), "1,420", "1,681"]);
RB1.push(["Positives mode (SEALS)", G.seals.t_total_s.toFixed(0), G.seals.t_per_query_reused_emb_s.toFixed(1), "1,255", "1,447"]);
RB1.push(["Kinds mode", "50", LATE.kinds_reuse_s.toFixed(1), "1,314", "1,544"]);
s.addTable([hrow(["Method", "Total s (incl. embedding)", "s / query, embeddings reused", "Tokens / true positive, gold", "Tokens / true positive, Qwen"]), ...zebra(RB1)], { ...tbl, x: 0.6, y: 1.5, w: 12.1, colW: [3.3, 2.2, 2.2, 2.2, 2.2], fontSize: 14, rowH: 0.5 });
txt(s, [
  { text: "Every method buys the same number of labels: 266–289 Qwen tokens per call, ~133k tokens per run at 500 labels, 532k at 2,000. ", options: {} },
  { text: "Labelling every row instead: 0.0127 s per row on an A100, about 34 minutes for Jigsaw (159,571 rows).", options: {} },
], { x: 0.6, y: 5.75, w: 12.1, h: 1.0, fontSize: 14, color: HEX.dgrey });

// B2 BERT vs LR only
s = content("Backup", "Why the F1 mode has no BERT: it needs 600 expert rows");
s.addTable([hrow(["Budget", "Gold: BERT variant / F1 mode (W–L)", "Qwen: BERT variant / F1 mode (W–L)", "Extra s per query for BERT"]), ...zebra([
  ["500", "0.419 / 0.380 (10–1)", "0.361 / 0.369 (5–13)", "11"],
  ["1,000", "0.466 / 0.428 (10–0)", "0.397 / 0.408 (4–14)", "10"],
  ["2,000", "0.509 / 0.453 (29–15)", "0.388 / 0.422 (10–25)", "68"],
  ["5,000", "0.528 / 0.466 (37–8)", "0.413 / 0.418 (19–23)", "110"],
])], { ...tbl, x: 0.6, y: 1.5, w: 12.1, colW: [1.6, 3.8, 3.8, 2.9], fontSize: 15, rowH: 0.6 });
txt(s, [
  { text: "The BERT variant uses human labels inside the method (a 100-row labeler check, 500 expert rows to stop training), which an LLM-only budget does not have. ", options: { bold: true } },
  { text: `Same sampler, so positives per call and kinds are unchanged. Gold labels: BERT wins ${LATE.bert_wl} paired runs (p = 0.003). Qwen labels: it loses ${LATE.qwen_bert_wl} (p = 0.002), because it learns Qwen's false alarms. Per query: 52.5 s with BERT vs 13.3 s with LR.` },
], { x: 0.6, y: 4.75, w: 12.1, h: 1.8, fontSize: 15 });

// B3 Qwen breakdown
s = content("Backup", "With Qwen labels: BERT hurts, fewer random rows help");
s.addTable([hrow(["Qwen labels, 90 runs", "F1", "Change"]), ...zebra([
  ["BERT variant: 15% random rows, BERT or LR by a rule", "0.374", ""],
  ["F1 mode: same sampler and seeds, always LR", "0.396", "+0.022: choosing BERT hurt"],
  ["Kinds mode: 5% random rows, LR", "0.409", "+0.013: fewer random rows helped"],
])], { ...tbl, x: 0.6, y: 1.5, w: 12.1, colW: [6.1, 1.4, 4.6], fontSize: 15, rowH: 0.6 });
txt(s, [
  { text: "BERT copied false alarms: ", options: { bold: true } }, { text: "chosen in 51 of 90 runs; Shark (Qwen precise) 0.753 vs 0.734 with LR, Jigsaw severe 0.210 vs 0.294. Both checks were fooled: the labeler check used a ~20%-positive set, and the prevalence test counts Qwen's answers (it says yes to 11–21% of toxicity rows).", options: { breakLine: true } },
  { text: "Fewer random rows: ", options: { bold: true } }, { text: "a small gain, not significant on held-out seeds (41–28, p = 0.15); with gold labels no effect." },
], { x: 0.6, y: 4.2, w: 12.1, h: 2.5, fontSize: 15, paraSpaceAfter: 8 });

// B4 sweep curves
s = content("Backup", "QSB's design values: the defaults hold; random share trades");
{
  const pr = c => SWP.points[`random|${c}`].slice().sort((a, b) => a.value - b.value);
  const xl = pr("gold").map(p => `${Math.round(p.value * 100)}%`);
  [["ppc_true", "True positives per call"], ["kinds_coverage", "Kinds covered"], ["proxy_f1", "Gold F1 of the proxy"]].forEach(([k, t], i) => {
    s.addChart(pres.charts.LINE, [["gold", "Gold labels"], ["llm", "Qwen labels"]].map(([c, n]) => ({ name: n, labels: xl, values: pr(c).map(p => +p[k].toFixed(3)) })), {
      ...chartBase(), valAxisHidden: false, x: 0.5 + i * 4.15, y: 1.4, w: 4.0, h: 3.6, title: t, showValue: false, chartColors: [HEX.teal, HEX.rust], valGridLine: { color: "E3E8EA", size: 0.5 },
      lineSize: 2, lineDataSymbol: "circle", lineDataSymbolSize: 6, valAxisLabelFormatCode: "0.00", valAxisMinVal: { ppc_true: 0, kinds_coverage: 0.4, proxy_f1: 0.25 }[k],
      catAxisTitle: "random rows per batch (default 15%)", showCatAxisTitle: true, catAxisTitleFontSize: 10, catAxisTitleColor: HEX.dgrey, catAxisTitleFontFace: "+mn-lt",
    });
  });
  txt(s, [{ text: "■ Gold labels   ", options: { color: HEX.teal, bold: true } }, { text: "■ Qwen labels", options: { color: HEX.rust, bold: true } }], { x: 0.6, y: 5.05, w: 12.1, h: 0.3, fontSize: 12, align: "center" });
  txt(s, "47 values, 8,460 runs, 4.6 CPU-hours; one value changed at a time (clusters 5–300, seed share 0–50%, random share 0–100%, seed cap). Held out (pick on seed 0, test seeds 1–4): no value beats the defaults on F1; 5% random adds 0.034 kinds (57–22, p = 1e-4), now the kinds mode. 5 clusters lose kinds; 300 lose positives per call.", { x: 0.6, y: 5.45, w: 12.1, h: 1.2, fontSize: 14, color: HEX.dgrey });
}

// B4b where QSB wins and loses
s = content("Backup", "Where QSB beats both papers on all three values");
{
  const ord = [["jigsaw_threat|natural", "Jigsaw threat", "0.30%"], ["toxic_conv|0.005", "Toxic Conversations", "0.5%"], ["jigsaw_severe|0.005", "Jigsaw severe", "0.5%"],
    ["lts_shark|0.005", "Shark", "0.5%"], ["toxic_conv|0.01", "Toxic Conversations", "1%"], ["lts_shark|0.01", "Shark", "1%"],
    ["jigsaw_severe|natural", "Jigsaw severe", "1.9%"], ["lts_shark|natural", "Shark", "5.5%"], ["toxic_conv|natural", "Toxic Conversations", "7.9%"]];
  const res = (W, key) => [500, 2000].map(b => W.qsb.lost.includes(`${key}|${b}`) ? `loses at ${b.toLocaleString("en-US")}` : null).filter(Boolean);
  const cell = (W, key) => { const l = res(W, key); return l.length === 0 ? "wins at 500 and 2,000" : l.length === 2 ? "loses at both" : `wins at ${l[0].includes("2,000") ? "500" : "2,000"}, ${l[0]}`; };
  const rows = ord.map(([key, n, r]) => [n, r, cell(WG, key), cell(WQ, key)]);
  const body = zebra(rows).map(r => r.map((c, ci) => ({ ...c, options: { ...c.options, color: ci >= 2 && c.text.includes("lose") ? HEX.rust : HEX.ink, bold: ci >= 2 && c.text.includes("lose") } })));
  s.addTable([hrow(["Dataset", "Positive rate", "Gold labels", "Qwen labels"]), ...body], { ...tbl, x: 0.6, y: 1.45, w: 12.1, colW: [3.4, 1.8, 3.45, 3.45], fontSize: 14, rowH: 0.44 });
}
txt(s, [
  { text: "A setting = one dataset at one positive rate and one label budget, averaged over 5 seeds: 9 × 2 = 18. ", options: { bold: true } },
  { text: `Gold labels: QSB wins ${WG.qsb.all3} of ${WG.qsb.n}, every one at 1.9% or below. Qwen labels: ${WQ.qsb.all3} of ${WQ.qsb.n}; Qwen's false alarms cost two more at 2,000 labels.` },
], { x: 0.6, y: 6.0, w: 12.1, h: 0.8, fontSize: 14 });

// B5 positive rates vs handout
s = content("Backup", "Datasets and positive rates against the handout");
s.addTable([hrow(["Dataset", "Rows", "Settings (pool positives)", "In the handout's 0.1–5%?"]), ...zebra([
  ["Toxic Conversations (MTEB)", "99,583", "7.9% (5,433) · 1% (548) · 0.5% (243)", "1%, 0.5% yes; 7.9% is the Chung control"],
  ["Jigsaw threat", "159,571", "0.30% (252)", "yes"],
  ["Jigsaw severe", "159,571", "1.9% (1,991) · 0.5% (451)", "yes"],
  ["LTS Shark (eBay)", "14,990", "5.5% (700) · 1% (104) · 0.5% (52)", "1%, 0.5% yes; 5.5% natural (\"about 5%\")"],
])], { ...tbl, x: 0.6, y: 1.5, w: 12.1, colW: [3.0, 1.3, 4.0, 3.8], fontSize: 14, rowH: 0.62 });
txt(s, [
  { text: "Handout: at least three datasets (Chung reproduction, naturally rare, nuanced predicate), all with human gold labels: met. ", options: { bold: true, breakLine: true } },
  { text: "Rates were lowered by removing positives, as the handout suggests. Gaps: nothing below 0.3%; Shark's test set is the 499 expert ads (102 positive, ~20%), so its F1 is not measured at the needle rate; Shark's pool labels are LTS's shipped labels." },
], { x: 0.6, y: 4.85, w: 12.1, h: 1.8, fontSize: 15 });

(async () => {
  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})();
