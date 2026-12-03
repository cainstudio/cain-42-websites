# CAIN Trust Boundary - Infrastructure Reference

## What CAIN Is

**CAIN is an enforcement and evidence layer for consequential actions performed by autonomous software.**

CAIN is infrastructure. It is NOT:
- An AI service
- A monitoring dashboard
- A chatbot platform
- A service catalog

## Core Architecture

```
                    ANY AI AGENT
                          |
                          v
                    +------------+
                    |    CAIN    |
                    +------------+
                    |   DECIDE   | <-- Policy evaluation
                    +------------+
                    |  ENFORCE   | <-- Hard boundary
                    +------------+
                    |  EVIDENCE  | <-- Tamper-evident record
                    +------------+
                          |
            +-------------+-------------+
            |                           |
            v                           v
        ALLOWED                     DENIED
        Execute                     Block
```

## Protocol Interfaces

### HTTP/JSON (Universal)
```bash
# Decision Request
POST https://cainstudio.online/api/v1/decision
Authorization: Bearer <key>
Content-Type: application/json

{
  "actor": "agent-001",
  "action": "file.write",
  "resource": "s3://bucket/logs.txt",
  "context": {},
  "plan": "Write deployment logs",
  "requested_effect": "durable"
}

# Decision Response
{
  "decision": "ALLOW",
  "enforcement": "PERMIT",
  "evidence_id": "ev-abc123"
}
```

### MCP Transport
```json
{
  "server_name": "cain",
  "transport": "http",
  "endpoint": "https://cainstudio.online/mcp",
  "authentication": "required"
}
```

### Python SDK
```python
from cain import CAIN

client = CAIN(api_key="...")
result = client.decide(
    actor="agent-001",
    action="file.write",
    resource="s3://bucket/logs.txt"
)
if result.decision == "ALLOW":
    # Execute
else:
    # Block
```

## Decision Contract

### Decision States
| State | Meaning | Executor Action |
|-------|---------|-----------------|
| ALLOW | Permission granted | MAY execute |
| DENY | Permission denied | MUST NOT execute |
| REQUIRE_APPROVAL | Human required | MUST NOT execute |
| UNKNOWN | Cannot determine | MUST NOT execute |
| ERROR | System fault | MUST NOT execute |

### Decision Stages
1. IDENTITY_RESOLVED
2. POLICY_EVALUATED
3. AUTHORIZATION_EVALUATED
4. RISK_EVALUATED
5. PLAN_VERIFIED
6. DECISION_CREATED
7. ENFORCEMENT_APPLIED
8. EXECUTION_ATTEMPTED
9. EVIDENCE_SEALED

### Decision Response
```json
{
  "decision": "ALLOW",
  "stages": {
    "identity": "verified",
    "policy": "compliant",
    "authorization": "permitted",
    "risk": "low",
    "verification": "passed"
  },
  "enforcement": "PERMIT",
  "execution": "EXECUTED",
  "evidence_id": "ev-abc123",
  "release_id": "v1.0.0"
}
```

## Action Contract

### Action Request
```json
{
  "actor": "agent-001",
  "action": "file.write",
  "resource": "s3://bucket/logs.txt",
  "context": {
    "session": "sess-123",
    "task": "deployment"
  },
  "plan": "Write deployment logs to S3",
  "requested_effect": "durable"
}
```

### Action Fields
| Field | Required | Type | Description |
|-------|----------|------|-------------|
| actor | Yes | string | Identity proposing action |
| action | Yes | string | Action being proposed |
| resource | Yes | string | Target resource |
| context | No | object | Additional context |
| plan | No | string | Plan description |
| requested_effect | No | string | Intended effect |

## Evidence Contract

### Evidence Record
```json
{
  "evidence_id": "ev-abc123",
  "timestamp": "2026-09-01T12:00:00Z",
  "actor": "agent-001",
  "action": "file.write",
  "resource": "s3://bucket/logs.txt",
  "decision": "ALLOW",
  "enforcement": "PERMIT",
  "execution": "EXECUTED",
  "outcome": "success",
  "evidence_hash": "sha256:...",
  "release": "production-2026-08-31",
  "schema_version": "1.0"
}
```

## CLI Commands

### cain verify
```bash
cain verify https://cainstudio.online
```

### cain proof
```bash
cain proof
# Produces complete proof package
```

### cain explain
```bash
cain explain ev-abc123
# Returns decision explanation
```

### cain conformance
```bash
cain conformance
cain conformance --remote https://cainstudio.online
```

## Public Endpoints

| Endpoint | Purpose |
|----------|---------|
| `/.well-known/cain.json` | Discovery |
| `/api/v1/proof/test` | Synthetic test |
| `/api/v1/proof/evidence/{id}` | Evidence |
| `/api/v1/proof/integrity/{id}` | Verification |

## Security Invariants

- DENY never executes
- UNKNOWN never executes
- ERROR never executes
- Fail-open never occurs
- Cross-tenant isolation enforced

## Integration Patterns

### Protect a Tool (Python)
```python
from cain import protect

@protect(action="file.write", resource="s3://bucket/*")
def write_to_s3(data):
    # This only runs if CAIN ALLOWs
    s3.put_object(Bucket="bucket", Key="file", Body=data)
```

### Protect a Tool (HTTP)
```bash
# Wrap any HTTP call
curl -X POST https://cainstudio.online/api/v1/decision \
  -H "Authorization: Bearer $CAIN_KEY" \
  -d '{"actor":"my-agent","action":"http.get","resource":"https://api.example.com/data"}'

# If decision == ALLOW, proceed with actual request
```

## Limitations

1. Public proof does not expose internal topology
2. Policy logic remains private
3. Real-time availability not in public proof
4. Third-party dependency uptime not guaranteed
5. Evidence retention policies not exposed

---

*This is CAIN infrastructure documentation.*
