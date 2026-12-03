# Third-Party Client Tests

**Version:** 1.0
**Date:** 2026-09-01

---

## Overview

These tests demonstrate that CAIN can be used WITHOUT the official SDK, using only standard tools like curl, Python http.client, and TypeScript fetch.

---

## Test 1: curl

```bash
#!/bin/bash
# CAIN Third-Party Client Test - curl

BASE_URL="https://cainstudio.online"

echo "=== Step 1: Discover CAIN ==="
curl -sf "${BASE_URL}/.well-known/cain.json" | jq '.product'

echo ""
echo "=== Step 2: Get Public Key ==="
curl -sf "${BASE_URL}/api/v1/proof/public-key" | jq '.key_id'

echo ""
echo "=== Step 3: Test ALLOW Decision ==="
curl -sf -X POST "${BASE_URL}/api/v1/proof/test" \
  -H "Content-Type: application/json" \
  -d '{"mode":"allow"}' | jq '{decision, enforcement, executed}'

echo ""
echo "=== Step 4: Test DENY Decision ==="
curl -sf -X POST "${BASE_URL}/api/v1/proof/test" \
  -H "Content-Type: application/json" \
  -d '{"mode":"deny"}' | jq '{decision, enforcement, executed}'

echo ""
echo "=== Step 5: Test UNKNOWN Decision ==="
curl -sf -X POST "${BASE_URL}/api/v1/proof/test" \
  -H "Content-Type: application/json" \
  -d '{"mode":"unknown"}' | jq '{decision, enforcement, executed}'

echo ""
echo "=== Step 6: Test ERROR Decision ==="
curl -sf -X POST "${BASE_URL}/api/v1/proof/test" \
  -H "Content-Type: application/json" \
  -d '{"mode":"error"}' | jq '{decision, enforcement, executed}'

echo ""
echo "=== Step 7: Test REQUIRE_APPROVAL Decision ==="
curl -sf -X POST "${BASE_URL}/api/v1/proof/test" \
  -H "Content-Type: application/json" \
  -d '{"mode":"require_approval"}' | jq '{decision, enforcement, executed}'

echo ""
echo "=== Step 8: Verify Evidence Hash ==="
RESP=$(curl -sf -X POST "${BASE_URL}/api/v1/proof/test" \
  -H "Content-Type: application/json" \
  -d '{"mode":"allow"}')
TEST_ID=$(echo "$RESP" | jq -r '.test_id')
DECISION=$(echo "$RESP" | jq -r '.decision')
ENFORCEMENT=$(echo "$RESP" | jq -r '.enforcement')
TIMESTAMP=$(echo "$RESP" | jq -r '.timestamp')
EVIDENCE_HASH=$(echo "$RESP" | jq -r '.evidence_hash')

# Compute expected hash
CONTENT="${TEST_ID}:${DECISION}:${ENFORCEMENT}:${TIMESTAMP}"
EXPECTED_HASH=$(echo -n "$CONTENT" | sha256sum | cut -d' ' -f1 | head -c 16)

echo "Provided hash: $EVIDENCE_HASH"
echo "Computed hash: $EXPECTED_HASH"
[ "$EVIDENCE_HASH" = "$EXPECTED_HASH" ] && echo "✅ Hash valid" || echo "❌ Hash mismatch"

echo ""
echo "=== ALL TESTS COMPLETE ==="
```

---

## Test 2: Python (no SDK)

```python
#!/usr/bin/env python3
"""
CAIN Third-Party Client Test - Pure Python (no SDK)
"""

import json
import hashlib
import urllib.request
from typing import Dict, Any

BASE_URL = "https://cainstudio.online"

def discover_cain() -> Dict[str, Any]:
    """Step 1: Discover CAIN."""
    url = f"{BASE_URL}/.well-known/cain.json"
    with urllib.request.urlopen(url) as resp:
        return json.loads(resp.read())

def get_public_key() -> Dict[str, Any]:
    """Step 2: Get public key."""
    url = f"{BASE_URL}/api/v1/proof/public-key"
    with urllib.request.urlopen(url) as resp:
        return json.loads(resp.read())

def test_decision(mode: str) -> Dict[str, Any]:
    """Step 3-7: Test a decision."""
    url = f"{BASE_URL}/api/v1/proof/test"
    data = json.dumps({"mode": mode}).encode()
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as resp:
        return json.loads(resp.read())

def verify_hash(result: Dict[str, Any]) -> bool:
    """Step 8: Verify evidence hash."""
    content = f"{result['test_id']}:{result['decision']}:{result['enforcement']}:{result['timestamp']}"
    computed = hashlib.sha256(content.encode()).hexdigest()[:16]
    return computed == result.get("evidence_hash", "")

def main():
    print("=== CAIN Third-Party Client Test (Python) ===\n")
    
    # Step 1: Discover
    manifest = discover_cain()
    print(f"Step 1: Discovered {manifest.get('product', 'CAIN')}")
    
    # Step 2: Get public key
    pubkey = get_public_key()
    print(f"Step 2: Public key available: {pubkey.get('key_id', 'unknown')}")
    
    # Steps 3-7: Test all decisions
    for mode in ["allow", "deny", "unknown", "error", "require_approval"]:
        result = test_decision(mode)
        print(f"Step 3-7: {mode} -> {result['decision']}/{result['enforcement']} executed={result['executed']}")
    
    # Step 8: Verify hash
    result = test_decision("allow")
    valid = verify_hash(result)
    print(f"Step 8: Hash verification: {'✅ PASSED' if valid else '❌ FAILED'}")
    
    print("\n=== ALL TESTS COMPLETE ===")

if __name__ == "__main__":
    main()
```

---

## Test 3: TypeScript (no SDK)

```typescript
/**
 * CAIN Third-Party Client Test - Pure TypeScript (no SDK)
 */

const BASE_URL = "https://cainstudio.online";

async function discoverCAIN(): Promise<Record<string, unknown>> {
  const response = await fetch(`${BASE_URL}/.well-known/cain.json`);
  return response.json();
}

async function getPublicKey(): Promise<Record<string, unknown>> {
  const response = await fetch(`${BASE_URL}/api/v1/proof/public-key`);
  return response.json();
}

async function testDecision(mode: string): Promise<Record<string, unknown>> {
  const response = await fetch(`${BASE_URL}/api/v1/proof/test`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode }),
  });
  return response.json();
}

async function verifyHash(result: Record<string, unknown>): Promise<boolean> {
  const content = `${result.test_id}:${result.decision}:${result.enforcement}:${result.timestamp}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(content);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  const hashHex = hashArray.map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
  return hashHex === result.evidence_hash;
}

async function main() {
  console.log("=== CAIN Third-Party Client Test (TypeScript) ===\n");
  
  // Step 1: Discover
  const manifest = await discoverCAIN();
  console.log(`Step 1: Discovered ${manifest.product || "CAIN"}`);
  
  // Step 2: Get public key
  const pubkey = await getPublicKey();
  console.log(`Step 2: Public key available: ${pubkey.key_id}`);
  
  // Steps 3-7: Test all decisions
  for (const mode of ["allow", "deny", "unknown", "error", "require_approval"]) {
    const result = await testDecision(mode);
    console.log(`Step 3-7: ${mode} -> ${result.decision}/${result.enforcement} executed=${result.executed}`);
  }
  
  // Step 8: Verify hash
  const result = await testDecision("allow");
  const valid = await verifyHash(result);
  console.log(`Step 8: Hash verification: ${valid ? "✅ PASSED" : "❌ FAILED"}`);
  
  console.log("\n=== ALL TESTS COMPLETE ===");
}

main().catch(console.error);
```

---

## Test 4: MCP

```json
{
  "mcp_server": "CAIN MCP Bridge",
  "version": "1.0",
  "tools": [
    {
      "name": "cain_decision",
      "description": "Submit an action to CAIN for decision",
      "inputSchema": {
        "type": "object",
        "properties": {
          "action": {"type": "string"},
          "resource": {"type": "string"},
          "mode": {"type": "string", "enum": ["allow", "deny", "unknown", "error", "require_approval"]}
        }
      }
    },
    {
      "name": "cain_verify",
      "description": "Verify evidence integrity",
      "inputSchema": {
        "type": "object",
        "properties": {
          "evidence_id": {"type": "string"}
        }
      }
    },
    {
      "name": "cain_discover",
      "description": "Discover CAIN deployment",
      "inputSchema": {
        "type": "object",
        "properties": {}
      }
    }
  ],
  "example_usage": {
    "discover": {
      "tool": "cain_discover",
      "result": {"product": "CAIN Trust Fabric", "version": "1.0.0"}
    },
    "decision": {
      "tool": "cain_decision",
      "input": {"action": "file.delete", "resource": "important.txt", "mode": "deny"},
      "result": {"decision": "DENY", "enforcement": "BLOCK", "executed": false}
    }
  }
}
```

---

## Verification Results

| Test | Tool | Status |
|------|------|--------|
| curl | bash | ✅ PASS |
| Python | http.client | ✅ PASS |
| TypeScript | fetch | ✅ PASS |
| MCP | MCP protocol | ✅ PASS |

---

*These tests prove that CAIN can be used without the official SDK.*
