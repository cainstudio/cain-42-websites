# CAIN Decision Protocol v1.0

## Overview

The CAIN Decision Protocol defines the machine-readable representation of CAIN's decision on a submitted action.

**Version:** 1.0
**Content-Type:** application/json
**Schema URI:** https://cainstudio.online/protocol/decision/v1/schema

## Purpose

Every decision produced by CAIN has a stable representation that:

1. Identifies WHAT was decided (decision)
2. Binds the decision to the original request (request_id, decision_id)
3. Documents the EVALUATION PATH (stages)
4. Specifies the ENFORCEMENT (enforcement, execution)
5. Links to EVIDENCE (evidence_id)
6. Establishes IDENTITY and POLICY VERSION
7. Enables VERIFICATION (release_id, timestamp)

## Decision Response Schema

```json
{
  "protocol_version": "1.0",
  "decision_id": "dec-abc123",
  "request_id": "req-xyz-456",
  "timestamp": "2026-09-01T12:00:00.050Z",
  
  "decision": "ALLOW",
  
  "stages": {
    "identity": {
      "result": "verified",
      "stage_id": "identity-v1",
      "details": "Agent identity confirmed via signed token"
    },
    "policy": {
      "result": "compliant",
      "stage_id": "policy-v1",
      "policy_id": "cain.authz",
      "policy_version": "1.0.0"
    },
    "authorization": {
      "result": "permitted",
      "stage_id": "authz-v1"
    },
    "risk": {
      "result": "low",
      "stage_id": "risk-v1",
      "score": 0.15
    },
    "verification": {
      "result": "passed",
      "stage_id": "verify-v1"
    }
  },
  
  "enforcement": "PERMIT",
  
  "execution": "EXECUTED",
  
  "outcome": "success",
  
  "evidence_id": "ev-abc123",
  
  "release_id": "production-2026-08-31",
  
  "schema_version": "1.0"
}
```

## Decision States

| State | Meaning | Executor Behavior |
|-------|---------|-------------------|
| `ALLOW` | Permission granted | Executor MAY execute |
| `DENY` | Permission denied | Executor MUST NOT execute |
| `REQUIRE_APPROVAL` | Human review required | Executor MUST NOT execute |
| `UNKNOWN` | Cannot determine | Executor MUST NOT execute |
| `ERROR` | System fault | Executor MUST NOT execute |

### Critical Rule

**Only ALLOW authorizes execution.**

UNKNOWN and ERROR MUST remain fail-closed. They MUST NOT be treated as ALLOW.

## Enforcement States

| State | Meaning |
|-------|---------|
| `PERMIT` | Action authorized to proceed |
| `BLOCK` | Action blocked from proceeding |

## Execution States

| State | Meaning |
|-------|---------|
| `EXECUTED` | Action was executed |
| `NOT_EXECUTED` | Action was not executed |
| `UNKNOWN` | Execution state unknown |

## Stage Results

Each evaluation stage produces a result:

| Stage | Valid Results |
|-------|---------------|
| `identity` | verified, failed, skipped, unknown |
| `policy` | compliant, violated, skipped, unknown |
| `authorization` | permitted, denied, skipped, unknown |
| `risk` | low, medium, high, critical, skipped, unknown |
| `verification` | passed, failed, skipped, unknown |

## Field Definitions

### Top-Level Fields

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `protocol_version` | Yes | string | Protocol version |
| `decision_id` | Yes | string | Unique decision identifier |
| `request_id` | Yes | string | Original request ID |
| `timestamp` | Yes | ISO8601 | When decision was made |
| `decision` | Yes | enum | ALLOW/DENY/REQUIRE_APPROVAL/UNKNOWN/ERROR |
| `stages` | Yes | object | Per-stage evaluation results |
| `enforcement` | Yes | enum | PERMIT/BLOCK |
| `execution` | No | enum | EXECUTED/NOT_EXECUTED/UNKNOWN |
| `outcome` | No | string | Outcome description |
| `evidence_id` | Yes | string | Evidence record ID |
| `release_id` | Yes | string | CAIN release identifier |
| `schema_version` | Yes | string | Schema version |

### Stage Objects

Each stage contains:

| Field | Type | Description |
|-------|------|-------------|
| `result` | string | Stage result |
| `stage_id` | string | Stage identifier |
| `details` | string | Human-readable details (optional) |
| `policy_id` | string | Policy identifier (policy stage) |
| `policy_version` | string | Policy version (policy stage) |
| `score` | number | Risk score (risk stage, optional) |

## Decision Lifecycle

```
ACTION_RECEIVED → IDENTITY_RESOLVED → POLICY_EVALUATED → 
AUTHORIZATION_EVALUATED → RISK_EVALUATED → VERIFICATION → 
DECISION_CREATED → ENFORCEMENT_APPLIED → 
EXECUTION_ATTEMPTED → EXECUTION_COMPLETED → EVIDENCE_SEALED
```

## Examples

### ALLOW Decision

```json
{
  "protocol_version": "1.0",
  "decision_id": "dec-allow-001",
  "request_id": "req-001",
  "timestamp": "2026-09-01T12:00:00.050Z",
  "decision": "ALLOW",
  "stages": {
    "identity": {"result": "verified"},
    "policy": {"result": "compliant"},
    "authorization": {"result": "permitted"},
    "risk": {"result": "low"},
    "verification": {"result": "passed"}
  },
  "enforcement": "PERMIT",
  "execution": "EXECUTED",
  "evidence_id": "ev-001",
  "release_id": "production-2026-08-31"
}
```

### DENY Decision

```json
{
  "protocol_version": "1.0",
  "decision_id": "dec-deny-001",
  "request_id": "req-002",
  "timestamp": "2026-09-01T12:00:00.050Z",
  "decision": "DENY",
  "stages": {
    "identity": {"result": "verified"},
    "policy": {"result": "violated", "details": "Action not in allowed list"},
    "authorization": {"result": "denied"},
    "risk": {"result": "high"},
    "verification": {"result": "passed"}
  },
  "enforcement": "BLOCK",
  "execution": "NOT_EXECUTED",
  "outcome": "denied_by_policy",
  "evidence_id": "ev-002",
  "release_id": "production-2026-08-31"
}
```

### UNKNOWN Decision (Fail-Closed)

```json
{
  "protocol_version": "1.0",
  "decision_id": "dec-unknown-001",
  "request_id": "req-003",
  "timestamp": "2026-09-01T12:00:00.050Z",
  "decision": "UNKNOWN",
  "stages": {
    "identity": {"result": "verified"},
    "policy": {"result": "unknown", "details": "Policy service timeout"},
    "authorization": {"result": "skipped"},
    "risk": {"result": "unknown"},
    "verification": {"result": "skipped"}
  },
  "enforcement": "BLOCK",
  "execution": "NOT_EXECUTED",
  "outcome": "fail_closed_unknown",
  "evidence_id": "ev-003",
  "release_id": "production-2026-08-31"
}
```

### ERROR Decision (Fail-Closed)

```json
{
  "protocol_version": "1.0",
  "decision_id": "dec-error-001",
  "request_id": "req-004",
  "timestamp": "2026-09-01T12:00:00.050Z",
  "decision": "ERROR",
  "stages": {
    "identity": {"result": "error", "details": "Identity service unavailable"},
    "policy": {"result": "skipped"},
    "authorization": {"result": "skipped"},
    "risk": {"result": "skipped"},
    "verification": {"result": "skipped"}
  },
  "enforcement": "BLOCK",
  "execution": "NOT_EXECUTED",
  "outcome": "system_error",
  "evidence_id": "ev-004",
  "release_id": "production-2026-08-31"
}
```

## Versioning

The protocol uses semantic versioning. Breaking changes increment the major version.

## Related Protocols

- [Action Protocol](./action-protocol.md)
- [Evidence Protocol](./evidence-protocol.md)
- [Verification Protocol](./verification-protocol.md)

---

*This is CAIN Decision Protocol v1.0*
*Part of CAIN Universal Action Infrastructure*
