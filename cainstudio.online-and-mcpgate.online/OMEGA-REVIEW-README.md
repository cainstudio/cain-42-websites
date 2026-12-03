# CAIN-42 — OMEGA seal review archive

Validate all 711 seals offline. Imports no CAIN code.

    python3 -I validate_all.py

This checks every seal signature against `pinned-keys.json`, every seal number/label and every
verdict/authorizes pair. In this archive the study bundles are not included, so bundle/root
checks are skipped; fetch a bundle from https://clawx.click/evidence/<name>/ to check its root.

What a seal means: the bundle passed its own standalone verifier and the IP guard at sealing
time. It does not prove the truth of the study's claims beyond what that verifier checks, and it
is not third-party certification.

Status: AGI: NOT ESTABLISHED · RSI: EXPERIMENTAL.
