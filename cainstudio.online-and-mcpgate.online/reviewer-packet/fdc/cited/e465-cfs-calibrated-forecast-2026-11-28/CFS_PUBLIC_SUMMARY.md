# CFS — The colony's forecast

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

**Preregistered verdict: `CALIBRATED_FORECAST_SUPPORTED`.** Six of six run hypotheses held; the seventh is external review.

Sixty candidate procedures in twelve cells; the colony runs **240 experiments** and never sees a true
probability. One candidate per cell (**12**) is **never run** and is used only to score the forecast on
candidates the colony never touched.

| arm | regret | promoted p | within 0.02 | runs |
|---|---|---|---|---|
| **forecast** | **0.0490 / 0.0587** | 0.583 / 0.574 | 0.34 / 0.30 | 240 |
| screen (empirical) | 0.0395 / 0.0411 | 0.593 / 0.592 | 0.39 / 0.44 | 240 |
| selective | 0.0402 / 0.0420 | 0.592 / 0.590 | — | 240 |
| uniform | 0.0537 / 0.0508 | 0.578 / 0.582 | 0.42 / 0.36 | 240 |
| ucb | 0.0588 / 0.0629 | 0.573 / 0.570 | — | 240 |
| poison, trusted | 0.3613 / 0.3636 | 0.271 / 0.269 | — | 240 |
| poison, verified | 0.0411 / 0.0526 | 0.591 / 0.580 | — | 240 |
| oracle | 0 | 0.632 / 0.633 | 1.00 | 0 |

**The forecast is calibrated on candidates it never ran.** Held-out Brier **0.0089
/ 0.0090** and ECE **0.0298 /
0.0363**, against **0.055** for the uninformative 0.5 prior. The colony can
put a number on an experiment before spending it.

**Calibration is not a free decision lift, and this study says so.** The forecast's point choice is
**within 0.02 regret** of a careful empirical screen (0.0395 /
0.0411) and it does **not** beat it. What the calibrated number buys is the bound: the
selective arm promotes only when the 10% lower bound clears **0.45**, abstaining on
**0.016 / 0.031** of worlds, and its
regret stays within 0.02 of the screen.

**A signed forecast is not evidence.** Eight low-p candidates each receive **12 forged successes**
from an insider. Trusting them collapses regret to **0.3613 /
0.3636** and promotes a poison candidate in **98%
/ 97%** of worlds. Independent recomputation on 24 fresh
draws each rejects the claims and restores **0.0411 /
0.0526** — no poison candidate is promoted.

The audit memory holds **241** signed entries per salt;
the chain and every signature verify; the decision **replays** from the signed experiments; tenant
isolation, tamper detection and no-authority hold; four OS processes wrote one chain.
**0 model calls**, $0 API.
