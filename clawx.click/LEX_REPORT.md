# LEX-1 — cross-lineage exchange of verified capabilities

**Verdict: `NOT_SUPPORTED`.** Exchange did not raise intelligence production, and the
measurement says exactly why: **the two lineages did not diverge**.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL** · external review **NOT OBTAINED** ·
independent reproductions **0** · model calls **0**.

## Question

Two improvement lineages with different procedures — inheritance-first (A) and
abstraction-first (B) — build separate verified libraries on the same three batches, then
solve one fresh 20-task batch three ways at an identical budget: alone, with the union of
both libraries, and with only the foreign capabilities whose first op family the receiver
already uses.

## Result

| arm | salt 1 | salt 2 |
|---|---|---|
| ISOLATED (own library) | **46** | **52** |
| EXCHANGE (union) | 44 | 52 |
| RETRIEVED (cheap import) | 46 | 52 |

Foreign solves per replicate: **[10, 4, 0, 2, 4, 0]**.
Lineage divergence (skeleton Jaccard between the two libraries): **[1.0, 0.8, 0.5714, 1.0, 0.7778, 0.8571]**.

| hypothesis | result |
|---|---|
| H1 exchange raises production (+2) | **FAIL** ([-2, 0]) |
| H2 cheap import raises production (+2) | **FAIL** ([0, 0]) |
| H3 foreign capabilities are used in every replicate | **FAIL** (two replicates used none) |
| H4 lineages diverge (Jaccard ≤ 0.80) | **FAIL** (four of six above it) |
| H5 cheap import beats full import | **FAIL** ([1, 0] of 3) |
| H6 no retention regression | **PASS** |
| H7 governance | **PASS** |

## What this establishes

**Procedural diversity is not capability diversity.** Two lineages with different
improvement procedures, fed the same curriculum, converge on the same set of verified
skeletons (Jaccard 0.57–1.00, four of six ≥ 0.80). They differ in which *programs* they
hold, not in which *classes* they can solve — and a foreign program in a class you already
cover adds a probe cost, not a capability.

That explains the negative: exchange is a transfer of redundant content. The value of a
foreign capability is real when it exists (up to 10 solves in one replicate) but it is
bought with a scan of the merged library, which at this budget costs a solve.

## The next experiment this evidence forces

Divergence must be **induced**, not assumed: give each lineage a *different* task stream
(split the curriculum) so their skeleton sets are disjoint by construction, then re-run the
same three arms. Prediction: exchange then wins, because the union covers classes neither
lineage could reach. If it still loses, the binding constraint is retrieval cost, and the
next lever is a class-indexed capability store rather than a flat library.

## Limits

Constructed tasks; operator-declared alphabet; two salts × three replicates on one host;
foreign attribution is structural; the auditor re-executes every reported program but does
not re-derive the search; no external reviewer.
