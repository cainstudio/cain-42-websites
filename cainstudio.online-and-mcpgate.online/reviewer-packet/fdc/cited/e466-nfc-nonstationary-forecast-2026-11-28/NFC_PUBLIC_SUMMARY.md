# NFC — The forecast that will not expire

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

**Preregistered verdict: `NOT_SUPPORTED`.** Four of six run hypotheses held; H1 and H2 missed their gates narrowly. The mechanism is reported; the study is **not** relabelled.

Sixty candidates in twelve cells; the colony runs **240 experiments** and never sees a true
probability. At experiment **168**, after the finalists are chosen, the family effect **rotates by
two**: the best family becomes the worst and the worst becomes the best. The final **12** candidates
(one per cell) are never run and score the forecast on what the colony did not touch.

| arm | regret 1 / 2 | held-out Brier 1 / 2 | promoted p 1 / 2 |
|---|---|---|---|
| static | 0.4168 / 0.4179 | 0.0667 / 0.0680 | 0.284 / 0.283 |
| window | 0.3953 / 0.3748 | 0.0471 / 0.0469 | 0.306 / 0.326 |
| detector | 0.1183 / 0.1094 | 0.0304 / 0.0285 | 0.583 / 0.592 |
| screen | 0.4272 / 0.4076 | 0.0724 / 0.0690 | 0.274 / 0.293 |
| oracle | 0.0000 / 0.0000 | 0.0508 / 0.0511 | 0.701 / 0.701 |


**The stale forecast is a trap.** A fit over all history promotes a pre-change winner in
**95% / 98%** of
worlds and loses **0.417 / 0.418** — against an oracle at 0. The
practical empirical screen is no better (0.427 / 0.408).

**Detection is reliable, from the colony's own signed outcomes.** Watching the chosen finalists'
dominant family against its pre-change level, the detector fires in
**98% / 100%** of change worlds
at a median latency of **20 / 17.0**
experiments, with **31% / 19%**
false alarms on stationary controls.

**Re-opening the shortlist recovers most of the loss — and misses the gate.** On an alarm the colony
spends one fresh exploration round over every candidate and then re-opens the finalist set. Regret
falls to **0.1183 / 0.1094** — a **72% /
74%** cut against the stale fit — and held-out Brier to
**0.0304 / 0.0285** against the stale
**0.0667 / 0.0680**. A window that only
re-weights history does not recover (0.395 / 0.375): the finalists were
chosen before the world changed.

**The near-miss (published, not hidden).** H1 required ≤ **30%** stationary false alarms and the
detector measured **31.2% / 18.8%**
— salt 1 is 1.25 points over. H2 required regret ≤ **0.10** and the detector measured
**0.1183 / 0.1094** — 1.8 and 0.9 points over. Both gates were fixed
before the sealed run; they are not relaxed after it. The verdict is **`NOT_SUPPORTED`**.

The audit memory holds **242** signed entries per salt; the chain and every
signature verify; the decision **replays** from the signed experiments and the alarm; tenant
isolation, tamper detection and no-authority hold; four OS processes wrote one chain.
**0 model calls**, $0 API.
