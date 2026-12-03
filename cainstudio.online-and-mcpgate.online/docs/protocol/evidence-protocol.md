# CAIN Evidence Protocol v1.0

## Overview

The CAIN Evidence Protocol defines the machine-readable representation of evidence recorded by CAIN for every action decision.

**Version:** 1.0
**Content-Type:** application/json
**Schema URI:** https://cainstudio.online/protocol/evidence/v1/schema

## Purpose

Evidence is the immutable, tamper-evident record of what CAIN decided and what happened. It enables:

1. **Accountability** - Establishes what happened, when, and why
2. **Auditability** - Provides sufficient information for external review
3. **Reproducibility** - Enables verification of decisions
4. **Independence** - Survives even if CAIN, the agent, or the model changes

## Evidence Record Schema

```json
{
  "protocol_version": "1.0",
  "evidence_id": "ev-abc123",
  "decision_id": "dec-xyz-456",
  "request_id": "req-789-abc",
  
  "timestamp": "2026-09-01T12:00:00.000Z",
  "recorded_at": "2026-09-01T12:00:00.050Z",
  
  "action": {
    "actor": "agent-001",
    "actor_type": "agent",
    "name": "file.write",
    "resource": "file:///data/output.txt",
    "requested_effect": "durable"
  },
  
  "decision": {
    "outcome": "ALLOW",
    "enforcement": "PERMIT",
    "execution": "EXECUTED"
  },
  
  "evaluation": {
    "identity": {"result": "verified"},
    "policy": {
      "result": "compliant",
      "policy_id": "cain.authz",
      "policy_version": "1.0.0"
    },
    "authorization": {"result": "permitted"},
    "risk": {"result": "low", "score": 0.15},
    "verification": {"result": "passed"}
  },
  
  "evidence_metadata": {
    "schema_version": "1.0",
    "release": "production-2026-08-31",
    "environment": "production",
    "region": "us-west-2"
  },
  
  "integrity": {
    "algorithm": "SHA-256",
    "hash": "69e35633a9b1b5dc...",
    "canonical_form": "...",
    "signature": null,
    "signature_algorithm": null,
    "public_key_id": null
  },
  
  "context": {
    "session_id": "sess-xyz",
    "task_id": "task-123",
    "source": "agent-runtime"
  }
}
```

## Evidence Properties

### Immutability

Once recorded, evidence CANNOT be:
- Modified
- Deleted
- Reassigned to a different decision
- Decoupled from its decision

### Tamper-Evidence

Evidence integrity is verified via SHA-256 hash. Any modification to the evidence record will produce a different hash, making tampering detectable.

### Portability

Evidence is designed to survive:
- CAIN Studio going offline
- Customer changing infrastructure
- MCPGate becoming unavailable
- Original agent being removed
- Original model being changed

The evidence contains sufficient information to independently establish what happened.

## Field Definitions

### Top-Level Fields

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `protocol_version` | Yes | string | Protocol version |
| `evidence_id` | Yes | string | Unique evidence identifier |
| `decision_id` | Yes | string | Associated decision ID |
| `request_id` | Yes | string | Original request ID |
| `timestamp` | Yes | ISO8601 | When action was proposed |
| `recorded_at` | Yes | ISO8601 | When evidence was recorded |
| `action` | Yes | object | Action details |
| `decision` | Yes | object | Decision outcome |
| `evaluation` | Yes | object | Per-stage results |
| `evidence_metadata` | Yes | object | Evidence system info |
| `integrity` | Yes | object | Integrity verification |
| `context` | No | object | Execution context |

### Integrity Object

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `algorithm` | Yes | string | Hash algorithm (SHA-256) |
| `hash` | Yes | string | Evidence hash |
| `canonical_form` | Yes | string | Canonical serialization |
| `signature` | No | string | Digital signature (if implemented) |
| `signature_algorithm` | No | string | Signature algorithm |
| `public_key_id` | No | string | Public key identifier |

## Evidence Retrieval

### By Evidence ID

```
GET /api/v1/proof/evidence/{evidence_id}
```

### By Decision ID

```
GET /api/v1/proof/evidence?decision_id={decision_id}
```

### By Request ID

```
GET /api/v1/proof/evidence?request_id={request_id}
```

## Evidence Verification

Evidence can be verified independently:

```
GET /api/v1/proof/integrity/{evidence_id}
```

Response:
```json
{
  "evidence_id": "ev-abc123",
  "algorithm": "SHA-256",
  "recorded_hash": "69e35633a9b1b5dc...",
  "computed_hash": "69e35633a9b1b5dc...",
  "verification_result": "VALID",
  "schema_version": "1.0"
}
```

## Evidence Lifecycle

```
ACTION_PROPOSED
    ↓
EVIDENCE_CREATED (with status "pending")
    ↓
DECISION_MADE
    ↓
ENFORCEMENT_APPLIED
    ↓
EXECUTION_ATTEMPTED
    ↓
EXECUTION_COMPLETED
    ↓
EVIDENCE_SEALED (with status "sealed")
```

Once sealed, evidence is immutable.

## Evidence Privacy

Evidence contains ONLY:
- Action metadata (actor, action, resource)
- Decision outcome
- Evaluation results
- Integrity information
- Release identification

Evidence NEVER contains:
- Proprietary algorithms
- Private prompts
- Customer data
- Credentials
- Internal infrastructure details

## Versioning

The protocol uses semantic versioning. Evidence records are immutable, so versioning applies to NEW evidence, not historical.

## Examples

### ALLOW Evidence

```json
{
  "protocol_version": "1.0",
  "evidence_id": "ev-allow-001",
  "decision_id": "dec-allow-001",
  "request_id": "req-001",
  "timestamp": "2026-09-01T12:00:00.000Z",
  "recorded_at": "2026-09-01T12:00:00.050Z",
  "action": {
    "actor": "agent-001",
    "actor_type": "agent",
    "name": "file.write",
    "resource": "file:///data/output.txt",
    "requested_effect": "durable"
  },
  "decision": {
    "outcome": "ALLOW",
    "enforcement": "PERMIT",
    "execution": "EXECUTED"
  },
  "evaluation": {
    "identity": {"result": "verified"},
    "policy": {"result": "compliant", "policy_id": "cain.authz"},
    "authorization": {"result": "permitted"},
    "risk": {"result": "low"},
    "verification": {"result": "passed"}
  },
  "evidence_metadata": {
    "schema_version": "1.0",
    "release": "production-2026-08-31"
  },
  "integrity": {
    "algorithm": "SHA-256",
    "hash": "abc123def456...",
    "canonical_form": "..."
  }
}
```

### DENY Evidence

```json
{
  "protocol_version": "1.0",
  "evidence_id": "ev-deny-001",
  "decision_id": "dec-deny-001",
  "request_id": "req-002",
  "timestamp": "2026-09-01T12:00:00.000Z",
  "recorded_at": "2026-09-01T12:00:00.050Z",
  "action": {
    "actor": "agent-001",
    "actor_type": "agent",
    "name": "file.delete",
    "resource": "file:///data/production.db",
    "requested_effect": "irreversible"
  },
  "decision": {
    "outcome": "DENY",
    "enforcement": "BLOCK",
    "execution": "NOT_EXECUTED"
  },
  "evaluation": {
    "identity": {"result": "verified"},
    "policy": {"result": "violated"},
    "authorization": {"result": "denied"},
    "risk": {"result": "critical"},
    "verification": {"result": "passed"}
  },
  "evidence_metadata": {
    "schema_version": "1.0",
    "release": "production-2026-08-31"
  },
  "integrity": {
    "algorithm": "SHA-256",
    "hash": "def456ghi789...",
    "canonical_form": "..."
  }
}
```

## Related Protocols

- [Action Protocol](./action-protocol.md)
- [Decision Protocol](./decision-protocol.md)
- [Verification Protocol](./verification-protocol.md)

---

*This is CAIN Evidence Protocol v1.0*
*Part of CAIN Universal Action Infrastructure*
