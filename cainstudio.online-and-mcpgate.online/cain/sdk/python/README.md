# CAIN Python Client SDK

Installable Python package for interacting with CAIN Trust Fabric.

## Installation

```bash
pip install cain-client

# With cryptography for local signature verification:
pip install cain-client[crypto]
```

## Quick Start

```python
from cain_client import CAINClient

# Initialize client
client = CAINClient("https://cainstudio.online")

# Test a decision
result = client.test_decision(mode="allow")
print(result.decision, result.enforcement)

# Verify signature
if result.signature:
    valid = client.verify_signature_local(
        f"{result.test_id}:{result.decision}:{result.enforcement}:{result.timestamp}",
        result.signature
    )
    print(f"Signature valid: {valid}")
```

## All 5 Decision States

```python
from cain_client import CAINClient

client = CAINClient()

for mode in ["allow", "deny", "unknown", "error", "require_approval"]:
    result = client.test_decision(mode=mode)
    print(f"{mode}: {result.decision} -> {'EXECUTED' if result.executed else 'BLOCKED'}")
```

## API Reference

### CAINClient

- `test_decision(mode, action, resource)` - Test a decision
- `get_public_key()` - Get the public verification key
- `verify_signature(evidence_content, signature, key_id)` - Verify via server
- `verify_signature_local(evidence_content, signature)` - Verify locally
- `get_machine_manifest()` - Get machine manifest
- `get_health()` - Get health status
- `get_conformance()` - Get conformance results

## License

MIT
