# Finding Rare Positives at Query-Engine Speed: QSB and QSB-Switch

**Project 6, Direction B (finding positives cheaply) · NYU Data Engineering · Fall 2026**

**Group 7:** Shuhan Cai, Heyao Tang, Raffael Davila (see [Team and contributions](#team-and-contributions))

## Read this first

| | |
| --- | --- |
| **Final paper (ACM format, 10 pages + references)** | [paper/Project6_paper.pdf](paper/Project6_paper.pdf) |
| Earlier short paper and full report (26 pages, all experiments and proofs). They describe QSB-Switch's earlier F1 mode with BERT, now reported as a variant | [short paper](paper/Project6_short_paper.pdf) · [full report](paper/Project6_report_A100.pdf) |
| **Talk slides (7 minutes, 9 slides + 8 backup)** | [PDF](paper/Project6_slides_7min.pdf) · [PowerPoint](paper/Project6_slides_7min.pptx) |
| Extended slides (21) | [PDF](paper/Project6_slides_A100.pdf) · [PowerPoint](paper/Project6_slides_A100.pptx) |
| Code | [code/](code/) (how to run: [code/README.md](code/README.md)) |
| Raw results | [results/](results/) (one CSV row per run) |

## Question

A semantic filter such as `WHERE AI.IF('the ad sells a real shark product', title)` costs one LLM call
per row. Chung et al. (SIGMOD 2026) label a random sample and train a cheap proxy, which fails when
positives are rare. LTS (SIGMOD 2025) finds rare positives with a cluster bandit, but retrains BERT
every round and runs for hours. **With a fixed budget of LLM labels, can a sampler find more, and more
varied, positives per call than both papers, train a better proxy, and still run at query-engine speed?**

## Answer

- We re-implemented **Chung et al., LTS, AnchorAL and SEALS** and compared them with our
  **Query-Seeded Bandit (QSB)** on the same data: 4 datasets (Toxic Conversations, Jigsaw threat,
  Jigsaw severe, LTS Shark), 9 positive rates (0.3–7.9%), budgets of 500–5,000 labels, 5 seeds.
  Every run was done twice, with gold labels and with **Qwen2.5-14B** labelling every row,
  on NYU Burst A100s.
- **With gold labels QSB beats both papers on positives per call, kinds of positives and gold F1 in
  14 of 18 settings**, and in every setting with at most 1% positives. It finds 9.2× more true
  positives per call than Chung and 3.8× more than LTS, and runs 3.3× faster than LTS.
  With Qwen labels it still wins in 12 of 18.
- **No method tops all three values at once.** We give a bound for each pair and a fit on 885 runs:
  finding more positives per call by narrowing the sample costs kinds and F1.
- The final method, **QSB-Switch**, therefore has three modes, **uses only LLM labels** and puts F1
  first. Within the handout's 0.1–5% range its F1 mode beats both papers on all three values in
  **14 of 14 settings with gold labels and 13 of 14 with Qwen labels**. Over all settings its
  Qwen-label F1 (0.396) ties SEALS (0.395) for the best of all methods.
- **Limitation:** with Qwen's noisy labels, SEALS's neighbour search matches the F1 mode, because QSB's
  random rows import the labeler's false alarms. A BERT final proxy would raise gold-label F1 to
  0.464, but it needs 600 expert-labelled rows and copies Qwen's false alarms (0.374), so it is
  reported only as a variant.

### QSB-Switch's three modes

The user's requirement picks the mode. No mode uses human labels: every label comes from the LLM, and
human labels are used only to measure quality.

| Mode | Use it for | Engine |
| --- | --- | --- |
| **F1 (default)** | a proxy to run over the whole table | QSB-Synth: QSB seeded by 20 LLM-written positives, 15% random rows, LR proxy |
| Positives per call | a review queue of found matches | SEALS: each labelled row adds its 100 nearest neighbours as candidates; each batch takes the most likely positives |
| Kinds | exploring a new predicate | QSB seeded by LLM-written positives, LR proxy, 5% random rows (chosen by the design-value sweep) |

### Quality: positives per call, kinds covered, gold F1

Mean of 90 runs per cell (9 settings × budgets 500 and 2,000 × 5 seeds). Positives per call counts
true positives only, so an LLM's false alarms cannot inflate it; F1 is always measured against human
labels. Bold: best in the column among methods that use only LLM labels. † uses human-labelled rows
inside the method.

| Method | Positives per call (gold labels) | Kinds (gold labels) | F1 (gold labels) | Positives per call (Qwen labels) | Kinds (Qwen labels) | F1 (Qwen labels) |
| --- | --- | --- | --- | --- | --- | --- |
| Chung (random + LR) | 0.021 | 0.45 | 0.308 | 0.021 | 0.45 | 0.275 |
| LTS (bandit + BERT) † | 0.051 | 0.49 | 0.252 | 0.050 | 0.57 | 0.260 |
| AnchorAL, oracle start † | 0.104 | 0.73 | 0.441 | 0.051 | 0.56 | 0.351 |
| QSB (LR) | 0.192 | 0.75 | **0.417** | 0.166 | 0.74 | 0.392 |
| **QSB-Switch, F1 mode** (= QSB-Synth) | 0.212 | 0.78 | **0.417** | 0.185 | 0.75 | 0.396 |
| **QSB-Switch, positives mode** (= SEALS) | **0.237** | 0.74 | 0.381 | **0.217** | 0.76 | 0.395 |
| **QSB-Switch, kinds mode** | 0.229 | **0.81** | 0.415 | 0.204 | **0.78** | **0.409** |
| F1 mode + BERT † (variant, not part of QSB-Switch) | 0.212 | 0.78 | 0.464 | 0.185 | 0.75 | 0.374 |

- No mode wins all three values: the positives mode has the most positives per call and the lowest
  F1. This is the trade-off that the paper bounds (§5.8 of the final paper).
- The F1 and kinds modes differ only in their random share (15% against 5%), and their F1 is the
  same within noise (gold 0.417 against 0.415; Qwen 0.396 against 0.409, 28–41 on the held-out seeds,
  p = 0.15). The F1 mode keeps its designed 15%; changing it now would be selection on the test settings.
- Among methods that use only LLM labels, the best gold-label F1 is QSB-Anchor's 0.427, which the F1
  mode ties (inside the handout's range the F1 mode wins 42–27 paired runs, p = 0.3).
- The kinds mode's numbers come from the design-value sweep (8,460 runs), which re-ran the same
  settings and seeds. Its 15% default point reproduced the earlier runs exactly.

### Within the handout's 0.1–5% range

Seven of our nine positive rates are inside the range (Toxic 1% and 0.5%, Jigsaw threat 0.3%,
Jigsaw severe 1.9% and 0.5%, Shark 1% and 0.5%); Toxic 7.9% and Shark 5.5% are above it. Inside the
range, at budgets 500 and 2,000 (70 paired runs per comparison):

| F1 mode against | Labels | True positives per call | Kinds | F1 |
| --- | --- | --- | --- | --- |
| Chung | Qwen | 69–0 (0.115 vs 0.008) | 67–3 (0.71 vs 0.32) | 67–3 (0.362 vs 0.203) |
| LTS | Qwen | 69–0 (0.115 vs 0.024) | 52–6 (0.71 vs 0.47) | 66–4 (0.362 vs 0.194) |
| SEALS | Qwen | 8–59 (0.115 vs 0.141) | 20–29, p = 0.25 (0.71 vs 0.73) | 24–46, p = 0.01 (0.362 vs 0.371) |
| SEALS | gold | 16–50 (0.124 vs 0.135) | 26–23 (0.74 vs 0.69) | 49–19, p = 0.0004 (0.394 vs 0.352) |

The F1 mode beats both papers on all three values in all 14 setting–budget cells with gold labels and
in 13 with Qwen labels (not Jigsaw severe at 1.9% with 2,000 labels). SEALS is at least as strong with
Qwen's noisy labels, and weaker on F1 with correct labels.

### Speed and LLM tokens

Seconds per query on NYU Burst, mean of the same 90 gold-label runs. "Total" includes embedding the
table once with MiniLM (46 s on average). "Embeddings reused" is the cost of each further query on the
same table.

| Method | Total (s) | Per query, embeddings reused (s) | LLM tokens per true positive found (gold labels) | LLM tokens per true positive found (Qwen labels) |
| --- | --- | --- | --- | --- |
| Chung (random + LR) | 47 | 0.2 | 13,367 | 13,367 |
| LTS (bandit + BERT) | 196 | 196 | 4,959 | 5,157 |
| AnchorAL, oracle start | 50 | 3.2 | 2,641 | 6,273 |
| QSB (LR) | 60 | 13.0 | 1,525 | 1,869 |
| **QSB-Switch, F1 mode** | 60 | 13.3 | 1,420 | 1,681 |
| **QSB-Switch, positives mode** (= SEALS) | 50 | 3.1 | **1,255** | **1,447** |
| **QSB-Switch, kinds mode** | 50 | 3.4 | 1,314 | 1,544 |

- **Tokens per run are the same for every method,** since all buy the same number of labels: 266–289
  Qwen tokens per call, about 133k tokens per run at 500 labels and 532k at 2,000.
- **No BERT anywhere in QSB-Switch.** The F1 mode's LR proxy keeps a query at 13.3 s once embeddings
  exist, about 15× faster than LTS. The BERT variant below takes 52.5 s.
- The kinds mode's times are those of the same sampler at its 15% default; the sweep measured the
  same 1.3 s sampling loop at 5% random.
- Labelling every row with Qwen instead would take 0.0127 s per row on one A100, about 34 minutes for
  Jigsaw's 159,571 rows. The positives and kinds modes ran on CPU nodes, the others on A100 nodes, so
  their sampling-loop times (1–3 s against 10–11 s) are not directly comparable.

### Why the F1 mode has no BERT

An earlier F1 mode trained a BERT final proxy when a rule allowed it. That variant needs human labels
inside the method: a 100-row labeler check and LTS's 500-row expert validation set to stop BERT's
training. Direction B fixes a budget of **LLM labels** and uses human labels only to measure quality,
so QSB-Switch's F1 mode uses the LR proxy only. The table compares the two. Both use the same sampler
and seeds, so they buy almost the same rows. Times are from the same A100 runs: the LR-only time
removes BERT's training and scoring from each run and adds LR's (0.3 s).

| Budgets 500 + 2,000, mean of 90 runs | BERT variant (uses 600 expert rows) | **F1 mode** (LR, LLM labels only) |
| --- | --- | --- |
| Human-labelled rows used inside the method | 600 per query | none |
| Positives per call (gold labels / Qwen labels) | 0.212 / 0.185 | 0.212 / 0.185 |
| Kinds (gold labels / Qwen labels) | 0.78 / 0.75 | 0.78 / 0.75 |
| **F1, gold labels** | **0.464** (BERT in 62% of runs) | 0.417 |
| **F1, Qwen labels** | 0.374 (BERT in 57% of runs) | **0.396** |
| Total time per query, incl. embedding the table (s) | 99 | 60 |
| Per query, embeddings reused (s) | 52.5 | 13.3 |
| LLM tokens per true positive (gold labels / Qwen labels) | 1,420 / 1,681 | 1,420 / 1,681 |
| Extra LLM calls per query | 100 (labeler check) | none |

F1 by budget (mean of 45 runs per cell; W–L = paired runs where the BERT rule beats LR only, or loses):

| Budget | Gold: with BERT / LR only (W–L) | Qwen: with BERT / LR only (W–L) | Extra seconds per query for BERT, gold labels |
| --- | --- | --- | --- |
| 500 | 0.419 / 0.380 (10–1) | 0.361 / 0.369 (5–13) | 11 |
| 1,000 | 0.466 / 0.428 (10–0) | 0.397 / 0.408 (4–14) | 10 |
| 2,000 | 0.509 / 0.453 (29–15) | 0.388 / 0.422 (10–25) | 68 |
| 5,000 | 0.528 / 0.466 (37–8) | 0.413 / 0.418 (19–23) | 110 |

**Analysis.**

- **Same rows, same cost of labels.** BERT changes only the final model, so positives per call,
  kinds and tokens per positive are unchanged. The BERT variant also spends 100 LLM calls once per
  query on the labeler check.
- **With correct labels BERT is worth it, and more so with more labels.** It wins 39–16 paired runs
  (p = 0.003) and gains +0.039 F1 at 500 labels, rising to +0.062 at 5,000. In the 56 runs where it
  was chosen, F1 is 0.527 against 0.451. It helps most where positives are common (Toxic at its
  natural 7.9%: 0.246 against 0.140), which is what the rule is built to detect.
- **With Qwen's labels BERT costs F1 at every budget** (15–38 paired runs, p = 0.002), because it
  learns Qwen's false alarms; see the next section.
- **The price is time.** Per query with embeddings reused, BERT makes the mode about 4× slower: 52.5 s
  against 13.3 s, growing with the budget and the table (about 3 minutes extra on Jigsaw at 5,000
  labels). The LR-only version keeps the whole query at the speed the project asks for: LR inside
  the loop, milliseconds per retrain, no BERT anywhere. Both versions are still faster than LTS (196 s).
  On the CPU nodes, where loops of this kind run faster, the LR-only sampler took 3.4 s per query.
- **Decision.** BERT pays off only with accurate labels, about a minute per query, and expert rows to
  stop its training. With a real LLM labeler and an LLM-only budget, the LR version is faster and more
  accurate in our runs, so it is the final F1 mode.

### Why the BERT variant loses with Qwen labels

At query time every label comes from the LLM; the gold-label runs simulate a perfect LLM. BERT is
worth using only when the LLM is accurate, and the BERT variant leaves that decision to a labeler check.

| Qwen labels, mean of 90 runs | F1 | Change |
| --- | --- | --- |
| BERT variant: 15% random rows, BERT or LR by the rule | 0.374 | |
| F1 mode: same sampler and seeds, always LR | 0.396 | +0.022: choosing BERT hurt |
| Kinds mode: 5% random rows, LR | 0.409 | +0.013: fewer random rows helped |

- **BERT copied Qwen's false alarms (most of the gap).** BERT was chosen in 51 of 90 runs; there
  F1 was 0.407 against 0.445 for LR with the same sampler and seeds. It helped only where Qwen is accurate (Shark,
  precision 0.93: 0.753 against 0.734) and hurt where Qwen over-calls (Jigsaw severe: 0.210 against
  0.294; Qwen's precision on the toxicity tasks is 0.16–0.25). Both parts of the rule were fooled.
  The labeler check measured Qwen on a set with about 20% positives, where it looks precise (0.94 on
  Jigsaw threat), and the prevalence test counted Qwen's answers, which say "yes" to 11–21% of
  toxicity rows.
- **Random rows import false positive labels.** In a needle table a random row is almost never
  positive, yet Qwen says "yes" to many. Fewer random rows means fewer false positives in training
  and more true positives found (0.204 against 0.185 per call). On its own this effect is not
  significant on the held-out seeds (41–28, p = 0.15), and with gold labels it disappears (0.415
  against 0.417).
- **Why the check failed.** A labeler's precision depends on the share of positives $\pi$, given its
  recall $r$ and false-alarm rate $f$:

```math
\text{precision}(\pi) = \frac{r\,\pi}{r\,\pi + f\,(1-\pi)}
```

  For Jigsaw threat ($r = 0.85$, $f \approx 1.2\%$) this is 0.94 at 20% positives, as in the check
  rows, but 0.17 at the table's 0.3%. In a needle table even a fairly precise LLM gives many false
  alarms; a stronger LLM should move the results toward the gold-label runs, by an amount that
  depends on its false-alarm rate. We have not tested one.

## Why no method tops all three values

The three values want the labels spent in different places. Model the table as positives grouped
into kinds, where kind $j$ yields a positive with probability $q_j$ per label spent where it lives
($q_1$ is the easiest kind), and $B$ is the budget:

| Value | Best way to spend the labels |
| --- | --- |
| Positives per call | everything in the easiest kind |
| Kinds | at least about $\ln(1/\delta)/q_j$ labels in every kind, most of them in the rarest |
| F1 | a sample that looks like the table, while still holding enough positives |

These coincide only when there is one kind or positives are spread evenly, which is exactly when
they are not needles.

**1. Positives per call against kinds.** Finding kind $j$ with probability $1-\delta$ costs about
$\ln(1/\delta)/q_j$ labels, each yielding $q_j$ positives instead of $q_1$:

```math
\mathrm{ppc} \;\le\; q_1 \;-\; \frac{\ln(1/\delta)}{B}\sum_{j \in \text{covered},\, j \ne 1}\Big(\frac{q_1}{q_j} - 1\Big)
```

Example: $q_1 = 0.5$, a rare kind with $q_j = 0.05$, $\delta = 0.1$. Covering it costs up to 0.041
positives per call at $B = 500$, and 0.004 at $B = 5{,}000$. That is why every method's kinds converge
at large budgets.

**2. Positives per call against F1.** Let the positives sit in a region holding a share $\rho$ of the
table, with positive rates $q_1$ inside and $q_0$ outside. Reaching $\mathrm{ppc}$ puts a share
$a = (\mathrm{ppc} - q_0)/(q_1 - q_0)$ of the labels in that region. By Cauchy–Schwarz, the divergence
that governs learning under distribution shift (Cortes, Mansour and Mohri, NeurIPS 2010) satisfies

```math
d_2(P_{\text{table}} \,\|\, P_{\text{sample}}) \;\ge\; \frac{(1-\rho)^2}{1-a} + \frac{\rho^2}{a},
\qquad \text{error bound} \;\propto\; \sqrt{d_2 / B}
```

Random sampling ($a = \rho$) gives the minimum, 1. With $\rho = 0.05$: $a = 0.9$ gives $d_2 \ge 9$ (an
error bound about 3× that of random sampling), and $a = 0.99$ gives about 90 (about 9.5×). At
$\mathrm{ppc} = 1$ every labelled row is positive and the best proxy says "yes" to everything:
$F_1 = 2\pi/(1+\pi)$, about 0.01 at 0.5% prevalence.

**3. Measured relation** (885 gold-label runs, setting means removed). $n_{\text{eff}}/B$ is how
representative the labelled rows are of the table (Kish effective sample size, importance-weighted
over 50 k-means clusters, divided by the budget; 1 = as good as a random sample):

```math
F_1 \approx \alpha_{\text{setting}} + 0.081\,\ln(\text{positives found}) + 0.111\,\frac{n_{\text{eff}}}{B}
\quad (R^2 = 0.45),
\qquad \frac{n_{\text{eff}}}{B} \approx \beta_{\text{setting}} - 0.73\,\mathrm{ppc} \quad (r = -0.31)
```

| Gold labels, budgets 500 + 2,000 | Positives per call | $n_{\text{eff}}/B$ | Test share never sampled | Kinds | F1 |
| --- | --- | --- | --- | --- | --- |
| SEALS (positives mode) | 0.237 | 0.20 | 23% | 0.74 | 0.381 |
| QSB-Switch, F1 mode | 0.212 | 0.60 | 1% | 0.78 | 0.417 |
| QSB | 0.192 | 0.62 | 1% | 0.75 | 0.417 |
| Chung (random) | 0.021 | 0.80 | 0% | 0.45 | 0.308 |

F1 needs both positives and representativeness. Greedy exploitation buys a few positives at a large
loss of representativeness: SEALS has 0.045 more positives per call than QSB, but $n_{\text{eff}}/B$
falls from 0.62 to 0.20. The fit predicts QSB's F1 lead over SEALS at +0.030; the observed lead is
+0.036.

**4. One knob, three different optima.** In the design-value sweep (gold labels), changing only the
share of random rows puts the best positives per call at 0% random (0.235), the best kinds at 5%
(0.81) and the best F1 at 30% (0.432).

**What this proves and what it does not.** Under the model, 1 and 2 are upper bounds on what can be
*guaranteed*: covering more kinds caps positives per call, and narrowing the sample weakens the F1
guarantee. They do not prove that every algorithm must lose F1, because a narrow sample can be lucky.
The case that no method tops all three rests on these bounds together with the data (3, 4, and no
method winning all three values in any setting). Kinds and F1 mostly move together, since a proxy
cannot recognise kinds it never saw; the main conflict is positives per call against the other two.
Full derivations: §5.8 of the [final paper](paper/Project6_paper.pdf), §10 of the
[report](paper/Project6_report_A100.pdf), §6 of the [short paper](paper/Project6_short_paper.pdf).

## Repository layout

```text
paper/          final paper, earlier short paper and full report, slides (PDF + PPTX); paper/source/ has the sources
code/           everything that produced the numbers (see code/README.md)
  repro/          all methods, the experiment runner, summaries, rule selection, design-value sweep
  hpc/            NYU Burst Slurm jobs (A100 for embeddings, BERT and Qwen; CPU for LR-only methods)
  tri/            shared metrics (kinds coverage)
  Data-Engineering-Final-Project-core/   the QSB library (nhs) at commit 21eaf82, data preparation
results/        per-run CSVs of every experiment (all_hpc.csv = all runs), summaries, sweep curves
earlier_work/   this repository before the final study: the first QSB benchmark (20 Newsgroups,
                Toxic, Jigsaw, Shark; random, Top-K, keyword, SEALS and LTS-LR baselines,
                ablations), kept with its history
```

Datasets are not redistributed (Jigsaw's Kaggle licence); [code/README.md](code/README.md) explains how
to download them. No API keys or personal paths are stored in this repository.

## Team and contributions

| Member | Contributions |
| --- | --- |
| **Heyao Tang** | Collected, prepared and analysed the datasets; built the core QSB sampler; ran the baselines from other papers and measured positives per call, kinds and F1 for core QSB, Chung et al. and LTS; wrote the first version of the report (core QSB and its comparison with Chung et al. and LTS). |
| **Shuhan Cai** | Built all QSB variants on top of the core QSB (QSB+BERT, QSB-Auto, QSB-Synth, QSB-Anchor, QSB-Pool) and QSB-Switch with its three modes; did all of the LLM work (Qwen2.5-14B labelling, LLM-written keywords and examples, Gemini calibration); ran the baselines from other papers and the experiments on NYU's Burst cluster; measured all other results, including speed and token cost; developed the trade-off analysis of the three values; revised the report into its final version; made the slides; prepared this repository and its reproducibility instructions. |
| **Raffael Davila** | Wrote the related work and the background analysis. |
