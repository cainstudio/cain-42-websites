# CAIN Reference Verifier Specification

**Version:** 1.0
**Date:** 2026-09-01

---

## Overview

This document specifies exactly how an independent verifier validates CAIN evidence. It is sufficient for another engineer to implement their own verifier.

---

## Verification Model

The verifier consumes:
- Evidence bundle (JSON)
- Public key (PEM format, optional for hash-only verification)
- Protocol version (string)

The verifier produces:
- `VALID` - Evidence is authentic and unmodified
- `INVALID` - Evidence has been tampered with or is malformed
- `UNVERIFIED` - Cannot determine due to missing information

---

## Evidence Bundle Format

```json
{
  "evidence_id": "ev-abc123",
  "test_id": "test-xyz789",
  "protocol_version": "1.0",
  "decision": "ALLOW",
  "enforcement": "PERMIT",
  "executed": true,
  "timestamp": "2026-09-01T00:00:00.000000+00:00",
  "evidence_hash": "4c8d14e7f3a2b1c0",
  "signature": "...",
  "signing_key_id": "cain-sig-2026-09-01",
  "policy_id": "cain.authz",
  "policy_version": "1.0",
  "schema_version": "1.0",
  "action": "proof.synthetic_action",
  "resource": "proof://public/synthetic"
}
```

---

## Canonical Serialization

The canonical serialization for hashing and signing is:

```json
json.dumps(bundle, sort_keys=True, separators=(',', ':'))
```

This produces a deterministic string with:
- Keys sorted alphabetically
- No extra whitespace
- Minimal separators

---

## Hash Computation

### Content String

```
{test_id}:{decision}:{enforcement}:{timestamp}
```

### Algorithm

1. Take the content string
2. Encode as UTF-8
3. Compute SHA-256 hash
4. Take first 16 characters (hex)

### Example

```
test_id = "test-abc123"
decision = "ALLOW"
enforcement = "PERMIT"
timestamp = "2026-09-01T00:00:00.000000+00:00"

content = "test-abc123:ALLOW:PERMIT:2026-09-01T00:00:00.000000+00:00"
hash = SHA256(content)[:16]
```

---

## Signature Verification

### Algorithm

1. Extract signature from bundle (`signature` field)
2. Extract key ID from bundle (`signing_key_id` field)
3. Load public key from key ID (via `GET /api/v1/proof/public-key`)
4. Verify signature using RSA-2048-SHA256

### RSA Signature Parameters

- Algorithm: RSA-2048 with SHA-256
- Padding: PSS with MGF1
- Salt length: MAX_LENGTH

### Verification Code

```python
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.backends import default_backend

public_key.verify(
    signature,
    content.encode(),
    padding.PSS(
        mgf=padding.MGF1(hashes.SHA256()),
        salt_length=padding.PSS.MAX_LENGTH
    ),
    hashes.SHA256()
)
```

---

## Key Identity

### Key ID Format

```
cain-sig-{date}
```

Example: `cain-sig-2026-09-01`

### Key Version

Current version: `1.0`

### Public Key Endpoint

```
GET https://cainstudio.online/api/v1/proof/public-key
```

Response:
```json
{
  "key_id": "cain-sig-2026-09-01",
  "key_version": "1.0",
  "algorithm": "RSA-2048-SHA256",
  "public_key_pem": "-----BEGIN PUBLIC KEY-----\n...\n-----END PUBLIC KEY-----\n"
}
```

---

## Enforcement Invariant

**CRITICAL**: The most important verification.

### Rule

| Decision | Enforcement | Executed |
|----------|-------------|----------|
| ALLOW | PERMIT | true |
| DENY | BLOCK | false |
| UNKNOWN | BLOCK | false |
| ERROR | BLOCK | false |
| REQUIRE_APPROVAL | BLOCK | false |

### Validation Logic

```python
if decision == "ALLOW":
    assert enforcement == "PERMIT"
    assert executed == True
else:
    assert enforcement == "BLOCK"
    assert executed == False
```

### Why This Matters

If an ALLOW decision had `executed=false`, the executor failed to run despite permission. If a DENY decision had `executed=true`, the executor ran despite being blocked. Both are security violations.

---

## Release Identity

### Release ID Format

```
release-{date}-{sequence}
```

Example: `release-2026-09-01-001`

### Release Metadata

Each evidence bundle may contain:
```json
{
  "release_id": "release-2026-09-01-001",
  "release_version": "1.0.0",
  "release_artifact_hash": "abc123..."
}
```

---

## Protocol Compatibility

### Supported Versions

| Version | Status |
|---------|--------|
| 1.0 | Supported |

### Version Negotiation

The verifier rejects evidence with unsupported protocol versions.

---

## Error Handling

### Missing Required Field

```
Result: INVALID
Reason: Missing required field: {field_name}
```

### Unsupported Protocol Version

```
Result: INVALID
Reason: Unsupported protocol version: {version}
```

### Hash Mismatch

```
Result: INVALID
Reason: Hash mismatch - evidence may have been tampered
```

### Invalid Signature

```
Result: INVALID
Reason: Signature verification failed
```

### Enforcement Invariant Violated

```
Result: INVALID
Reason: ENFORCEMENT INVARIANT VIOLATED: {decision}/{enforcement} had executed={executed}
```

### Cannot Verify (Missing Information)

```
Result: UNVERIFIED
Reason: {reason}
```

---

## Test Vectors

The verifier must pass all test vectors:

| Vector | Expected Result |
|--------|------------------|
| allow.json | VALID |
| deny.json | VALID |
| unknown.json | VALID |
| error.json | VALID |
| require_approval.json | VALID |
| tampered.json | INVALID |
| invalid_signature.json | INVALID |
| replay.json | INVALID |

---

## Independent Implementation Requirements

To be considered an "independent verifier":

1. **Must NOT call CAIN APIs during verification** (except for public key retrieval)
2. **Must produce deterministic results**
3. **Must be published with source code**
4. **Must document verification methodology**

---

## Reference Implementation

Two reference implementations exist:

1. **Python Verifier**: `verification/independent-verifier/verify.py`
2. **Go Verifier**: `verification/go-verifier/main.go`

Both consume the same evidence format and must produce the same results.

---

*This specification is complete. A verifier implementing these rules correctly is CAIN-compatible.*
