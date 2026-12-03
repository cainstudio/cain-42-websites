# Ironclad Reviewer Guide

## Prerequisites
Python 3.8+; `cryptography==46.0.5` (Ed25519 only). No network required for the offline suite.

## One-command reproduction
```
unzip -q cain42-verification-ironclad-prompt7-2026.10.09.zip -d p7 && cd p7/verification
python3 reproduce.py            # manifest integrity + tamper detection; expect PASS (exit 0)
python3 -m pytest tests -q      # release-only suite; engine-source tests SKIP (disclosed)
```
In the full repository, the isolated 4-process socket cluster and real-engine tests also run.

## What to challenge
- Try to make `reproduce.py` print PASS after modifying a file (it must fail).
- Try to pass a mock/author-run claim through `scripts/validate_assurance.py` (it must reject).
- Inspect `harness/isolated_cluster/` — confirm it launches 4 processes and uses the real engine.

## Discrepancy reporting
Record environment, artifact SHA-256, commands, exit codes, expected vs observed, and attach raw logs.
