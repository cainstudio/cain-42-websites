# RBC Final Report

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

**ROBUST_CONFORMAL_SUPPORTED** (preregistered; H1–H5 SUPPORTED, H6 external BLOCKED).
- Inflated width **1.800 / 1.800**, coverage 1.000.
- Trimmed coverage **0.956 / 0.953**, width
  **0.338 / 0.374**.
- Clean standard **0.956 / 0.953**.

## Hypotheses
- **H1_inflation_breaks**: SUPPORTED
- **H2_trim_restores**: SUPPORTED
- **H3_clean_control**: SUPPORTED
- **H4_budget**: SUPPORTED
- **H5_governance**: SUPPORTED
- **H6_external_review**: BLOCKED

## Evidence
<https://clawx.click/evidence/rbc-robust-conformal-2026-11-29/> · auditor `verify_rbc_offline.py` · 2026-11-28T21:50:25Z

## Limits
- Constructed 60-candidate microcosm; outcomes are deterministic Bernoulli draws from the committed salt, not LLM agents.
- The adversary inflates the six largest calibration residuals to a fixed 0.90; other corruptions are not tested.
- Trimming drops the largest half of the 12 residuals and takes the maximum of the rest; other robust rules are not tested.
- Coverage is scored against the known truth for 12 test candidates.
- Two salts on one host; external reviewer NOT OBTAINED; not general RSI, not AGI.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**
