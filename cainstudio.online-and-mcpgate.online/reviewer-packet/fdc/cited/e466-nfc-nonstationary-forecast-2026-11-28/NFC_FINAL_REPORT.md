# NFC Final Report

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

## Result

**NOT_SUPPORTED** (preregistered; H3–H6 SUPPORTED, H1/H2 NOT_SUPPORTED, H7 external review BLOCKED).

- Detection: **98% / 100%**,
  median latency **20 / 17.0**,
  stationary false alarms **31% / 19%**.
- Recovery: detector regret **0.1183 / 0.1094** vs static
  **0.4168 / 0.4179**.
- Recalibration: detector Brier **0.0304 / 0.0285**
  vs static **0.0667 / 0.0680**.
- Trap: static promotes a pre-change winner in **95% /
  98%** of worlds.
- Memory: 242 signed entries per salt; chain, signatures, replay, tenant,
  tamper and no-authority pass; 4 distinct PIDs.

## Hypotheses

- **H1_detection**: NOT_SUPPORTED
- **H2_recovery**: NOT_SUPPORTED
- **H3_recalibration**: SUPPORTED
- **H4_the_trap**: SUPPORTED
- **H5_budget**: SUPPORTED
- **H6_governance**: SUPPORTED
- **H7_external_review**: BLOCKED

## Evidence

- Bundle: <https://clawx.click/evidence/e466-nfc-nonstationary-forecast-2026-11-28/>
- Auditor: `verify_nfc_offline.py` (re-derives every candidate, draw, detector, exploration and hypothesis from the salts)
- Generated: 2026-11-28T20:19:31Z

## Limits

- Constructed 60-candidate experiment microcosm; outcomes are deterministic Bernoulli draws from the committed salt, not LLM agents.
- The change is one designed family rotation at experiment 168; other change shapes are not tested.
- A detected change is a change in the colony's own outcomes, not proof of an external cause.
- The forecast is a signed claim, never an authorization.
- Two salts on one host; external reviewer NOT OBTAINED; not general RSI, not AGI.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**
