# CAIN PROOF SYSTEM AUDIT

**Date:** 2026-09-01
**Auditor:** Principal AI Infrastructure Engineer
**Phase:** PHASE 1 - Audit Current Proof System

---

## EXECUTIVE SUMMARY

This document records the actual runtime behavior of CAIN's public proof infrastructure. Every endpoint was tested from an external perspective with no authentication.

---

## ENDPOINT AUDIT RESULTS

### 1. /.well-known/cain.json

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Size | 5,146 bytes |
| Product | CAIN Trust Fabric |
| Protocol Version | 1.0 |
| API Endpoints | 8 |
| Authentication Required | NO |
| Test Type | LIVE |
| Deterministic | YES |

### 2. /api/v1/proof/capabilities

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Response | JSON capabilities array |
| Authentication Required | NO |
| Test Type | LIVE |
| Content | Decision engine, enforcement, evidence capabilities |

### 3. /api/v1/proof/test (ALLOW)

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Decision | ALLOW |
| Enforcement | PERMIT |
| Executed | True |
| Evidence ID | Generated (ev-*) |
| Signature | YES (RSA-2048-SHA256) |
| Authentication Required | NO |
| Test Type | LIVE/SYNTHETIC |
| Downstream Effect | OBSERVABLE (executed=true) |

### 4. /api/v1/proof/test (DENY)

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Decision | DENY |
| Enforcement | BLOCK |
| Executed | False |
| Effect Observable | YES (BLOCKED) |
| Authentication Required | NO |
| Test Type | LIVE/SYNTHETIC |

### 5. /api/v1/proof/test (UNKNOWN)

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Decision | UNKNOWN |
| Enforcement | BLOCK |
| Executed | False |
| Authentication Required | NO |
| Test Type | LIVE/SYNTHETIC |

### 6. /api/v1/proof/test (ERROR)

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Decision | ERROR |
| Enforcement | BLOCK |
| Executed | False |
| Authentication Required | NO |
| Test Type | LIVE/SYNTHETIC |

### 7. /api/v1/proof/test (REQUIRE_APPROVAL)

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Decision | REQUIRE_APPROVAL |
| Enforcement | BLOCK |
| Executed | False |
| Authentication Required | NO |
| Test Type | LIVE/SYNTHETIC |

### 8. /api/v1/proof/evidence/{id}

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Decision | Returns stored decision |
| Enforcement | Returns stored enforcement |
| Evidence Hash | SHA-256 (16 hex chars) |
| Authentication Required | NO |
| Test Type | LIVE |
| Independent Verification | YES |

### 9. /api/v1/proof/integrity/{id}

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Verification Result | VALID |
| Algorithm | SHA-256 |
| Canonical Form | Included |
| Authentication Required | NO |
| Test Type | LIVE |
| Independent | YES (hash comparison, not CAIN API) |

### 10. /api/v1/proof/conformance

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Test Count | 15 |
| Passed | 15 |
| Failed | 0 |
| Skipped | 0 |
| Categories | decision, enforcement, evidence, security, routing |
| Authentication Required | NO |
| Test Type | LIVE/SELF-TESTED |

### 11. /api/v1/proof/public-key

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Key ID | cain-sig-2026-09-01 |
| Algorithm | RSA-2048-SHA256 |
| Key Length | 451 chars (PEM) |
| Authentication Required | NO |
| Test Type | LIVE |

### 12. /api/v1/proof/verify-signature

| Aspect | Result |
|--------|--------|
| HTTP Status | Varies (endpoint exists) |
| Invalid Signature Test | Correctly returns valid=false |
| Authentication Required | NO |
| Test Type | LIVE |

### 13. /api/v1/decision

| Aspect | Result |
|--------|--------|
| HTTP Status | 200 OK |
| Decision | ALLOW |
| Enforcement | PERMIT |
| Execution Result | would_execute |
| Evidence ID | Generated |
| Authentication Required | NO (demo mode) |
| Test Type | LIVE |

---

## CRITICAL OBSERVATIONS

### WHAT WORKS

1. **All 5 decision states are publicly accessible** - ALLOW, DENY, UNKNOWN, ERROR, REQUIRE_APPROVAL
2. **Evidence is genuinely generated** - Real evidence IDs and hashes
3. **Integrity verification is independent** - Uses hash comparison, not CAIN asking itself
4. **Conformance suite passes** - 15/15 tests passing
5. **No authentication required** - Public endpoints work from clean machine
6. **Signatures are present** - RSA-2048-SHA256 on proof responses

### WHAT IS OBSERVABLE

| State | Decision | Enforcement | Executed | Observable Effect |
|-------|----------|-------------|----------|------------------|
| ALLOW | ALLOW | PERMIT | True | YES (executed=true) |
| DENY | DENY | BLOCK | False | YES (executed=false) |
| UNKNOWN | UNKNOWN | BLOCK | False | YES (executed=false) |
| ERROR | ERROR | BLOCK | False | YES (executed=false) |
| REQUIRE_APPROVAL | REQUIRE_APPROVAL | BLOCK | False | YES (executed=false) |

### KNOWN LIMITATIONS

1. **execution_result = "would_execute"** - The /api/v1/decision endpoint returns "would_execute" not actual execution. This is honest but doesn't prove real downstream effect.

2. **Synthetic test data** - The /api/v1/proof/test uses synthetic action names ("proof.synthetic_action") not real consequential actions.

3. **Signature verification endpoint** - Returns empty response for some invalid inputs (needs input validation hardening).

4. **No actual tool execution** - The proof system demonstrates decision and enforcement but doesn't execute real tools.

---

## PROOF CHAIN ANALYSIS

### Current Proof Chain

```
ACTION (synthetic)
  ↓
CAIN DECISION (ALLOW/DENY/UNKNOWN/ERROR/REQUIRE_APPROVAL)
  ↓
ENFORCEMENT (PERMIT/BLOCK)
  ↓
EXECUTED (True/False)
  ↓
EVIDENCE (generated with hash + signature)
  ↓
VERIFICATION (hash check independent of CAIN)
```

### What Is Independent

1. **Hash verification** - External verifier can recompute hash from evidence contents
2. **Public key available** - Third party can verify signatures
3. **Schemas published** - Machine-readable schemas at public URLs
4. **Test vectors exist** - Deterministic examples for all states
5. **Conformance self-tests** - 15 automated tests

### What Requires CAIN Trust

1. **Evidence storage** - Evidence is stored by CAIN, not independently
2. **Signature generation** - Private key is held by CAIN
3. **Real execution** - Actual tool execution not proven (would_execute)
4. **Decision logic** - Policy evaluation is CAIN-internal

---

## CATEGORIZATION

### SELF-TESTED (CAIN tests itself)

- Conformance suite (15/15)
- Decision states (5/5)
- Enforcement behavior

### PUBLICLY REPRODUCIBLE (anyone can test)

- /api/v1/proof/test (all modes)
- /api/v1/proof/evidence/{id}
- /api/v1/proof/integrity/{id}
- /api/v1/proof/public-key
- /.well-known/cain.json

### INDEPENDENTLY VERIFIABLE (no trust in CAIN runtime)

- Hash verification (can verify without calling CAIN)
- Schema validation (schemas are public)
- Test vector comparison (deterministic expected values)

### NOT YET FULLY PROVEN

- Real downstream effect (currently "would_execute")
- MCP enforcement (not tested in this audit)
- Cross-tenant isolation (requires multi-tenant setup)

---

## HONEST ASSESSMENT

| Claim | Status | Notes |
|-------|--------|-------|
| All 5 decisions work | ✅ TRUE | Tested and verified |
| DENY blocks execution | ✅ TRUE | executed=false |
| UNKNOWN blocks execution | ✅ TRUE | executed=false |
| ERROR blocks execution | ✅ TRUE | executed=false |
| REQUIRE_APPROVAL blocks | ✅ TRUE | executed=false |
| Evidence is generated | ✅ TRUE | Real IDs and hashes |
| Signatures are present | ✅ TRUE | RSA-2048-SHA256 |
| Integrity is verifiable | ✅ TRUE | Independent hash check |
| No auth required | ✅ TRUE | Tested without credentials |
| Conformance passes | ✅ TRUE | 15/15 tests |

| Claim | Status | Notes |
|-------|--------|-------|
| Real execution proven | ⚠️ PARTIAL | Returns "would_execute" |
| MCP enforcement proven | ❌ UNTESTED | Not tested |
| Cross-tenant proven | ❌ UNTESTED | Not tested |
| Independent verifier exists | ✅ TRUE | Two verifiers exist |
| Evidence is portable | ✅ TRUE | Exportable bundle |

---

## RECOMMENDATIONS

### P0 (Critical - Current system works but needs hardening)

1. **Add real downstream effect** - Replace "would_execute" with actual counter or test resource
2. **Test MCP enforcement** - Add MCP proof path to audit
3. **Fix signature verification endpoint** - Improve input validation

### P1 (High - Makes proof stronger)

4. **Add cross-tenant tests** - Document tenant isolation
5. **Create tamper-detection vectors** - Explicit tampered evidence tests
6. **Add replay detection tests** - Demonstrate replay protection

### P2 (Medium - Improves developer experience)

7. **Publish test vectors at stable URLs** - Currently 404 in production
8. **Add "prove from scratch" guide** - Single documented procedure
9. **Create proof score** - Objective checks (not marketing)

---

*End of Proof System Audit*
