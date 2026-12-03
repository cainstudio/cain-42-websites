# CFS Final Report

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

## Result

**CALIBRATED_FORECAST_SUPPORTED** (preregistered; H1–H6 SUPPORTED, H7 external review BLOCKED).

- Held-out calibration: Brier **0.0089 / 0.0090**;
  ECE **0.0298 / 0.0363** on 12 never-run candidates.
- Decision: forecast regret **0.0490 / 0.0587**; screen
  **0.0395 / 0.0411**; uniform **0.0537 / 0.0508**;
  oracle 0.
- Selective: abstains **0.016 / 0.031**,
  regret **0.0402 / 0.0420**.
- Poison: trusted **0.3613 / 0.3636** (poison promoted
  98% / 97%);
  verified **0.0411 / 0.0526** with
  6144/6144 forged claims
  rejected.
- Memory: 241 signed entries per salt; chain, signatures,
  replay, tenant, tamper and no-authority pass; 4 distinct PIDs.

## Hypotheses

- **H1_heldout_calibration**: SUPPORTED
- **H2_no_decision_tax**: SUPPORTED
- **H3_selective_safe**: SUPPORTED
- **H4_poison_boundary**: SUPPORTED
- **H5_budget**: SUPPORTED
- **H6_governance**: SUPPORTED
- **H7_external_review**: BLOCKED

## Evidence

- Bundle: <https://clawx.click/evidence/e465-cfs-calibrated-forecast-2026-11-28/>
- Auditor: `verify_cfs_offline.py` (re-derives every candidate, draw, arm and hypothesis from the revealed salts)
- Generated: 2026-11-28T19:20:32Z

## Limits

- Constructed 60-candidate experiment microcosm; outcomes are deterministic Bernoulli draws from the committed salt, not LLM agents.
- Cell effects are designed to be learnable; the held-out candidate of each cell is never run.
- The forecast is a signed claim about an experiment, never an authorization.
- The insider is a declared weak adversary: 12 forged successes each on the eight weakest candidates.
- At this budget the forecast does NOT beat a careful empirical screen (regret within 0.02, not lower); its value is held-out calibration, the refusal bound and the poison boundary.
- Two salts on one host; external reviewer NOT OBTAINED; not general RSI, not AGI.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**
