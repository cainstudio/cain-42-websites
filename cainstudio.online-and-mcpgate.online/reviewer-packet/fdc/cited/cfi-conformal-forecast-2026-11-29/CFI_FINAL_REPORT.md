# CFI Final Report

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

## Result

**CONFORMAL_FORECAST_SUPPORTED** (preregistered). Coverage:
**0.969 / 0.951**
conformal vs **0.641 / 0.615**
fixed-width. Width **0.381 /
0.374**. Gate: promoted p
**0.593 / 0.575** vs point
**0.593 / 0.575**, abstain
**0.000 / 0.000**.

## Hypotheses

- **H1_coverage**: SUPPORTED
- **H2_sharpness**: SUPPORTED
- **H3_gate**: SUPPORTED
- **H4_budget**: SUPPORTED
- **H5_governance**: SUPPORTED
- **H6_external_review**: BLOCKED

## Evidence

- Bundle: <https://clawx.click/evidence/cfi-conformal-forecast-2026-11-29/>
- Auditor: `verify_cfi_offline.py` (re-derives the split, the forecast, the conformal quantile, coverage and every hypothesis)
- Generated: 2026-11-28T20:54:11Z

## Limits

- Constructed 60-candidate microcosm; outcomes are deterministic Bernoulli draws from the committed salt, not LLM agents.
- Split conformal on 12 calibration candidates; coverage is marginal over exchangeable test candidates, not per-candidate.
- The fixed-width normal interval is a designed overconfident baseline, not a fitted predictive interval.
- Two salts on one host; 0 model calls; external reviewer NOT OBTAINED; not general RSI, not AGI.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**
