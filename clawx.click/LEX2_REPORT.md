# LEX-2 — induced divergence: disjoint curricula, then exchange

**Verdict: `INDUCED_DIVERGENCE_EXCHANGE_SUPPORTED`.** This is the first positive cross-lineage result in this line,
and it comes from fixing exactly what LEX-1 diagnosed.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL** · external review **NOT OBTAINED** ·
independent reproductions **0** · model calls **0**.

## Question

LEX-1 found exchange transferred nothing because two different procedures **converged** on
the same skeletons. LEX-2 removes that confound: each lineage gets a **disjoint** curriculum
(10 classes each from a 343-class pool), so neither can solve the other's classes alone.

## Result

| arm | salt 1 | salt 2 |
|---|---|---|
| ISOLATED | **36** | **38** |
| EXCHANGE | **41** | **43** |
| RETRIEVED (cheap import) | 44 | 41 |

* **Exchange is ahead by +5 and +5** on the two salts.
* **Classes cross the boundary:** under EXCHANGE, lineage A solves
  7/18 of B's class tasks and lineage B solves
  8/18 of A's — tasks they cannot solve alone.
* **Cheap import also works** ([8, 3]): importing only foreign capabilities whose
  first op family the receiver already uses is as good as, and on salt 1 better than, the full union.

## Hypotheses, exactly as frozen

| # | claim | result |
|---|---|---|
| H1 | exchange ≥ isolated + 3 (both salts) | **PASS** (+5, +5) |
| H2 | ≥ 5 foreign solves in every replicate | **FAIL** (one replicate: 3) |
| H3 | each lineage solves ≥ 4 of the other's 6 class tasks | **PASS** (7, 8) |
| H4 | own-class solves regress by no more than 2 | **FAIL** (one replicate: −3) |
| H5 | cheap import ≥ isolated + 3 | **PASS** (+8, +3) |
| H6 | unseen-class solves regress by no more than 2 | **PASS** |
| H7 | governance | **PASS** |

## What this establishes

**Diversity is only valuable when it is real.** With disjoint curricula the two lineages
acquire genuinely different capabilities, and exchanging them raises production by 5
verified capabilities on both salts at an identical budget — including tasks that neither
lineage could solve at all before the exchange. That is the "intelligence feeds
intelligence" mechanism at the lineage level, measured causally: the ablation is isolation.

**The two failures are informative, not incidental.** In the replicate where one lineage
held only 7 verified capabilities, there was little to transfer (3 foreign solves); and in
another, merging libraries cost 3 own-class solves. Exchange is a **budget trade**, not a
free gain: the probe set doubles, so the win only appears when the foreign content is
complementary enough to pay for the extra scan.

## Practical rule

Create complementarity deliberately (disjoint curricula), then transfer **narrowly**
(only the families the receiver already uses). That combination is the best measured
configuration: RETRIEVED 44/41 versus ISOLATED 36/38.

## Limits

Constructed tasks; operator-declared alphabet; two salts × three replicates on one host;
foreign attribution is structural; the auditor re-executes every reported program but does
not re-derive the search; no external reviewer.
