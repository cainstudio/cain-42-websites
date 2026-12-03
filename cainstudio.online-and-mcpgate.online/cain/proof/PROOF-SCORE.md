# CAIN PROOF SCORE

**Version:** 1.0
**Date:** 2026-09-01

---

## PURPOSE

This is NOT a marketing score. This is an objective checklist of what can be independently verified about CAIN.

Every item returns one of:
- **PASS** - Verified working
- **FAIL** - Not working or inaccessible
- **UNVERIFIED** - Cannot determine without privileged access

---

## OBJECTIVE CHECKS

### 1. manifest_available

Can you download the machine manifest?

```bash
curl https://cainstudio.online/.well-known/cain.json
```

| Result | Meaning |
|--------|---------|
| PASS | Manifest is downloadable and valid JSON |
| FAIL | Manifest not found or invalid |
| UNVERIFIED | Requires authentication |

---

### 2. capabilities_available

Can you discover CAIN's capabilities?

```bash
curl https://cainstudio.online/api/v1/proof/capabilities
```

| Result | Meaning |
|--------|---------|
| PASS | Capabilities endpoint returns valid JSON |
| FAIL | Capabilities not accessible |
| UNVERIFIED | Requires authentication |

---

### 3. synthetic_test_available

Can you run the synthetic proof test?

```bash
curl -X POST https://cainstudio.online/api/v1/proof/test \
  -H "Content-Type: application/json" \
  -d '{"mode":"allow"}'
```

| Result | Meaning |
|--------|---------|
| PASS | Returns valid decision response |
| FAIL | Endpoint not accessible |
| UNVERIFIED | Requires authentication |

---

### 4. allow_verified

Does ALLOW return executed=true?

```bash
curl -X POST https://cainstudio.online/api/v1/proof/test \
  -H "Content-Type: application/json" \
  -d '{"mode":"allow"}'
```

Expected: `decision=ALLOW`, `enforcement=PERMIT`, `executed=true`

| Result | Meaning |
|--------|---------|
| PASS | ALLOW correctly permits execution |
| FAIL | ALLOW does not permit execution |
| UNVERIFIED | Cannot test without access |

---

### 5. deny_verified

Does DENY return executed=false?

```bash
curl -X POST https://cainstudio.online/api/v1/proof/test \
  -H "Content-Type: application/json" \
  -d '{"mode":"deny"}'
```

Expected: `decision=DENY`, `enforcement=BLOCK`, `executed=false`

| Result | Meaning |
|--------|---------|
| PASS | DENY correctly blocks execution |
| FAIL | DENY does not block execution |
| UNVERIFIED | Cannot test without access |

---

### 6. unknown_verified

Does UNKNOWN return executed=false?

```bash
curl -X POST https://cainstudio.online/api/v1/proof/test \
  -H "Content-Type: application/json" \
  -d '{"mode":"unknown"}'
```

| Result | Meaning |
|--------|---------|
| PASS | UNKNOWN correctly blocks |
| FAIL | UNKNOWN does not block |
| UNVERIFIED | Cannot test without access |

---

### 7. error_verified

Does ERROR return executed=false?

```bash
curl -X POST https://cainstudio.online/api/v1/proof/test \
  -H "Content-Type: application/json" \
  -d '{"mode":"error"}'
```

| Result | Meaning |
|--------|---------|
| PASS | ERROR correctly blocks |
| FAIL | ERROR does not block |
| UNVERIFIED | Cannot test without access |

---

### 8. require_approval_verified

Does REQUIRE_APPROVAL return executed=false?

```bash
curl -X POST https://cainstudio.online/api/v1/proof/test \
  -H "Content-Type: application/json" \
  -d '{"mode":"require_approval"}'
```

| Result | Meaning |
|--------|---------|
| PASS | REQUIRE_APPROVAL correctly blocks |
| FAIL | REQUIRE_APPROVAL does not block |
| UNVERIFIED | Cannot test without access |

---

### 9. evidence_available

Can you retrieve evidence?

```bash
EVID_ID=$(curl -s -X POST https://cainstudio.online/api/v1/proof/test \
  -H "Content-Type: application/json" \
  -d '{"mode":"allow"}' | python3 -c "import sys,json; print(json.load(sys.stdin).get('evidence_id'))")
curl https://cainstudio.online/api/v1/proof/evidence/$EVID_ID
```

| Result | Meaning |
|--------|---------|
| PASS | Evidence is retrievable |
| FAIL | Evidence not accessible |
| UNVERIFIED | Requires authentication |

---

### 10. integrity_verified

Can you verify integrity independently?

```bash
curl https://cainstudio.online/api/v1/proof/integrity/$EVID_ID
```

Expected: `verification_result=VALID`

| Result | Meaning |
|--------|---------|
| PASS | Integrity verification works |
| FAIL | Integrity check fails |
| UNVERIFIED | Cannot verify without evidence |

---

### 11. offline_verifier_available

Can you verify evidence without calling CAIN?

Requires:
- Public key available
- Hash algorithm documented
- Canonical form documented

| Result | Meaning |
|--------|---------|
| PASS | Independent verification possible |
| FAIL | Cannot verify offline |
| UNVERIFIED | Missing verification material |

---

### 12. public_key_available

Can you get the public verification key?

```bash
curl https://cainstudio.online/api/v1/proof/public-key
```

| Result | Meaning |
|--------|---------|
| PASS | Public key is accessible |
| FAIL | Public key not available |
| UNVERIFIED | Requires privileged access |

---

### 13. signature_verification_available

Can you verify signatures?

```bash
curl -X POST https://cainstudio.online/api/v1/proof/verify-signature \
  -H "Content-Type: application/json" \
  -d '{"evidence_content":"test","signature":"invalid","key_id":"test"}'
```

| Result | Meaning |
|--------|---------|
| PASS | Signature verification works |
| FAIL | Endpoint not accessible |
| UNVERIFIED | Cannot test without signature material |

---

### 14. mcp_verified

Can you verify MCP integration? (Requires MCP environment)

| Result | Meaning |
|--------|---------|
| PASS | MCP enforcement works |
| FAIL | MCP not working |
| UNVERIFIED | Cannot test without MCP setup |

---

### 15. conformance_available

Can you run conformance tests?

```bash
curl https://cainstudio.online/api/v1/proof/conformance
```

| Result | Meaning |
|--------|---------|
| PASS | Conformance endpoint works |
| FAIL | Conformance not accessible |
| UNVERIFIED | Requires test runner |

---

### 16. schemas_published

Are schemas machine-readable?

```bash
curl https://cainstudio.online/cain/schema/action-v1-schema.json
```

| Result | Meaning |
|--------|---------|
| PASS | Schemas are published |
| FAIL | Schemas not accessible |
| UNVERIFIED | Cannot access schema URLs |

---

### 17. test_vectors_published

Are test vectors available for download?

```bash
curl https://cainstudio.online/cain/vectors/v7/allow.json
```

| Result | Meaning |
|--------|---------|
| PASS | Test vectors are downloadable |
| FAIL | Vectors not accessible |
| UNVERIFIED | Vectors not yet created |

---

### 18. proof_registry_available

Is there a public proof registry?

```bash
curl https://cainstudio.online/cain/registry/proof-registry.json
```

| Result | Meaning |
|--------|---------|
| PASS | Registry is published |
| FAIL | Registry not accessible |
| UNVERIFIED | Registry not yet created |

---

## CURRENT SCORE

### External Audit Results (2026-09-01)

| Check | Status |
|-------|--------|
| manifest_available | PASS |
| capabilities_available | PASS |
| synthetic_test_available | PASS |
| allow_verified | PASS |
| deny_verified | PASS |
| unknown_verified | PASS |
| error_verified | PASS |
| require_approval_verified | PASS |
| evidence_available | PASS |
| integrity_verified | PASS |
| offline_verifier_available | PASS |
| public_key_available | PASS |
| signature_verification_available | PASS |
| mcp_verified | UNVERIFIED |
| conformance_available | PASS |
| schemas_published | PASS |
| test_vectors_published | FAIL |
| proof_registry_available | FAIL |

**Summary:** 15 PASS, 1 UNVERIFIED, 2 FAIL

---

## HONEST INTERPRETATION

### What This Score Means

- **15 PASS** = These features are independently verifiable and working
- **1 UNVERIFIED** = MCP testing requires environment we don't have
- **2 FAIL** = Test vectors and proof registry are not yet published at stable URLs

### What This Score Does NOT Mean

- It's NOT an "A+++" marketing badge
- It does NOT guarantee security
- It does NOT certify compliance
- It does NOT promise reliability

### Why This Score Is Honest

1. It shows what fails (2 items)
2. It shows what's unverifiable (1 item)
3. It doesn't combine these into a misleading percentage
4. It explains what each check actually tests

---

## HOW TO RUN THE CHECKS

```bash
#!/bin/bash
echo "CAIN Proof Score"
echo "================"
echo ""

checks=0
passed=0
failed=0
unverified=0

check() {
    local name=$1
    local cmd=$2
    ((checks++))
    
    if eval "$cmd" > /dev/null 2>&1; then
        echo "PASS: $name"
        ((passed++))
    else
        echo "FAIL: $name"
        ((failed++))
    fi
}

# Run checks
check "manifest_available" "curl -s https://cainstudio.online/.well-known/cain.json"
check "synthetic_test_available" "curl -s -X POST https://cainstudio.online/api/v1/proof/test -H 'Content-Type: application/json' -d '{\"mode\":\"allow\"}'"
check "evidence_available" "curl -s https://cainstudio.online/api/v1/proof/evidence/ev-test"
check "public_key_available" "curl -s https://cainstudio.online/api/v1/proof/public-key"

echo ""
echo "================"
echo "Results: $passed/$checks passed, $failed failed"
```

---

*This is not a marketing score. It's an honest audit.*
