# ADA Final Report

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

**ADAPTIVE_CONFORMAL_SUPPORTED** (preregistered; H1–H6 SUPPORTED, H7 external review BLOCKED).

- Static coverage: **0.440 / 0.443**.
- Adaptive coverage: **0.812 / 0.805**;
  last six **0.927 / 0.932**;
  width **0.601 / 0.624**.
- Fixed ±0.08: **0.099 / 0.081**.

## Hypotheses

- **H1_static_loses**: SUPPORTED
- **H2_adaptive_recovers**: SUPPORTED
- **H3_adaptive_beats_static**: SUPPORTED
- **H4_width**: SUPPORTED
- **H5_budget**: SUPPORTED
- **H6_governance**: SUPPORTED
- **H7_external_review**: BLOCKED

## Evidence

- Bundle: <https://clawx.click/evidence/ada-conformal-forecast-2026-11-29/>
- Auditor: `verify_ada_offline.py` (re-derives the calibration, every test point, the scale, coverage and every hypothesis)
- Generated: 2026-11-28T21:10:43Z

## Limits

- Constructed 60-candidate microcosm; outcomes are deterministic Bernoulli draws from the committed salt, not LLM agents.
- The regime change is a family rotation at evaluation; the test set is 12 candidates, not a long stream.
- The adaptive scale is one fixed update rule (eta 0.5); other rules and rates are not tested.
- Coverage is scored against the known truth for the 12 test candidates; a deployment would need delayed labels.
- Two salts on one host; external reviewer NOT OBTAINED; not general RSI, not AGI.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**
