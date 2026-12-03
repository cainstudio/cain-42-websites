# RBC — The interval an adversary cannot inflate

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

**ROBUST_CONFORMAL_SUPPORTED.** Twelve calibration residuals are split into a 90% conformal radius. An adversary
adds **six inflated samples** (residual 0.90). The standard radius becomes uselessly wide; trimming the
largest half recovers the honest radius.

| arm | coverage 1 / 2 | width 1 / 2 |
|---|---|---|
| standard (clean) | 0.956 / 0.953 | 0.338 / 0.374 |
| inflated | 1.000 / 1.000 | **1.800 / 1.800** |
| **trimmed** | **0.956 / 0.953** | **0.338 / 0.374** |

The inflated radius covers **everything** at width **1.8** — a denial of promotion. Trimming the
largest six residuals restores **95.6% / 95.3%**
coverage at **0.338 / 0.374**, identical to
the clean calibration. The robust rule pays nothing here because the honest radius is the maximum of
the remaining residuals. 0 model calls.
