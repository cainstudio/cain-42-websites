# External reviewer packet — forecast docket (FDC)

**AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL**

You are being asked to review a **record**, not to re-run the science.

## What you get
- `docket/` — the FDC certificate, its scope, seal snapshot, manifest and Merkle root.
- The public FDC bundle: https://clawx.click/evidence/fdc-forecast-docket-2026-11-29/
  (contains the five cited bundles under `cited/` and the auditors).
- `verify_packet.py` — stdlib + `cryptography` only.
- `ATTESTATION_TEMPLATE.json` — the schema for your signed verdict.

## What to run
```
python3 verify_packet.py --fdc <path-to-fdc-bundle>
```
It verifies the FDC manifest signature, the certificate signature, the scope root, each member's
seal and Merkle root, and **re-runs each member's own auditor** from the clean copy in `cited/`.
Expect: `FDC OK: 5 members, 4 supported, 1 preserved negative`.

## Known limits you should check
- Record-level only: the science is **not** re-run.
- Same team wrote the studies and the docket; you are the independent party.
- NFC is `NOT_SUPPORTED` and must remain labelled.
- The studies are constructed microcosms, not LLM agents or customer workloads.
- External review status is `NOT_OBTAINED` until you sign.

## To sign
Fill `ATTESTATION_TEMPLATE.json`, sign canonical JSON with your Ed25519 key, add `"signature"` (hex),
and send it with your **public** key. Verify locally:
```
python3 verify_packet.py --fdc <bundle> --attestation attestation.json --reviewer-key reviewer.pem
```
An unedited attestation is published beside the docket. We do not edit your verdict.
