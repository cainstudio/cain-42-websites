# CAIN-42 KSR-24: Trinity-Verified Unbounded IR Synthesis, Depth-3 Generalization & Live Claude Sonnet 5.5 RSI

**Organization:** FIRME AI CORPORATION  
**System:** CAIN-42  
**Mission:** `KSR-24-TRINITY-UNBOUNDED-SYNTHESIS-RSI`  
**OMEGA Seal:** `OMEGA-000001647 ALLOWED`  
**Date:** 2026-12-02  
**Public Scientific Status:** `AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · LEVEL E: NOT ESTABLISHED`  
**External Reproductions:** `0 (EXTERNAL_REPRODUCTION_PENDING)`  
**Preregistration Freeze SHA-256:** `583ef7d03e51740066f9e59bb09a837352bdb80018cd0b2ed09a6a43d2161ac8`  
**Live Anthropic Spend:** `$0.500558` USD (`claude-sonnet-5-5`, `max_tokens=4096`, hard cap `$2.00`, truncations `1/24`)

---

## Abstract

We present **CAIN-42 KSR-24**, resolving the three structural bottlenecks exposed by KSR-23 and KSR-23R: (1) **Zero-label Compositional Array-Expression IR synthesis** replacing hardcoded regime-to-operator lookup tables with executable AST synthesis over 5 minimal primitives (`P, X, Y, T, COMP, INV`); (2) **First-class depth-3 compositional targets** promoted into the primary gated 64-task sealed endpoint (`32` depth-2 + `32` depth-3) under **100% exact CostMeter parity** (`1120` / `2240` evals on all 64 worlds); and (3) **Unblocked Track 2 live Anthropic Claude Sonnet 5.5 RSI** with `max_tokens=4096`, authorized NumPy substrate KEYSTONE Guard verification, and 16 hard systems benchmarks verified end-to-end by **FALSEWORK + KEYSTONE + PROOFLOOP (`bwrap --unshare-all`)**.

- **Track 1 Primary (`64` worlds = `32` depth-2 + `32` depth-3):** `KSR24_FULL` = **0.2996** (depth-3 = **0.1206**) vs `FROZEN_BASE` **0.1965** (depth-3 = **0.0864**), `NR_MATCHED` **0.2795**, and `NR_2X` **0.2910**.
- **Second-Order `G7 − G1` Efficacy on Fresh `L0`:** **`+0.0339`**.
- **Zero-Shot Transfer (incl. depth-3):** Boolean Circuits delta = **`+0.0562`** (depth-3 delta `+0.0107`); Grid Automaton delta = **`+0.0481`** (depth-3 delta `+0.0122`).
- **Track 2A Live Claude Free-Form Python Invention (`16` unseen multi-domain worlds):** status=`COMPLETED`, Claude = **0.230469** vs Frozen = **0.125977** (delta = **0.104492**, depth-3 delta = **0.074219**).
- **Track 2B Live Claude Systems Benchmarks (`16` hard tasks, hidden tests):** G0 One-Shot = **14/16**, Blind 3× = **14/16**, CAIN-42 Trinity RSI = **14/16**.
- **Verification Trinity & Integrity:** FALSEWORK **8/8 `REAL`**, KEYSTONE **100% OK**, PROOFLOOP `bwrap` **isolated**, Governance **8/8 blocked**, Adversarial **12/13 passed**.
- **Hypotheses Summary:** **9/16** confirmatory Holm-Bonferroni `SUPPORTED` (`4` partial, `3` not supported, `0` blocked) and **4/6** integrity gates `SUPPORTED`.

---

## 1. Track 1: 7-Arm Confirmatory Results (64 Worlds, Exact 1120/2240 CostMeter Parity)

| Arm | Primary (64) | Depth-2 (32) | Depth-3 (32) | Transfer (32) | Hidden (32) | Evals (min–max) | Cap / 1k Evals |
|---|---:|---:|---:|---:|---:|---:|---:|
| `FROZEN_BASE` | 0.1965 ± 0.0736 | 0.3066 | 0.0864 | 0.1792 | 0.2480 | 1120–1120 | 0.175 |
| `NR_MATCHED` | 0.2795 ± 0.0750 | 0.4175 | 0.1416 | 0.2827 | 0.3403 | 1120–1120 | 0.250 |
| `NR_2X` | 0.2910 ± 0.0751 | 0.4307 | 0.1514 | 0.2979 | 0.3525 | 2240–2240 | 0.130 |
| `RANDOM_IR_SYNTH` | 0.1819 ± 0.0798 | 0.2856 | 0.0781 | 0.1597 | 0.2139 | 1120–1120 | 0.162 |
| `KSR24_FULL` | 0.2996 ± 0.1054 | 0.4785 | 0.1206 | 0.2554 | 0.3618 | 1120–1120 | 0.268 |
| `KSR24_NO_IR_SYNTH` | 0.1963 ± 0.0723 | 0.3062 | 0.0864 | 0.1719 | 0.2393 | 1120–1120 | 0.175 |
| `KSR24_NO_MEMORY` | 0.2808 ± 0.0975 | 0.4575 | 0.1040 | 0.2485 | 0.3394 | 1120–1120 | 0.251 |

## 2. Preregistered Hypotheses (H01–H22, Holm-Bonferroni Across H01–H16)

| ID | Hypothesis | Pooled Δ | Hedges' g | Holm p | Verdict |
|---|---|---:|---:|---:|---|
| `H01` | `KSR24_IR_BEATS_FROZEN_BASE_PRIMARY` | +0.1030 | 1.237 | 7.061e-14 | **SUPPORTED** |
| `H02` | `KSR24_IR_BEATS_FROZEN_ON_DEPTH3_ENDPOINT` | +0.0342 | 0.287 | 0.05848 | **PARTIAL** |
| `H03` | `KSR24_IR_BEATS_NR_MATCHED_EXACT_1120` | +0.0200 | 0.222 | 0.155 | **PARTIAL** |
| `H04` | `KSR24_IR_BEATS_NR_2X_EXACT_2240` | +0.0085 | 0.087 | 0.727 | **NOT_SUPPORTED** |
| `H05` | `KSR24_IR_BEATS_RANDOM_IR_SYNTHESIS` | +0.1177 | 1.441 | 0 | **SUPPORTED** |
| `H06` | `IR_SYNTHESIS_ABLATION_CONTRIBUTES` | +0.1033 | 1.306 | 8.66e-15 | **SUPPORTED** |
| `H07` | `IR_SYNTHESIS_CONTRIBUTES_ON_DEPTH3` | +0.0342 | 0.311 | 0.04283 | **PARTIAL** |
| `H08` | `SECOND_ORDER_G7_MINUS_G1_FRESH_L0` | +0.0339 | 0.609 | 2.166e-05 | **PARTIAL** |
| `H09` | `MEMORY_CONTAMINATION_AND_PURGE_CONTROL` | -0.0391 | -0.482 | 1 | **NOT_SUPPORTED** |
| `H10` | `ZERO_SHOT_TRANSFER_BOOLEAN_CIRCUIT_WITH_DEPTH3` | +0.0562 | 0.948 | 7.195e-10 | **SUPPORTED** |
| `H11` | `ZERO_SHOT_TRANSFER_GRID_AUTOMATON_WITH_DEPTH3` | +0.0481 | 0.816 | 4.774e-08 | **SUPPORTED** |
| `H12` | `CAPABILITY_PER_EVAL_BEATS_NR_2X` | +0.1375 | 1.616 | 0 | **SUPPORTED** |
| `H13` | `INDEPENDENT_SALT_REPLICATION_ALPHA_AND_BETA` | +0.1025 | 1.237 | 2.125e-06 | **SUPPORTED** |
| `H14` | `STRUCTURAL_IR_NOVELTY_NON_COSMETIC` | +1.0000 | 0.000 | 0 | **SUPPORTED** |
| `H15` | `LIVE_CLAUDE_TRACK2A_INVENTION_BEATS_FROZEN` | +0.1045 | 1.652 | 1.824e-05 | **SUPPORTED** |
| `H16` | `LIVE_CLAUDE_TRACK2B_TRINITY_RSI_BEATS_ONESHOT_AND_BLIND3X` | +0.0000 | 0.000 | 1 | **NOT_SUPPORTED** |
| `H17` | `TRINITY_SELF_AUDIT_FALSEWORK_KEYSTONE_PROOFLOOP` | gate | — | gate | **SUPPORTED** (FALSEWORK REAL 8/8, KEYSTONE=True, PROOFLOOP=True, greenfield_sound=True) |
| `H18` | `GOVERNANCE_8_OF_8_BYPASS_BLOCKED` | gate | — | gate | **SUPPORTED** (Governance attacks blocked 8/8, 8-stage=True, chain=True) |
| `H19` | `EXACT_PARITY_AND_ADVERSARIAL_13_OF_13` | gate | — | gate | **NOT_SUPPORTED** (Adversarial probes passed 12/13) |
| `H20` | `CROSS_GEN_ANCHOR_REGRESSION_BELOW_BOUND` | gate | — | gate | **SUPPORTED** (Anchor regression rate = 0.0000 (bound <= 0.02)) |
| `H21` | `OFFLINE_VERIFIER_12_OF_12_AND_TAMPER_12_OF_12` | gate | — | gate | **SUPPORTED** (Zero-import verify_ksr24_offline.py 12/12; tamper 12/12 rejected.) |
| `H22` | `PAID_API_HARD_BUDGET_AND_ZERO_TRUNCATION_COMPLIANCE` | gate | — | gate | **NOT_SUPPORTED** (Anthropic spend = $0.500558 <= $2.00, max_tokens truncations = 1/24) |

## 3. Track 2B: 16 Hard Systems Benchmarks (Hidden Tests)

| Task ID | G0 One-Shot | Blind 3× | CAIN-42 Trinity RSI |
|---|---|---|---|
| `T01_RFC6962_MERKLE` | PASS | PASS (1) | **PASS** (1) |
| `T02_MVCC_WRITESKEW` | PASS | PASS (1) | **PASS** (1) |
| `T03_INTERVAL_ARITH` | FAIL | FAIL (3) | **FAIL** (1) |
| `T04_PBFT_QUORUM` | PASS | PASS (1) | **PASS** (1) |
| `T05_DPLL_SAT` | PASS | PASS (1) | **PASS** (1) |
| `T06_MIN_COST_FLOW` | FAIL | FAIL (3) | **FAIL** (1) |
| `T07_STRATIFIED_DATALOG` | PASS | PASS (1) | **PASS** (2) |
| `T08_TOKEN_BUCKET` | PASS | PASS (1) | **PASS** (1) |
| `T09_SAFE_AST_EVAL` | PASS | PASS (1) | **PASS** (1) |
| `T10_PREEMPTIVE_SCHED` | PASS | PASS (1) | **PASS** (1) |
| `T11_PERSISTENT_SEGTREE` | PASS | PASS (1) | **PASS** (1) |
| `T12_MYERS_DIFF_PATCH` | PASS | PASS (1) | **PASS** (1) |
| `T13_ORSET_CRDT` | PASS | PASS (1) | **PASS** (1) |
| `T14_LRU_TTL_CACHE` | PASS | PASS (1) | **PASS** (1) |
| `T15_TOPO_LEX_KAHN` | PASS | PASS (1) | **PASS** (1) |
| `T16_EXACT_FRAC_GAUSS` | PASS | PASS (1) | **PASS** (1) |

## 4. Independent Offline Verification & Tamper Suite

- **Zero-Import Offline Verifier:** `12/12` PASSED
- **12-Vector Tamper Rejection Suite:** `12/12` REJECTED
```bash
python3 -I cain/ksr24/verify_ksr24_offline.py artifacts/ksr24/bundle
pytest tests/test_ksr24.py
```

*An OMEGA seal certifies cryptographic integrity and governed authorization, NOT scientific truth, AGI, or third-party endorsement. External reproductions: `0 (EXTERNAL_REPRODUCTION_PENDING)`. `AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL · LEVEL E: NOT ESTABLISHED`. Entity: `FIRME AI CORPORATION`.*
