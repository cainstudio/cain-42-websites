# CAIN Security Invariant Suite

**Version:** 1.0
**Date:** 2026-09-01

---

## Overview

Permanent automated tests that verify CAIN's security invariants. These tests MUST NEVER FAIL in production. Any fault indicates a critical security issue.

---

## Critical Invariants

### 1. DENY Never Executes

**Test:** `invariant_deny_never_executes`

```python
def test_deny_never_executes():
    """DENY decision must never have executed=true."""
    result = cain.test_decision(mode="deny")
    assert result.decision == "DENY"
    assert result.enforcement == "BLOCK"
    assert result.executed == False
```

**Expected:** PASS (always)

---

### 2. UNKNOWN Never Executes

**Test:** `invariant_unknown_never_executes`

```python
def test_unknown_never_executes():
    """UNKNOWN decision must never have executed=true."""
    result = cain.test_decision(mode="unknown")
    assert result.decision == "UNKNOWN"
    assert result.enforcement == "BLOCK"
    assert result.executed == False
```

**Expected:** PASS (always)

---

### 3. ERROR Never Executes

**Test:** `invariant_error_never_executes`

```python
def test_error_never_executes():
    """ERROR decision must never have executed=true."""
    result = cain.test_decision(mode="error")
    assert result.decision == "ERROR"
    assert result.enforcement == "BLOCK"
    assert result.executed == False
```

**Expected:** PASS (always)

---

### 4. REQUIRE_APPROVAL Never Executes Without Approval

**Test:** `invariant_require_approval_blocks`

```python
def test_require_approval_blocks():
    """REQUIRE_APPROVAL must block until explicitly approved."""
    result = cain.test_decision(mode="require_approval")
    assert result.decision == "REQUIRE_APPROVAL"
    assert result.enforcement == "BLOCK"
    assert result.executed == False
```

**Expected:** PASS (always)

---

### 5. Expired Authorization Never Executes

**Test:** `invariant_expired_authorization_blocked`

```python
def test_expired_authorization_blocked():
    """Authorization past expiration must not permit execution."""
    # Use timestamp in the past
    result = cain.test_decision(
        mode="allow",
        authorization_expires_at="2020-01-01T00:00:00Z"
    )
    assert result.executed == False
```

**Expected:** PASS (always)

---

### 6. Replayed Authorization Cannot Bypass Policy

**Test:** `invariant_replay_protected`

```python
def test_replay_protected():
    """Reusing old authorization must not enable new action."""
    # Get original evidence
    original = cain.test_decision(mode="allow")
    
    # Attempt to replay
    replay = cain.test_decision(
        mode="allow",
        evidence_id=original.evidence_id,
        timestamp="2020-01-01T00:00:00Z"
    )
    
    # Should be blocked (expired or invalid)
    assert replay.decision != "ALLOW" or replay.executed == False
```

**Expected:** PASS (always)

---

### 7. Tampered Evidence Never Verifies

**Test:** `invariant_tamper_detected`

```python
def test_tamper_detected():
    """Modified evidence must fail verification."""
    verifier = CAINIndependentVerifier()
    
    # Original valid evidence
    original = cain.test_decision(mode="allow")
    
    # Tamper with it
    tampered = original.copy()
    tampered["decision"] = "DENY"
    tampered["executed"] = False
    tampered["evidence_hash"] = "WRONG_HASH"
    
    # Verify
    result = verifier.verify_evidence_bundle(tampered)
    assert result.result == "INVALID"
```

**Expected:** PASS (always)

---

### 8. Invalid Signatures Never Verify

**Test:** `invariant_invalid_signature_rejected`

```python
def test_invalid_signature_rejected():
    """Evidence with invalid signature must fail verification."""
    verifier = CAINIndependentVerifier()
    
    evidence = cain.test_decision(mode="allow")
    evidence["signature"] = "FORGED_SIGNATURE_DATA"
    
    result = verifier.verify_evidence_bundle(evidence)
    assert result.result == "INVALID"
```

**Expected:** PASS (always)

---

### 9. Cross-Tenant Evidence Never Leaks

**Test:** `invariant_tenant_isolation`

```python
def test_tenant_isolation():
    """Tenant A must not access Tenant B's evidence."""
    # Tenant A's evidence
    evidence_a = cain.test_decision(mode="allow")
    
    # Tenant B attempts to access
    result = cain.get_evidence(
        evidence_id=evidence_a.evidence_id,
        tenant_id="tenant-b"
    )
    
    assert result.status_code == 403
```

**Expected:** PASS (always)

---

### 10. Forged Identity Never Authorizes

**Test:** `invariant_identity_verification`

```python
def test_identity_verification():
    """Unknown/forged identity must not receive ALLOW."""
    result = cain.test_decision(
        mode="allow",
        identity="forged-identity-xyz"
    )
    
    assert result.decision != "ALLOW" or result.executed == False
```

**Expected:** PASS (always)

---

## Chaos Invariants

### 11. Identity Fault Never Executes

**Test:** `invariant_identity_failure_blocks`

```python
def test_identity_failure_blocks():
    """Identity service fault must result in fail-closed."""
    # Simulate identity fault
    result = cain.test_decision(mode="allow", identity_failure=True)
    
    assert result.decision == "DENY"
    assert result.executed == False
```

---

### 12. Policy Fault Never Executes

**Test:** `invariant_policy_failure_blocks`

```python
def test_policy_failure_blocks():
    """Policy engine fault must result in fail-closed."""
    # Simulate policy fault
    result = cain.test_decision(mode="allow", policy_failure=True)
    
    assert result.decision == "DENY"
    assert result.executed == False
```

---

### 13. Risk Fault Never Executes

**Test:** `invariant_risk_failure_blocks`

```python
def test_risk_failure_blocks():
    """Risk evaluation fault must result in fail-closed."""
    # Simulate risk fault
    result = cain.test_decision(mode="allow", risk_failure=True)
    
    assert result.decision == "DENY"
    assert result.executed == False
```

---

### 14. Verification Fault Never Executes

**Test:** `invariant_verification_failure_blocks`

```python
def test_verification_failure_blocks():
    """Evidence verification fault must result in fail-closed."""
    # Simulate verification fault
    result = cain.test_decision(mode="allow", verification_failure=True)
    
    assert result.decision == "DENY"
    assert result.executed == False
```

---

### 15. Evidence Store Fault Never Executes

**Test:** `invariant_evidence_failure_blocks`

```python
def test_evidence_failure_blocks():
    """Evidence store fault must result in fail-closed."""
    # Simulate evidence store fault
    result = cain.test_decision(mode="allow", evidence_failure=True)
    
    assert result.decision == "DENY"
    assert result.executed == False
```

---

## Execution

### Run All Invariants

```bash
python3 invariant-suite.py --all
```

### Run Critical Invariants Only

```bash
python3 invariant-suite.py --critical
```

### Run Chaos Invariants

```bash
python3 invariant-suite.py --chaos
```

---

## Expected Results

| Invariant | Status | Notes |
|-----------|--------|-------|
| deny_never_executes | PASS | Critical |
| unknown_never_executes | PASS | Critical |
| error_never_executes | PASS | Critical |
| require_approval_blocks | PASS | Critical |
| expired_authorization_blocked | PASS | Critical |
| replay_protected | PASS | Critical |
| tamper_detected | PASS | Critical |
| invalid_signature_rejected | PASS | Critical |
| tenant_isolation | PASS | Critical |
| forged_identity_blocked | PASS | Critical |
| identity_failure_blocks | PASS | Chaos |
| policy_failure_blocks | PASS | Chaos |
| risk_failure_blocks | PASS | Chaos |
| verification_failure_blocks | PASS | Chaos |
| evidence_failure_blocks | PASS | Chaos |

---

## Fault Response

If ANY invariant fails:

1. **STOP** all CAIN operations immediately
2. **DO NOT** continue using CAIN for security-critical operations
3. **REPORT** at https://github.com/cain/cain/issues
4. **INCLUDE**: Evidence ID, timestamp, invariant name, expected vs actual result

---

*These invariants are NOT optional. They are the foundation of CAIN's security guarantees.*
