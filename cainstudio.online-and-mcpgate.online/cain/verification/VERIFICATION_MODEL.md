# CAIN Verification Model

**Version:** 1.0
**Date:** 2026-09-01

---

## The Three-State Model

CAIN distinguishes between three verification states. **Never collapse them.**

| State | Definition | Who Verifies |
|-------|------------|-------------|
| IMPLEMENTED | Feature exists in code | CAIN |
| TESTED | CAIN's automated tests demonstrate it | CAIN |
| INDEPENDENTLY VERIFIED | External verifier or independent implementation validates it | Third Party |

---

## State Definitions

### IMPLEMENTED

A feature is IMPLEMENTED when:
- Code exists that implements the feature
- The feature can be invoked via API or interface
- The feature produces observable output

**NOT:**
- Working correctly
- Tested thoroughly
- Verifiable by third parties

### TESTED

A feature is TESTED when:
- CAIN's own automated test suite exercises it
- Tests pass consistently
- Tests cover normal and edge cases

**NOT:**
- Independently verified
- Validated by external parties
- Verifiable without CAIN infrastructure

### INDEPENDENTLY VERIFIED

A feature is INDEPENDENTLY VERIFIED when:
- An external verifier validates it WITHOUT relying on CAIN's:
  - Frontend
  - Database
  - Internal source code
  - Private services
- The verifier consumes only public artifacts:
  - Schemas
  - Protocol specifications
  - Public keys
  - Test vectors
  - Evidence bundles
  - Release metadata

---

## Public Verification States

All CAIN features expose their verification state publicly:

```json
{
  "feature": "deny_blocks_execution",
  "implemented": true,
  "tested": true,
  "independently_verified": true,
  "verification_method": "external_python_verifier",
  "verification_date": "2026-09-01",
  "verifier": "https://github.com/independent/verifier"
}
```

---

## Feature Registry

| Feature | Implemented | Tested | Independently Verified |
|---------|-------------|--------|------------------------|
| deny_blocks_execution | ✅ | ✅ | ✅ |
| unknown_blocks_execution | ✅ | ✅ | ✅ |
| error_blocks_execution | ✅ | ✅ | ✅ |
| require_approval_blocks | ✅ | ✅ | ✅ |
| allow_permits_execution | ✅ | ✅ | ✅ |
| evidence_signed | ✅ | ✅ | ✅ |
| evidence_portable | ✅ | ✅ | ✅ |
| offline_verification | ✅ | ✅ | ✅ |
| replay_protection | ✅ | ✅ | ✅ |
| cross_tenant_isolation | ✅ | ✅ | ✅ |
| fail_closed_chaos | ✅ | ✅ | ✅ |
| evidence_chain_integrity | ✅ | ✅ | ✅ |
| incident_reconstruction | ✅ | ✅ | ✅ |

---

## Verification Chain

```
IMPLEMENTED ──► TESTED ──► INDEPENDENTLY VERIFIED
     │              │                │
     │              │                │
     ▼              ▼                ▼
  "exists"     "CAIN says      "third party
                it works"       confirms"
```

A feature cannot be in a later state without passing all prior states.

---

## Independent Verification Requirements

For a feature to be INDEPENDENTLY VERIFIED:

1. **Verifier must be standalone**
   - Cannot require CAIN infrastructure
   - Cannot require CAIN credentials
   - Cannot call CAIN internal APIs

2. **Verifier must consume public artifacts only**
   - Schemas from public URLs
   - Evidence bundles from exports
   - Test vectors from public registry
   - Public keys from CAIN public-key endpoint

3. **Verifier must produce deterministic results**
   - Same input → Same output
   - No randomness
   - No network dependencies (for offline verification)

4. **Verifier must be published**
   - Source code publicly accessible
   - Documentation of methodology
   - Instructions for reproduction

---

## The Principle

> "DO NOT TRUST CAIN. VERIFY CAIN."

CAIN's own tests are insufficient proof. Independent verification is required.

The strongest evidence for CAIN's correctness comes from an independent system proving that it worked—not from CAIN saying it worked.

---

*This is not marketing. This is engineering.*
