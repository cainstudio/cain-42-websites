# CMP-1 — composing two validated mechanisms

**Verdict: `COMPOSITION_ADDITIVE_WITH_INTERFERENCE`.** Two mechanisms that each work alone **interfere** when composed
naively, and a budget split recovers a gain that neither component achieves alone — but the
composition is additive-with-interference, not emergent.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL** · model calls **0** · record-level verifier.

## Question

M1 (inheritance, PRS-1 +25/+24) and M2 (grammar extension, XGR-1 +5/+13) were validated
separately. Does composing them produce capability neither explains, or do they compete for
the same evaluation budget?

## Result (24 sealed tasks per replicate; 12 repeats, 6 palette, 6 new; 3 replicates per salt)

| arm | salt 1 | salt 2 |
|---|---|---|
| MEMO (M1 only) | 40 | 41 |
| GRAMMAR (M2 only) | 25 | 26 |
| COMPOSED (M1 first, unbounded probe) | 42 | 40 |
| **COMPOSED_SPLIT (probe capped at half)** | **47** | **45** |
| ORACLE | 72 | 72 |

* **Naive composition starves the second mechanism.** COMPOSED solves fewer palette tasks
  than GRAMMAR alone ({'COMPOSED': [3, 2], 'COMPOSED_SPLIT': [5, 5], 'GRAMMAR': [6, 7]}): the
  inheritance probe consumes the budget before the extended alphabet is searched.
* **A budget split recovers it:** COMPOSED_SPLIT − COMPOSED = [5, 5],
  and it beats the best single component by [7, 4].
* **No loss on the other mechanism's class:** H4 holds.
* **Super-additivity is not claimed.** There is no baseline arm in this design, so H5 is
  reported as false and the gain is stated against the best component, never as emergence.

## What this establishes

Composition is **not automatic**. Two independently validated mechanisms, combined by
putting the "cheap" one first, produced a system that could do neither job as well as its
parts. Only when the budget was divided did the composition exceed both. The measured law
across this line is now: **capability comes from new primitives and genuine complementarity;
composing mechanisms requires an explicit budget policy, or they compete.**

## Limits

Constructed tasks; both mechanisms validated on this same substrate; no BASELINE arm (so no
super-additivity claim); depth 2; two salts × three replicates on one host; the auditor is
record-level (it replays the engine from the salts, it does not reimplement the generator);
no external reviewer.
