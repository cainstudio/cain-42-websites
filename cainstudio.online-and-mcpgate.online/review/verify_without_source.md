# CAIN-42 — Publicly Provable Without Disclosing Source (IP-safe verification plan)

**The balance:** publish *behavior, commitments and evidence*; withhold *implementation source*. A reviewer verifies
what CAIN does and that its artifacts are authentic, without ever seeing the secret code.

## Principle
Secret code can still be **committed to** publicly. A signed hash of a source tree, a deterministic input→output vector,
and an offline verifier together let anyone check that the running system matches the committed build — without the
source. This is how the $15M base IP stays closed while verification stays open.

## What is ALREADY publicly provable (no source)
1. **Source-free verify kit** — `https://cainstudio.online/evidence/verify/` — runs in <1s and checks: artifact
   integrity, the 3-of-4 Ed25519 quorum certificate, RFC 6962 Merkle inclusion/consistency (with tamper rejection), and
   test-count arithmetic. Zip: `cain42-verify.zip`.
2. **Signed quorum certificate** — exact signed bytes + replica public keys + standalone verifier + negative fixtures.
3. **Transparency/witness** — RFC 6962 log with inclusion/consistency proofs; offline verifier.
4. **Test manifests** — per-test manifest with SHA-256; a reviewer recomputes the counts.
5. **Formal models** — TLA+ specs, TLC configs, raw outputs; a reviewer re-runs TLC.
6. **Corrected verifiers** — `verify_e42_v2.py` + the verifier-assurance suite (categories separated).

## What we CAN add next (in priority order) — all source-free
1. **Signed source-tree commitment.** Compute `sha256` over a deterministic manifest of the (private) source tree and
   publish the signed digest. Reviewers can then check that a provided build's behavior is consistent with the committed
   digest via challenge-response — code unchanged, code undisclosed.
2. **Deterministic decision vectors.** Publish N `(input → signed decision)` vectors for a fixed policy digest. A
   reviewer verifies the signatures and that the decision is bound to the published policy digest; no source needed.
3. **Public challenge-response endpoint.** `POST /fabric/challenge {nonce}` returns a signed decision for a fixed,
   published policy. The reviewer confirms the signature, the policy digest, and determinism — without source.
4. **Transparency log over all evidence.** Put every evidence artifact's digest in the Merkle log; publish checkpoints +
   inclusion proofs. Anyone proves an artifact was logged at a given time.
5. **Reproducible-build provenance + SBOM.** Publish SLSA-style provenance and an SBOM with hashes so a reviewer can
   verify the shipped wheel/tarball corresponds to the committed digest.
6. **Per-claim evidence registry.** One machine-readable file: `claim_id → {artifact, verifier, status, falsifier}`.
   Every claim links to a runnable check; unproven claims say so.
7. **Offline verifier per subsystem.** Action-commit, execution-chain, witness, federation — each gets a tiny verifier
   that validates signed artifacts offline.
8. **Consensus transcript replay.** Publish a signed message transcript for one committed sequence; a reviewer replays
   the quorum rule offline and confirms the decision.

## What CANNOT be proven without source (state plainly)
- Implementation correctness of the closed engine (only behavior/vectors/commitments are checkable).
- Live deployment health (offline evidence is not a live probe).
- Independent third-party audit (none has occurred).

## The 12-second goal
The verify kit already completes in **0.4s**. A single zip + one command = download-and-verify anywhere, offline, in
seconds, with no source and no CAIN server.
