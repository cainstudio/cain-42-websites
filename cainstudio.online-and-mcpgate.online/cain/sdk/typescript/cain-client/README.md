# CAIN TypeScript Client SDK

Installable TypeScript/JavaScript package for interacting with CAIN Trust Fabric.

## Installation

```bash
npm install @cain-sdk/client
```

## Quick Start

```typescript
import { CAINClient } from '@cain-sdk/client';

const client = new CAINClient('https://cainstudio.online');

async function main() {
  // Test a decision
  const result = await client.testDecision('allow');
  console.log(result.decision, result.enforcement);

  // Verify signature
  if (result.signature) {
    const valid = await client.verifySignature(
      `${result.test_id}:${result.decision}:${result.enforcement}:${result.timestamp}`,
      result.signature,
      result.signing_key_id!
    );
    console.log(`Signature valid: ${valid}`);
  }
}

main();
```

## All 5 Decision States

```typescript
import { CAINClient, DecisionMode } from '@cain-sdk/client';

const client = new CAINClient();

const modes: DecisionMode[] = ['allow', 'deny', 'unknown', 'error', 'require_approval'];

for (const mode of modes) {
  const result = await client.testDecision(mode);
  console.log(`${mode}: ${result.decision} -> ${result.executed ? 'EXECUTED' : 'BLOCKED'}`);
}
```

## API Reference

### CAINClient

| Method | Description |
|--------|-------------|
| `testDecision(mode, action, resource)` | Test a decision |
| `getPublicKey()` | Get the public verification key |
| `verifySignature(evidenceContent, signature, keyId)` | Verify via server |
| `getMachineManifest()` | Get machine manifest |
| `getHealth()` | Get health status |
| `getConformance()` | Get conformance results |
| `getEvidence(evidenceId)` | Get evidence by ID |
| `verifyIntegrity(evidenceId)` | Verify evidence integrity |

## License

MIT
