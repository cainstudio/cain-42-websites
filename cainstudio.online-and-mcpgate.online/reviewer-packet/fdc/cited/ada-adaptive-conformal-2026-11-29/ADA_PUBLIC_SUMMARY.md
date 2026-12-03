# ADA — The interval that keeps its promise after the world changes

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

**Preregistered verdict: `ADAPTIVE_CONFORMAL_SUPPORTED`.** All six run hypotheses held; the seventh is external review.

A split-conformal interval is calibrated **before** the world changes. The 12 test candidates are then
scored **after** a family rotation. The static radius has no reason to cover; an online scale on the
radius uses the colony's own signed outcomes (a miss widens it) to restore coverage.

| arm | coverage 1 / 2 | last-six coverage 1 / 2 | mean width 1 / 2 |
|---|---|---|---|
| static | **0.440 / 0.443** | 0.443 / 0.453 | 0.379 / 0.369 |
| fixed ±0.08 | 0.099 / 0.081 | — | 0.160 / 0.160 |
| **adaptive** | **0.812 / 0.805** | **0.927 / 0.932** | 0.601 / 0.624 |
| oracle | 1.000 / 1.000 | 1.000 | — |

**Coverage is not portable across a regime change.** The static 90% interval, calibrated on the old
world, covers only **44.0% / 44.3%** of the
never-run candidates after the change — and a fixed ±0.08 interval covers
**9.9% / 8.1%**. The adaptive scale recovers
**81.2% / 80.5%** overall and
**92.7% / 93.2%** over the last
six candidates, at mean width **0.60 /
0.62**. A miss widens the radius; a hit narrows it.

The audit memory holds **253** signed entries per salt; the chain and every
signature verify; the coverage **replays** from the signed experiments and interval entries; tenant
isolation, tamper detection and no-authority hold; four OS processes wrote one chain. **0 model calls**,
$0 API.
