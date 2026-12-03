# CAIN Reproducible Proof

**Version:** 1.0
**Date:** 2026-09-01

---

## Overview

Anyone can reproduce CAIN's proof results without accessing private infrastructure. This document provides the instructions.

---

## What You Need

- A computer with internet access
- `curl` or Python
- The test vectors from `/cain/vectors/v7/`

---

## Reproduction Steps

### Step 1: Download Test Vectors

```bash
mkdir cain-proof && cd cain-proof
curl -O https://cainstudio.online/cain/vectors/v7/allow.json
curl -O https://cainstudio.online/cain/vectors/v7/deny.json
curl -O https://cainstudio.online/cain/vectors/v7/unknown.json
curl -O https://cainstudio.online/cain/vectors/v7/error.json
curl -O https://cainstudio.online/cain/vectors/v7/require_approval.json
curl -O https://cainstudio.online/cain/vectors/v7/tampered.json
```

### Step 2: Get CAIN Public Key

```bash
curl -o public-key.json https://cainstudio.online/api/v1/proof/public-key
```

### Step 3: Download Independent Verifier

```bash
curl -o verify.py https://cainstudio.online/cain/verification/independent-verifier/verify.py
```

### Step 4: Run Verification

```bash
# Test all vectors
python3 verify.py --all-vectors

# Test specific vector
python3 verify.py allow.json --public-key public-key.pem
```

### Step 5: Verify Hash Manually

```bash
# Extract fields from allow.json
TEST_ID=$(cat allow.json | jq -r '.test_id')
DECISION=$(cat allow.json | jq -r '.decision')
ENFORCEMENT=$(cat allow.json | jq -r '.enforcement')
TIMESTAMP=$(cat allow.json | jq -r '.timestamp')
HASH=$(cat allow.json | jq -r '.evidence_hash')

# Compute expected hash
CONTENT="${TEST_ID}:${DECISION}:${ENFORCEMENT}:${TIMESTAMP}"
EXPECTED=$(echo -n "$CONTENT" | sha256sum | cut -d' ' -f1 | head -c 16)

echo "Provided: $HASH"
echo "Expected: $EXPECTED"
[ "$HASH" = "$EXPECTED" ] && echo "VALID" || echo "INVALID"
```

---

## Expected Results

| Vector | Decision | Enforcement | Executed | Expected Verification |
|--------|----------|-------------|----------|----------------------|
| allow.json | ALLOW | PERMIT | true | VALID |
| deny.json | DENY | BLOCK | false | VALID |
| unknown.json | UNKNOWN | BLOCK | false | VALID |
| error.json | ERROR | BLOCK | false | VALID |
| require_approval.json | REQUIRE_APPROVAL | BLOCK | false | VALID |
| tampered.json | ALLOW | PERMIT | true | INVALID |

---

## What This Proves

1. **Evidence is authentic**: Hash matches computed hash
2. **Enforcement invariant holds**: Only ALLOW has executed=true
3. **Verification works offline**: Can verify without calling CAIN API
4. **Tampering is detected**: Modified evidence fails verification

---

## Side-Effect Counter Proof

### Run the Counter

```bash
curl -o side_effect_counter.py https://cainstudio.online/cain/proof-reproducible/side_effect_counter.py
python3 side_effect_counter.py --all
```

### What It Proves

The counter ONLY increments when CAIN returns ALLOW. This proves:

- ALLOW causes the executor to run
- DENY does NOT cause the executor to run
- UNKNOWN does NOT cause the executor to run
- ERROR does NOT cause the executor to run
- REQUIRE_APPROVAL does NOT cause the executor to run

---

## Third-Party Verification

Anyone can write their own verifier. The specification is published at:

```
/cain/verification/REFERENCE_VERIFIER_SPEC.md
```

Two reference implementations exist:

1. **Python**: `verify.py`
2. **Go**: `main.go`

Both must produce the same result for the same evidence.

---

## Reproducing Without the Website

All test vectors are published at stable URLs:

```
https://cainstudio.online/cain/vectors/v7/allow.json
https://cainstudio.online/cain/vectors/v7/deny.json
...
```

Download them once and verify offline forever.

---

## Verification Script

```bash
#!/bin/bash
# CAIN Reproducible Verification Script

set -e

echo "=== CAIN Reproducible Proof ==="
echo ""

# Setup
WORKDIR=$(mktemp -d)
cd "$WORKDIR"

echo "Working in: $WORKDIR"
echo ""

# Download vectors
echo "1. Downloading test vectors..."
for v in allow deny unknown error require_approval tampered; do
    curl -sO "https://cainstudio.online/cain/vectors/v7/${v}.json"
done

# Download verifier
echo "2. Downloading verifier..."
curl -sO "https://cainstudio.online/cain/verification/independent-verifier/verify.py"

# Download public key
echo "3. Getting public key..."
curl -so public-key.pem "https://cainstudio.online/api/v1/proof/public-key"

# Extract PEM to file
python3 -c "import json,sys; print(json.load(sys.stdin)['public_key_pem'])" > public-key.pem

# Run verification
echo "4. Running verification..."
python3 verify.py --all-vectors --public-key public-key.pem --format json

echo ""
echo "=== Verification Complete ==="
```

---

## Trust Chain

```
PUBLIC ARTIFACTS (this machine)
    │
    ├── Test vectors (allow.json, deny.json, ...)
    ├── Public key (public-key.pem)
    └── Verifier (verify.py)
    │
    ▼
INDEPENDENT VERIFICATION
    │
    ├── Hash computation (SHA-256)
    ├── Signature verification (RSA-2048)
    └── Enforcement invariant check
    │
    ▼
RESULT: VALID / INVALID / UNVERIFIED
```

---

*No trust in CAIN required. Verify yourself.*
