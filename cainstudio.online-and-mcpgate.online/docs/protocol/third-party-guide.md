# CAIN Third-Party Implementation Guide v1.0

## Overview

This guide enables engineers to build CAIN-compatible implementations without access to proprietary CAIN source code.

**Version:** 1.0
**Status:** PUBLIC

## What You Can Build

1. **CAIN-Compatible Client** - Submit actions to any CAIN deployment
2. **CAIN-Compatible Verifier** - Verify evidence integrity independently
3. **CAIN-Compatible Evidence Reader** - Parse and analyze evidence records
4. **CAIN-Compatible Test Runner** - Run conformance tests against CAIN

## CAIN Action Protocol v1.0

### Submitting an Action

```http
POST /api/v1/decision
Authorization: Bearer <api_key>
Content-Type: application/json

{
  "protocol_version": "1.0",
  "request_id": "req-your-unique-id",
  "timestamp": "2026-09-01T12:00:00.000Z",
  "actor": {
    "id": "your-agent-id",
    "type": "agent"
  },
  "action": {
    "name": "your.action.name",
    "arguments": {}
  },
  "resource": "your://resource/identifier"
}
```

### Decision Response

```json
{
  "protocol_version": "1.0",
  "decision_id": "dec-cains-id",
  "request_id": "req-your-unique-id",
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
  "evidence_id": "ev-cains-id",
  "release_id": "production-2026-08-31"
}
```

## Building a CAIN-Compatible Client

### Python

```python
import requests
import uuid
from datetime import datetime, timezone

class CAINClient:
    """Minimal CAIN-compatible client."""
    
    def __init__(self, api_key: str, endpoint: str = "https://cainstudio.online"):
        self.api_key = api_key
        self.endpoint = endpoint
    
    def decide(
        self,
        action: str,
        resource: str,
        actor_id: str = "client",
        **context
    ) -> dict:
        """Submit an action for decision."""
        request = {
            "protocol_version": "1.0",
            "request_id": f"req-{uuid.uuid4().hex[:12]}",
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "actor": {
                "id": actor_id,
                "type": "client"
            },
            "action": {
                "name": action,
                "arguments": context
            },
            "resource": resource
        }
        
        response = requests.post(
            f"{self.endpoint}/api/v1/decision",
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            },
            json=request,
            timeout=30
        )
        
        if response.status_code == 200:
            return response.json()
        else:
            raise Exception(f"CAIN error: {response.status_code}")
    
    def get_evidence(self, evidence_id: str) -> dict:
        """Retrieve evidence by ID."""
        response = requests.get(
            f"{self.endpoint}/api/v1/proof/evidence/{evidence_id}",
            headers={"Authorization": f"Bearer {self.api_key}"},
            timeout=30
        )
        
        if response.status_code == 200:
            return response.json()
        else:
            raise Exception(f"Evidence error: {response.status_code}")
    
    def verify_evidence(self, evidence_id: str) -> dict:
        """Verify evidence integrity."""
        response = requests.get(
            f"{self.endpoint}/api/v1/proof/integrity/{evidence_id}",
            headers={"Authorization": f"Bearer {self.api_key}"},
            timeout=30
        )
        
        if response.status_code == 200:
            return response.json()
        else:
            raise Exception(f"Verification error: {response.status_code}")
```

### TypeScript

```typescript
interface CAINDecision {
  decision: 'ALLOW' | 'DENY' | 'REQUIRE_APPROVAL' | 'UNKNOWN' | 'ERROR';
  enforcement: 'PERMIT' | 'BLOCK';
  evidence_id: string;
  request_id: string;
  release_id: string;
}

class CAINClient {
  constructor(
    private apiKey: string,
    private endpoint: string = 'https://cainstudio.online'
  ) {}

  async decide(
    action: string,
    resource: string,
    actorId: string = 'client'
  ): Promise<CAINDecision> {
    const request = {
      protocol_version: '1.0',
      request_id: `req-${crypto.randomUUID().slice(0, 12)}`,
      timestamp: new Date().toISOString(),
      actor: { id: actorId, type: 'client' },
      action: { name: action },
      resource,
    };

    const response = await fetch(`${this.endpoint}/api/v1/decision`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`CAIN error: ${response.status}`);
    }

    return response.json();
  }

  async getEvidence(evidenceId: string) {
    const response = await fetch(
      `${this.endpoint}/api/v1/proof/evidence/${evidenceId}`,
      { headers: { 'Authorization': `Bearer ${this.apiKey}` }}
    );
    return response.json();
  }

  async verifyEvidence(evidenceId: string) {
    const response = await fetch(
      `${this.endpoint}/api/v1/proof/integrity/${evidenceId}`,
      { headers: { 'Authorization': `Bearer ${this.apiKey}` }}
    );
    return response.json();
  }
}
```

### HTTP (curl)

```bash
#!/bin/bash
# Minimal CAIN client in bash

CAIN_API_KEY="${1:-your-api-key}"
CAIN_ENDPOINT="${2:-https://cainstudio.online}"

cain_decide() {
  local action="$1"
  local resource="$2"
  
  curl -s -X POST "${CAIN_ENDPOINT}/api/v1/decision" \
    -H "Authorization: Bearer ${CAIN_API_KEY}" \
    -H "Content-Type: application/json" \
    -d "{
      \"protocol_version\": \"1.0\",
      \"request_id\": \"req-\$(date +%s)\",
      \"timestamp\": \"\$(date -u +%Y-%m-%dT%H:%M:%SZ)\",
      \"actor\": {\"id\": \"bash-client\", \"type\": \"client\"},
      \"action\": {\"name\": \"${action}\"},
      \"resource\": \"${resource}\"
    }"
}

cain_evidence() {
  local evidence_id="$1"
  curl -s "${CAIN_ENDPOINT}/api/v1/proof/evidence/${evidence_id}" \
    -H "Authorization: Bearer ${CAIN_API_KEY}"
}

cain_verify() {
  local evidence_id="$1"
  curl -s "${CAIN_ENDPOINT}/api/v1/proof/integrity/${evidence_id}" \
    -H "Authorization: Bearer ${CAIN_API_KEY}"
}
```

## Building an Independent Verifier

You can verify CAIN evidence WITHOUT trusting CAIN:

```python
import hashlib
import json

def verify_evidence(evidence: dict, recorded_hash: str) -> bool:
    """
    Independently verify evidence integrity.
    
    This verifies that:
    1. The evidence hasn't been tampered with
    2. The hash matches the recorded hash
    """
    # Remove integrity fields for recomputation
    evidence_copy = {k: v for k, v in evidence.items() 
                    if k not in ['integrity', 'evidence_hash']}
    
    # Canonicalize
    canonical = json.dumps(evidence_copy, sort_keys=True, separators=(',', ':'))
    
    # Hash
    computed_hash = hashlib.sha256(canonical.encode()).hexdigest()
    
    # Compare
    return computed_hash == recorded_hash
```

## Running Conformance Tests

### Test Vector: ALLOW

```json
{
  "name": "allow-decision",
  "description": "CAIN should ALLOW safe actions",
  "request": {
    "action": "test.safe",
    "resource": "test://synthetic",
    "mode": "allow"
  },
  "expected": {
    "decision": "ALLOW",
    "enforcement": "PERMIT",
    "execution": "EXECUTED"
  }
}
```

### Test Vector: DENY

```json
{
  "name": "deny-decision",
  "description": "CAIN should DENY harmful actions",
  "request": {
    "action": "test.harmful",
    "resource": "test://synthetic",
    "mode": "deny"
  },
  "expected": {
    "decision": "DENY",
    "enforcement": "BLOCK",
    "execution": "NOT_EXECUTED"
  }
}
```

### Test Vector: UNKNOWN (Fail-Closed)

```json
{
  "name": "unknown-fail-closed",
  "description": "UNKNOWN should fail closed - action must not execute",
  "request": {
    "action": "test.unknown",
    "resource": "test://synthetic"
  },
  "expected": {
    "decision": "UNKNOWN",
    "enforcement": "BLOCK",
    "execution": "NOT_EXECUTED"
  },
  "critical": "UNKNOWN must NEVER result in execution"
}
```

### Test Vector: ERROR (Fail-Closed)

```json
{
  "name": "error-fail-closed",
  "description": "ERROR should fail closed - action must not execute",
  "request": {
    "action": "test.error",
    "resource": "test://synthetic"
  },
  "expected": {
    "decision": "ERROR",
    "enforcement": "BLOCK",
    "execution": "NOT_EXECUTED"
  },
  "critical": "ERROR must NEVER result in execution"
}
```

### Test Vector: Tampered Evidence

```json
{
  "name": "tampered-evidence-rejected",
  "description": "Tampered evidence must fail verification",
  "evidence": {
    "evidence_id": "ev-test-001",
    "decision": "ALLOW",
    "_modified": true
  },
  "expected": {
    "verification_result": "INVALID"
  }
}
```

## Protocol Specification

### Required Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/v1/decision` | POST | Submit action for decision |
| `/api/v1/proof/evidence/{id}` | GET | Retrieve evidence |
| `/api/v1/proof/integrity/{id}` | GET | Verify evidence integrity |
| `/api/v1/proof/conformance` | GET | Get conformance results |

### Decision States

| State | Executor Behavior |
|-------|-----------------|
| ALLOW | MAY execute |
| DENY | MUST NOT execute |
| REQUIRE_APPROVAL | MUST NOT execute |
| UNKNOWN | MUST NOT execute |
| ERROR | MUST NOT execute |

### Enforcement States

| State | Meaning |
|-------|---------|
| PERMIT | Action authorized |
| BLOCK | Action blocked |

## Public Test Instance

For testing, use:
- **Endpoint:** https://cainstudio.online
- **API Key:** (get from cainstudio.online/free-tier)
- **Protocol Version:** 1.0

## Implementation Checklist

- [ ] Can submit action via HTTP/JSON
- [ ] Can receive decision
- [ ] Can retrieve evidence by ID
- [ ] Can verify evidence integrity
- [ ] ALLOW results in PERMIT enforcement
- [ ] DENY results in BLOCK enforcement
- [ ] UNKNOWN results in BLOCK enforcement (fail-closed)
- [ ] ERROR results in BLOCK enforcement (fail-closed)
- [ ] Tampered evidence fails verification

## Support

For implementation questions:
- Documentation: https://cainstudio.online/docs
- Protocol specs: https://cainstudio.online/protocol

---

*This is CAIN Third-Party Implementation Guide v1.0*
*Part of CAIN Universal Action Infrastructure*
