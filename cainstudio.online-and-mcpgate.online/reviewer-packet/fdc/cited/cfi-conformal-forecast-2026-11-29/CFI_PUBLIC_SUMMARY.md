# CFI — The interval before the experiment

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

**Preregistered verdict: `CONFORMAL_FORECAST_SUPPORTED`.** All five run hypotheses held; the sixth is external review.

Sixty candidates in twelve cells; **36** are promotion candidates, **12** are calibration candidates
(run but never promoted) and **12** are never run and used only to score the interval. The forecast
is fit on the 36 promotion candidates; the 12 calibration residuals give a **split-conformal**
interval whose marginal coverage is distribution-free.

| arm | promoted p 1 / 2 | abstain 1 / 2 | 90% interval coverage 1 / 2 |
|---|---|---|---|
| conformal90 | 0.593 / 0.575 | 0.0% / 0.0% | 96.9% / 95.1% |
| conformal80 | 0.593 / 0.575 | 0.0% / 0.0% | 96.9% / 95.1% |
| normal | 0.593 / 0.575 | 0.0% / 0.0% | 96.9% / 95.1% |
| point | 0.593 / 0.575 | 0.0% / 0.0% | 96.9% / 95.1% |
| oracle | 0.656 / 0.653 | 0.0% / 0.0% | 96.9% / 95.1% |


**A 90% interval that actually covers 90%.** The conformal interval covers
**96.9% / 95.1%**
of the 12 never-run test candidates, against **64.1% /
61.5%** for a fixed ±0.08 interval. Mean
width is **0.38 / 0.37**; the
calibration residual is **q90 = 0.190 /
0.187**.

**The gate costs almost nothing.** Promoting only when the interval's lower bound clears
**0.4** keeps promoted p at
**0.593 / 0.575** against
**0.593 / 0.575** for the ungated
point promotion, and abstains on **0.0% /
0.0%** of worlds. A 90% interval is a signed claim about an
experiment before it runs; it does not authorize the promotion.

The audit memory holds **241** signed entries per salt; the chain and every
signature verify; the promotion **replays** from the signed experiments; tenant isolation, tamper
detection and no-authority hold; four OS processes wrote one chain. **0 model calls**, $0 API.
