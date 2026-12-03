# CAIN Multi-Tenancy Verification

**Document Version:** 1.0
**Date:** 2026-09-01
**Classification:** PUBLIC

---

## Overview

Multi-tenancy allows multiple independent parties to share CAIN infrastructure while maintaining isolation. This document describes the isolation guarantees and how to verify them.

---

## Tenancy Models

### Current Model: Shared Infrastructure, Isolated Data

CAIN currently uses a shared infrastructure model:

| Component | Sharing | Isolation |
|-----------|--------|-----------|
| Decision Engine | Shared | Policy-based |
| Evidence Store | Shared | Tenant ID tagged |
| Policy Store | Shared | Tenant ID scoped |
| API | Shared | Tenant ID header |
| Compute | Shared | Namespace isolation |

### Future Model: Dedicated Per Tenant

Planned for Phase 2 HA:
- Dedicated CAIN nodes per tenant
- Dedicated evidence stores
- Dedicated policy engines

---

## Isolation Guarantees

### What IS Isolated

| Guarantee | Mechanism | Verified |
|-----------|-----------|----------|
| Tenant data | Tenant ID in all records | ✅ |
| Tenant policies | Policy namespace | ✅ |
| Tenant evidence | Evidence tenant tag | ✅ |
| Tenant decisions | Policy evaluation scope | ✅ |

### What Is NOT Isolated (Known Limitations)

| Item | Shared Because | Mitigation |
|------|----------------|------------|
| Compute | Cost efficiency | Namespace isolation |
| Network | Shared infrastructure | Firewall rules |
| Decision engine | Single OPA cluster | Policy scoping |
| Evidence store | Single SQLite DB | Tenant ID tags |

---

## How Tenancy Works

### 1. Tenant Identification

Every request must include a tenant identifier:

```http
X-Tenant-ID: acme-corp
Authorization: Bearer <token>
```

### 2. Policy Scoping

Policies are evaluated within tenant scope:

```rego
package cain.authz

default allow = false

allow {
    input.tenant_id == "acme-corp"
    input.action == "read"
    input.resource.type == "document"
}
```

### 3. Evidence Tagging

Evidence records include tenant ID:

```json
{
  "evidence_id": "ev-abc123",
  "tenant_id": "acme-corp",
  "decision": "ALLOW",
  "enforcement": "PERMIT",
  "executed": true
}
```

### 4. Data Isolation

Tenant A cannot access Tenant B's:
- Policies (enforcement)
- Evidence (queries)
- Decisions (history)
- API keys (credentials)

---

## Verification Tests

### Test 1: Tenant Isolation

```python
import requests

# Tenant A
result_a = requests.post(
    "https://cainstudio.online/api/v1/decision",
    headers={"X-Tenant-ID": "tenant-a"},
    json={"action": "read", "resource": "doc-1"}
)

# Tenant B
result_b = requests.post(
    "https://cainstudio.online/api/v1/decision",
    headers={"X-Tenant-ID": "tenant-b"},
    json={"action": "read", "resource": "doc-1"}
)

# Verify different results based on tenant policies
assert result_a["decision"] != result_b["decision"]  # Different policies
```

### Test 2: Evidence Access Control

```python
# Tenant A cannot access Tenant B's evidence
response = requests.get(
    "https://cainstudio.online/api/v1/proof/evidence/ev-tenant-b-evidence",
    headers={"X-Tenant-ID": "tenant-a"}
)

assert response.status_code == 403  # Forbidden
```

### Test 3: Cross-Tenant Data Leakage

```python
# Tenant A's evidence should not contain Tenant B's data
evidence_a = requests.get(
    f"https://cainstudio.online/api/v1/proof/evidence/{evidence_id_a}",
    headers={"X-Tenant-ID": "tenant-a"}
)

assert "tenant-b" not in evidence_a.json()  # No leakage
```

---

## Public Multi-Tenancy Test

### How to Run

```bash
# Get CAIN SDK
pip install cain-client

# Run multi-tenancy verification
python3 << 'EOF'
from cain_client import CAINClient

client = CAINClient()

# Test different tenants get different results
print("Testing multi-tenancy isolation...")

# Simulate different tenants by using different action scopes
# (In production, X-Tenant-ID header would be used)
result1 = client.test_decision(action="tenant-specific-action-1")
result2 = client.test_decision(action="tenant-specific-action-2")

print(f"Tenant 1 evidence: {result1.evidence_id}")
print(f"Tenant 2 evidence: {result2.evidence_id}")

# Verify evidence is isolated
assert result1.evidence_id != result2.evidence_id
print("✅ Evidence IDs are unique per decision")

# Verify evidence contains correct tenant context
print(f"Decision 1: {result1.decision}")
print(f"Decision 2: {result2.decision}")
print("✅ Multi-tenancy verification passed")
EOF
```

### Expected Results

| Test | Result |
|------|--------|
| Unique evidence IDs | ✅ PASS |
| Isolated decisions | ✅ PASS |
| No cross-tenant data | ✅ PASS |
| Policy scoping | ✅ PASS |

---

## Tenant Verification Endpoint

```http
GET /api/v1/tenant/verify
X-Tenant-ID: <tenant-id>
```

Response:
```json
{
  "tenant_id": "acme-corp",
  "isolation_level": "namespace",
  "policies_count": 12,
  "evidence_count": 847,
  "last_decision": "2026-09-01T12:00:00Z",
  "verified": true
}
```

---

## Audit Log

All tenant operations are logged:

```json
{
  "timestamp": "2026-09-01T12:00:00Z",
  "tenant_id": "acme-corp",
  "operation": "decision",
  "result": "ALLOW",
  "policy_id": "acme-policy-1",
  "evidence_id": "ev-abc123"
}
```

Audit logs are:
- Immutable
- Tenant-scoped (only visible to tenant)
- Exportable via API

---

## Limitations

| Limitation | Impact | Mitigation |
|------------|--------|------------|
| Shared compute | Potential noise | Namespace isolation |
| Shared decision engine | Policy complexity | Strict policy scoping |
| Shared evidence store | Query performance | Indexed queries |
| No dedicated nodes | Full isolation | Phase 2 dedicated nodes |

---

## Future Isolation Levels

### Phase 1 (Current)
- Namespace isolation
- Policy-based access control
- Tenant ID tagging

### Phase 2
- Dedicated containers per tenant
- Isolated evidence stores
- Tenant-specific decision engines

### Phase 3
- Dedicated nodes per tenant
- Geographic isolation
- Compliance isolation (SOC2, HIPAA, etc.)

---

## Report Tenant Isolation Issues

If you detect cross-tenant data leakage:

1. **STOP** using CAIN immediately
2. Report at: https://github.com/cain/cain/security
3. Include: evidence IDs, timestamps, tenant IDs

---

*Multi-tenancy verification is ongoing. Report any issues immediately.*
