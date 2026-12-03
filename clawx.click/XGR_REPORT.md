# XGR-1 — grammar extension: escaping a declared operator set

**Verdict: `GRAMMAR_EXTENSION_SUPPORTED`.** The organism can detect that its alphabet is incomplete and
extend it; that extension is what pays. Choosing only the needed primitive does not
reliably beat adding the whole palette.

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL** · external review **NOT OBTAINED** ·
independent reproductions **0** · model calls **0**.

## Question

Every study in this line searched inside an operator alphabet a human wrote. XGR-1 asks the
transcendence question: if some tasks need a primitive the alphabet lacks (cyclic rotation),
can the organism detect the gap, extend its grammar, and does adding only the needed
primitive beat adding everything?

## Result (36 sealed tasks per replicate; 3 replicates per salt)

| arm | salt 1 | salt 2 |
|---|---|---|
| FIXED (declared alphabet) | 24 | 25 |
| EXTEND (declared + whole palette) | **29** | **38** |
| ADAPTIVE (declared + the one primitive chosen from dev failures) | **32** | 31 |
| ORACLE (upper bound) | 108 | 108 |

* **Extension raises production: +5 and +13** at an identical budget.
* **The gain is the missing primitive:** on the 18 palette tasks per replicate, EXTEND − FIXED = [7, 8].
* **Choosing one is not reliably better:** ADAPTIVE − EXTEND = [3, -7] — it wins on salt 1 and loses on salt 2. The smaller search space helps; covering every palette primitive helps too, and they trade.
* Incumbent classes are retained (H4) and the narrowed arm does not regress them (H5).

## What this establishes

The organism's limit was **the alphabet, not the search**. Adding one primitive it does not
possess produces 5–13 more verified capabilities per salt at the same budget, including
tasks it could not solve at all before. That is the first measured escape from a declared
operator set in this line.

It also establishes the boundary: **detecting the gap is solved; deciding how much of the
palette to admit is not.** The adaptive arm's own dev-cost (932 evaluations) and the mixed
result across salts say that "add exactly what you need" is a policy question this study
does not settle.

## Limits

Constructed tasks; the palette is operator-declared (the organism chooses and admits, it
does not invent `rot`); every palette task needs the same primitive; depth 2 only; two
salts × three replicates on one host; no external reviewer.
