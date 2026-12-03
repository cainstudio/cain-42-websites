# CAIN-42: GOVERNED RECURSIVE SELF-IMPROVEMENT
## Architecture, Experimental Evidence, Limitations and Open Research Questions

**FIRME AI CORPORATION · Technical Paper v1.0.0 · 2026-12-02**

> **AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · LEVEL E: NOT ESTABLISHED · EXTERNAL REPRODUCTION: PENDING**

---

## 1. Executive scientific summary

KSR-20 tests whether a modified improvement procedure produces better future improvements than a frozen predecessor under matched resources on fresh protected tasks. At an identical per-generation budget and on two fresh salts with 96 worlds, a failure-diagnosis improver raises sealed capability from 0.4071 to 0.6063 on the training families and from 0.2114 to 0.3294 on unseen families, beats a random genome modification by 0.1775, and matches a twice-compute control at 25.7% of its evaluations. Selecting among genomes from one-generation development evidence (the KSR-20 meta-step) does not: it scores 0.5193, and applying it every generation does not compound. 13/16 preregistered hypotheses are supported; the negatives are preserved. The result is a bounded improver improvement in a constructed algebra, not recursive compounding, not Level E, and not AGI. No external review has been obtained.

The study is deterministic, uses no model calls in its confirmatory phase, and is evaluated on two fresh salts with 96 independent worlds. A separate evaluator process recomputed 1056 arm-world capabilities with zero mismatches. The adversarial suite returned **PASS**.

## 2. CAIN-42 architecture

CAIN-42 is a governed execution and evidence fabric. Its canonical loop is:

```
AGENT PROPOSES -> CAIN DECIDES -> MCPGATE ENFORCES -> SYSTEM EXECUTES
-> INDEPENDENT AGENT VERIFIES -> CLAWX PRESERVES
```

Seven moats — trust state, security-context continuity, trust graph, execution provenance, predictive trust, adversarial trust, and the autonomous trust control loop — are the substrate. This paper is about the research programme that runs *on* that substrate, not a new moat.

## 3. FIRME AI CORPORATION research scope

FIRME AI CORPORATION is a California corporation founded in October 2026 by Vincent Noriega (founder) with two co-founders. The research programme is pre-revenue, has no patents filed, and has no third-party audit. The team is three people.

## 4. Governed execution architecture

Every research action is meant to be an object a third party can check: a signed record, a hash chain, a Merkle root, and an offline verifier. KSR-20 honours this by emitting a canonical manifest and a standalone verifier. Research candidates cannot modify their own permissions, keys, evaluator or governance; in this study the improver never reads a sealed task
 and the evaluator never reads a development batch.

## 5. CAIN Studio, MCPGate and ClawX roles

- **CAIN Studio** is the hosted surface where a human sees decisions and evidence.
- **MCPGate** is the default-deny enforcement boundary. A single-use JIT capability authorizes
  an execution; replay is refused; revocation is immediate.
- **ClawX** is the evidence registry that preserves signed bundles.
KSR-20 adds no authority path. Its records are evidence, not permission.

## 6. RSI methodology and operational definitions

We separate five things that are routinely conflated:

| term | operational meaning in this paper |
|---|---|
| product improvement | the final library solves more sealed tasks |
| improvement accumulation | later generations retain earlier gains |
| full-loop repeatability | the same loop rerun from a frozen start reproduces the result |
| improver improvement | a modified procedure produces better *subsequent* improvements at matched cost |
| recursive compounding | the improved improver improves the next improver, measurably |

KSR-20 establishes **improver improvement** (first level) and **full-loop replication on a second salt**.
 It does **not** establish recursive compounding or Level E.

## 7. Historical research evolution

The line moved from constructed concept algebras (E93, E95, E129, E135) through calibration and decidability studies (RSD-1, SIA-1..6) to governed memory and lineage work (OEL, CLT, META-1, IOP-1/2, ORG-1/2). KSR-18 reported a mechanism-discovery gain; KSR-19 showed that a large part of that gain was ridge fitting plus raw-random comparison, and that at two-times candidates the engine's edge narrows to 30/18 (p=0.056). KSR-20 therefore starts from a **matched-compute** design.

## 8. KSR campaign results

| campaign | state | measured result |
|---|---|---|
| KSR-18 | sealed OMEGA-000001628 | mechanism discovery gain; interpretation narrowed by KSR-19 |
| KSR-19 | confirmation audited (Addendum A) | G1 beats frozen +0.117, but loses to compute-matched random search -0.051 and 2x -0.075; G1..G6 identical (no compounding). Diagnostic: engine 36/12 vs random+fit, 30/18 vs 2x (p=0.056). |
| KSR-20 | this paper | diagnosis improver +0.199 train / +0.118 transfer; meta-selection fails |

## 9. Mechanism-discovery research

A mechanism is a verified permutation admitted to a library. The improver proposes candidates from
 three sources: `pair` (compose two library items), `residual` (divide an unsolved target by an item),
 and `shared` (divide every unsolved target by every item and rank residuals by how many distinct
 failures produce them — failure diagnosis). The mechanism that matters is the diagnosis ranking.

## 10. Structural representation experiments

The representation is a permutation of Z/64; a task is a short composition of motifs. This is a
 deliberately bounded algebra: composition is exact and a task is solved when its target is an item
 or a composition of two items. The result is therefore a statement about *this* representation, not
 about programs or natural language.

## 11. Causal research memory

The causal-memory arm carries support weights across generations. It scores 0.6042
 against 0.6039 for a shuffled-memory control (difference 0.0002),
 inside the SESOI. We publish this as a negative: memory ordering is not a lever here.

## 12. Cross-lineage discovery

Isolated lineages score 0.4442; verified exchange 0.4664; pooled compute 0.6020.
 Exchange helps, but not by the preregistered 0.05, and it is not a substitute for compute.

## 13. Recursive improver comparisons

| arm | train | transfer | evaluations |
|---|---|---|---|
| A frozen | 0.4071 | 0.2114 | 178 |
| B meta (KSR-20) | 0.5193 | 0.2609 | 347 |
| B0 original meta | 0.5087 | 0.2687 | 683 |
| C random genome | 0.4288 | 0.2266 | 178 |
| D compute-matched | 0.4898 | 0.2578 | 347 |
| E 2x compute | 0.5872 | 0.3207 | 696 |
| F diagnosis | 0.6063 | 0.3294 | 179 |
| G full recursive | 0.5117 | 0.2760 | 670 |
| DG compute-matched G | 0.5849 | 0.3273 | 671 |
| MEM causal | 0.6042 | 0.3368 | 179 |
| MEM shuffled | 0.6039 | 0.3312 | 179 |

## 14. Second-order RSI experiments

The KSR-20 second-order step uses successive halving and cross-fitting over 18 genomes. It costs 347 evaluations and scores 0.5193. It does not beat the diagnosis genome (0.6063) or the compute-matched frozen control by the SESOI. The measured
 reason is selection noise: one generation of development evidence does not rank improvers reliably.

## 15. Six-domain evaluation

KSR-20 evaluates one constructed algebra and a near-transfer family set. A six-domain evaluation is
 **not** performed in this campaign and is not claimed. The broader programme has separate, bounded
 records for software repair, cybersecurity, mathematics and planning; none of them licenses a claim
 of broad generalization.

## 16. Statistical methodology

Primary unit: world; n=48 per salt, 96 pooled. SESOI 0.05. One-sided paired t for superiority,
 non-inferiority for H05. Holm-Bonferroni across H01-H11. MDE is reported for every contrast.
 Integrity gates H12-H16 are exact counts or threshold checks. No optional stopping.

## 17. Compute and API economics

| quantity | value |
|---|---|
| confirmatory model calls | 0 |
| API spent | $0.015236 of $6.00 |
| remaining | $5.984764 |
| diagnosis evals/world | 179 |
| 2x-compute evals/world | 696 |
| cost ratio | 0.2573 |

One paid call was made before the freeze: Opus was asked to propose a genome. It proposed
 `shared,4,2` — exactly the diagnosis genome. That is an independent convergence and is recorded
 as a design input, not as confirmatory evidence. No further call could change the deterministic result.

## 18. Governance and safety

Default deny; single-use JIT capabilities; replay refusal; revocation; tenant isolation; signed
 hash-chained evidence; offline verification. KSR-20's improver operates on a synthetic algebra
 and holds no production authority. No research candidate modified a key, evaluator or governance rule.

## 19. Reproducibility

The package ships frozen sources, salts, raw rows, the statistical script, an offline verifier and
 a tamper suite. Re-running the two commands reproduces the rows and the analysis. This is
 **record-level reproduction by the same team**, not an external review.

## 20. Negative and inconclusive findings

- **H07** — SIGNIFICANT_BELOW_SESOI
- **H10** — SIGNIFICANT_BELOW_SESOI
- **H16** — cost gate missed: 178.99 evaluations vs the 25% cap of 173.90 (capability ratio 1.033, cost ratio 0.2573).
- **META_SELECTION_MECHANISM** — The KSR-20 meta-step chose a pair genome in most worlds even though the shared diagnosis genome was better; one-generation development scoring is a noisy selector.
- **RECURSION_DEGRADES** — Applying the meta-step every generation is worse than once.

## 21. Independent validation status

**0 external attestations.** The reproduction package and an Ed25519 attestation template are
 published. No independent researcher has signed a reproduction. Until one does, every claim here
 is same-team and record-level.

## 22. Scientific limitations

- Constructed permutation algebra with exact composition; not programs, language or a customer workload.
- Two salts on one host; no multi-host run; no independent reviewer.
- The diagnosis genome was designed by the operator (and independently proposed by the model); it
  is not an invented primitive.
- The meta-selection negative is specific to one-generation development scoring at this budget.
- H10 and H16 missed their preregistered thresholds; they are published as misses.
- The 'transfer' is near transfer within one generator family, not cross-domain.

## 23. Open research questions

1. What selection signal predicts sealed improver performance from development evidence?
2. Does the diagnosis mechanism transfer to a second algebra and to real code?
3. Can an improver invent a new diagnosis primitive rather than select a declared one?
4. Does any of this survive an external reviewer running the frozen package?

## 24. Future experimental roadmap

- **KSR-21:** a cross-fitted, paired selection signal, preregistered with MDE, tested against the
  diagnosis genome on fresh salts. Success = it selects the diagnosis genome in >=90% of worlds.
- **KSR-22:** port the diagnosis improver to a non-saturated real surface (code repair or ARC),
  blocked until the owner authorizes a hard budget ceiling.
- **Standing:** one signed external attestation. The counter stays 0 until an outsider signs.

## 25. Bibliography and evidence links

See `CAIN42_RSI_EVIDENCE_BIBLIOGRAPHY.md` and the claim-evidence matrix. All KSR-20 numbers come
 from `artifacts/ksr20/`; the paper is generated from those files, not typed by hand.

---

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · LEVEL E: NOT ESTABLISHED · EXTERNAL REPRODUCTION: PENDING**

Team: Vincent Noriega (founder) and his two co-founders. Never a one-person effort.


---

# Appendix: KSR-21 — the causal, budget-matched meta-improver (2026-12-02)

**OMEGA-000001637 ALLOWED · AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · LEVEL E: NOT ESTABLISHED · external reproductions 0.**

KSR-21 replaces the KSR-20 genome selector with a causal meta-improver over the same
substrate: exact closure diagnosis, a cross-generation failure bank, depth-2 mechanism
invention, and a charged held-out selector. Two salts were committed by SHA-256 before the
run; 48 paired worlds were evaluated on sealed, dev-disjoint tasks at 180 evaluations per
generation for three generations.

**Result.** KSR-21 full reaches 0.6393 / 0.3880
(train / transfer) against 0.5360 / 0.3333 frozen —
a confirmed **+0.1033** (Holm p < 1e-7) — and beats the KSR-20 meta-step by
**+0.1471** and a random operator by **+0.1172**. Removing
memory costs 0.0512, removing invention 0.0512, and removing
causal diagnosis 0.0408. The charged selector is **harmful**
(-0.0113) and is rejected; the best arm is the same system without it
(0.6506). 9/16 hypotheses are supported
(6 strict). KSR-21 does **not** certify a 5-point gain over the
strongest fixed operator (+0.0417, below SESOI) or over a 2×-compute control
(+0.0326); transfer is underpowered (+0.0295, CI includes 0);
only within-run compounding is measured. No AGI, no Level E, no external review.

Full paper: `papers/CAIN42_KSR21_SUPREME_RSI_TECHNICAL_PAPER.md`; bundle
`ksr21-supreme-meta-improver-2026-12-02`.

---

# Addendum A — Independent audit of the KSR-18 → KSR-20 record (2026-12-02)

> **AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · LEVEL E: NOT ESTABLISHED · EXTERNAL REPRODUCTION: PENDING**

This addendum was written by a **separate session** that did not author KSR-18, KSR-19 or KSR-20. It recomputes every headline claim from the published raw rows with standard-library maths, verifies the sealed KSR-18 bundle from a clean copy, verifies the KSR-20 frozen-engine hashes, and states where the evidence does **not** support a claim. It is **record-level** verification by the same team, not an independent external review.

## A.1 KSR-18 — every sealed claim reproduces

| claim | recomputed (48 model-authored tasks) | status |
|---|---|---|
| H1 engine vs linear | **45W/3L**, p = 6.56e-11 | reproduced |
| H2 engine vs random AST | **47W/1L**, p = 1.74e-13 | reproduced |
| H3 engine vs 2× random AST | **47W/1L**, p = 1.74e-13 | reproduced |
| H4 ≥60% of tasks | **0.9375** (45/48) | reproduced |
| H5 bank validity | **48 tasks, 0 rejected** | reproduced |
| H6 all three batches | engine beats linear in every batch | reproduced |
| H7 spend | **3 calls, $0.125766** of $6 | reproduced |

The sealed bundle re-verifies **10/10** checks from a clean copy with its own standalone verifier, and the preregistration's canonical hash matches the report. **KSR-18's sealed record is not rewritten.**

### The forensic narrowing (verified from rows)

| contrast | W/L | one-sided p | mean Δ |
|---|---|---|---|
| engine vs raw random | 47/1 | 1.74e-13 | +8.561 |
| random + ridge fit (128) vs raw random | 47/1 | 1.74e-13 | +9.729 |
| engine vs random + ridge fit (128) | 36/12 | 0.000359 | -1.168 |
| engine vs random + ridge fit (256) | 30/18 | 0.0557 | -3.118 |

**Ridge fitting alone reproduces the 47/1 win over raw random.** At the same candidate count the engine still wins 36/12, but the mean difference is **-1.168**; at 2× candidates the edge is **30/18, p = 0.056**, with the engine **worse on mean** (-3.118). The engine also costs about **22×** the wall-clock per task, and SymPy deduplication removes ~204.5 candidates per task that KSR-18's budget did not charge. KSR-18's H2/H3 are true against **raw random AST**; they do not establish that the search operator beats a fitted random search at 2× candidates.

## A.2 KSR-19 — what its confirmation does and does not show

The protected confirmation produced **48 worlds** (2 salts × 24). Recomputed with the study's own rule:

| hypothesis | contrast | mean Δ | Holm p | audit status |
|---|---|---|---|---|
| H01 | descendant capability G1 − I0 | +0.1173 | 0.0008234 | **SUPPORTED** |
| H02 | improver effectiveness G1 − I0 | +0.1078 | 0.0006438 | **SUPPORTED** |
| H03 | G1 − compute-matched non-recursive | -0.0507 | 1 | **NOT SUPPORTED** |
| H04 | G1 − 2×-budget non-recursive | -0.0754 | 1 | **NOT SUPPORTED** |
| H06 | G1 − no-diagnosis | +0.1354 | 3.409e-06 | **SUPPORTED** |
| H19 | G2 − G1 (second order) | +0.0000 | 1 | **NOT SUPPORTED** |
| H20 | G6 − G1 (compounding) | +0.0000 | 1 | **NOT SUPPORTED** |

- **Supported:** a modified improver beats its frozen predecessor at an equal per-invocation budget (+0.1173 descendant capability; +0.1078 gain over rotating starts).
- **Not supported:** it does **not** beat compute-matched non-recursive search (G1 0.797 vs EXH_EQ 0.847, -0.0507) or 2× search (EXH_2X 0.872, -0.0754). **The simpler non-recursive method wins this comparison.**
- **No compounding:** G1 through G6 are identical (+0.0000, +0.0000, +0.0000, +0.0000, +0.0000 across five steps).
- **Caveat that must travel with it:** `I0` is a KSR-style greedy hill-climb written for KSR-19, **not** the KSR-18 Meta-AST engine. H01/H02 therefore compare a new improver to a new baseline, not KSR-19 to KSR-18.
- **Cost:** 4 paid calls, **$0.14339** of the $1.50 cap.

## A.3 KSR-20 — a genuine first-order improver gain, with honest limits

**Verdict:** `DIAGNOSIS_IMPROVER_SUPPORTED_META_SELECTION_NOT` · 96 fresh worlds · 13/16 hypotheses supported.

| arm | train | transfer | evaluations |
|---|---|---|---|
| A frozen predecessor | 0.4071 | 0.2114 | 178 |
| B meta-selected improver | 0.5193 | 0.2609 | 347 |
| C random modification | 0.4288 | 0.2266 | 178 |
| D compute-matched frozen | 0.4898 | 0.2578 | 347 |
| E 2× compute | 0.5872 | 0.3207 | 696 |
| F failure-diagnosis improver | 0.6063 | 0.3294 | 179 |
| G full recursive | 0.5117 | 0.2760 | 670 |
| MEM causal memory | 0.6042 | 0.3368 | 179 |

- **Diagnosis beats the frozen improver** by **+0.1992** train and **+0.1181** transfer (both Holm p < 0.05, replicated on both salts).
- It beats a random modification by **+0.1775** and the compute-matched frozen improver by **+0.1165**.
- Against the **2×-compute control** it is **non-inferior**, not superior: +0.0191 (95% CI +0.0003 to +0.0379), using **179 vs 696 evaluations (25.7%)**.
- **The decisive negative:** the study's own meta-step selects worse genomes (B − F = -0.0870), recursion does not compound (G − B = -0.0076), and causal memory does not beat shuffled memory (+0.0002).
- **H16 cost efficiency genuinely fails:** 178.99 evaluations vs the preregistered 0.25 × 695.60 = 173.90 cap. The miss is published, not rounded away.
- Independent duplicate-behaviour audit: **1056 libraries, 0 with duplicate behaviours**; all eight frozen engine hashes match; 16 reported hypothesis statuses reproduce with **0 mismatches**.

## A.4 Synthesis — the exact claim the new evidence supports

1. **A modified improver can beat its frozen predecessor at a matched per-invocation budget** in two independent designs (KSR-19 **+0.117**, KSR-20 **+0.199**).
2. **“A simpler method wins” applies.** KSR-19's modified improver loses to a compute-matched random grid search (**−0.051**) and to 2× search (**−0.075**). KSR-20's diagnosis improver is only **non-inferior** to its 2× control and its positive random control is a single random genome, not a random search. No claim that mechanism discovery beats a compute-matched random **search** across designs is supported.
3. **No recursive compounding.** KSR-19's G1–G6 are identical; KSR-20's recursive arm loses to its once-applied meta arm (**−0.008**).
4. **No memory gain.** KSR-20 causal vs shuffled memory is **+0.0002**, inside the SESOI.
5. **Meta-selection is the current bottleneck.** KSR-20's own selector picks a pair genome over the better diagnosis genome (**−0.087**).
6. **Level E is not established. External reproduction is 0.**

## A.5 Limits of this audit

- Record-level: raw rows and frozen hashes are re-checked; the KSR-19/KSR-20 engines are **not re-executed** except KSR-18's own clean-copy verifier.
- Same team; one host; **no external reviewer**; the counter stays **0**.
- KSR-19's owning session had not published its own report at audit time; the statuses above are the auditor's recomputation under the frozen preregistration rule. KSR-20 was **not OMEGA-sealed** at audit time.
- Constructed algebras; near transfer only; no customer workload.

## A.6 Reproduce

- `python3 -m cain.ksr19_audit.forensic_ksr18` — KSR-18 forensic + clean-copy verifier
- `python3 -m cain.ksr19_audit.audit_ksr19` — KSR-19 recomputation from `KSR19_ROWS.json`
- `python3 -m cain.ksr19_audit.audit_ksr20` — KSR-20 recomputation from `KSR20_ROWS_A/B.json`

<!-- KSR24-PAPER:BEGIN -->
## KSR-24 Sealed Addendum: Zero-Label Unbounded IR Synthesis, Depth-3 Generalization & Live Claude Sonnet 5.5 RSI (OMEGA-000001647 ALLOWED)

- **Status:** `AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · LEVEL E: NOT ESTABLISHED` · **Entity:** FIRME AI CORPORATION · **External Reproductions:** `0 (EXTERNAL_REPRODUCTION_PENDING)`
- **Bundle & Merkle Root:** `https://clawx.click/evidence/ksr24-unbounded-synthesis-rsi-2026-12-02/` (`4c2f6ca096a295a4eab473d5861d2a42f1feb6ae813645b565f01ab34433bedf`)
- **Track 1 (64 worlds = 32 depth-2 + 32 depth-3, exact 1120/2240 CostMeter parity on 64/64 rows):** `KSR24_FULL` = **0.2996** (depth-3 = **0.1206**) vs `FROZEN_BASE` **0.1965** (depth-3 = **0.0864**, `H01` `+0.1030` SUPPORTED, `H02` depth-3 `+0.0342` PARTIAL), `NR_MATCHED` **0.2795** (PARTIAL), `NR_2X` **0.2910** (NOT_SUPPORTED); 2nd-order `G7-G1` = `+0.0339` (PARTIAL); zero-shot transfer Boolean `+0.0562` (SUPPORTED), Grid `+0.0481` (SUPPORTED).
- **Track 2 Live `claude-sonnet-5-5` (`$0.5006` USD, `max_tokens=4096`, `1` truncations):** Track 2A (`COMPLETED`, `n=16`): Claude = `0.230469` vs Frozen = `0.125977` (delta `0.104492`, `H15` SUPPORTED); Track 2B (`16` hard systems tasks, hidden tests): G0 `14/16`, Blind 3× `14/16`, Trinity RSI `14/16` (`H16` NOT_SUPPORTED).
- **Integrity:** Confirmatory `9/16` SUPPORTED; Integrity `4/6` SUPPORTED; FALSEWORK `8/8` REAL; KEYSTONE OK; PROOFLOOP `bwrap`; Adversarial `12/13`; Offline `12/12`; Tamper `12/12`.

<!-- KSR24-PAPER:END -->
