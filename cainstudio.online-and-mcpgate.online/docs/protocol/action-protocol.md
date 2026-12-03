# CAIN Action Protocol v1.0

## Overview

The CAIN Action Protocol defines the machine-readable representation of an intended consequential action submitted to CAIN for evaluation.

**Version:** 1.0
**Content-Type:** application/json
**Schema URI:** https://cainstudio.online/protocol/action/v1/schema

## Purpose

Any autonomous software can submit an action to CAIN for decision. The action protocol provides a stable, versioned representation that:

1. Identifies WHO is acting (actor, identity)
2. Specifies WHAT action is proposed (action, resource, tool, arguments)
3. Provides WHY the action is needed (plan, context)
4. Indicates the REQUESTED EFFECT (requested_effect)
5. Includes METADATA for evaluation (risk_metadata, authorization_context)

## Action Request Schema

```json
{
  "protocol_version": "1.0",
  "request_id": "req-abc123",
  "timestamp": "2026-09-01T12:00:00.000Z",
  
  "actor": {
    "id": "agent-001",
    "type": "agent",
    "identity": "did:example:agent-001",
    "metadata": {}
  },
  
  "action": {
    "name": "file.write",
    "namespace": "filesystem",
    "arguments": {
      "path": "/data/output.txt",
      "content": "..."
    }
  },
  
  "resource": "file:///data/output.txt",
  
  "requested_effect": "durable",
  
  "context": {
    "session_id": "sess-xyz",
    "task_id": "task-123",
    "workflow_id": "wf-456",
    "source": "agent-runtime"
  },
  
  "plan": "Write deployment logs to persistent storage for audit trail",
  
  "tool": {
    "name": "s3-put-object",
    "type": "aws-s3",
    "endpoint": "https://s3.amazonaws.com"
  },
  
  "risk_metadata": {
    "data_classification": "internal",
    "blast_radius": "limited",
    "reversibility": "partial"
  },
  
  "authorization_context": {
    "tenant_id": "tenant-abc",
    "workspace_id": "ws-123",
    "user_id": "user-456",
    "roles": ["developer", "deployer"]
  }
}
```

## Field Definitions

### Top-Level Fields

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `protocol_version` | Yes | string | Protocol version (e.g., "1.0") |
| `request_id` | Yes | string | Unique request identifier |
| `timestamp` | Yes | ISO8601 | When the action was proposed |
| `actor` | Yes | object | Who is proposing the action |
| `action` | Yes | object | What action is being proposed |
| `resource` | Yes | URI | Target resource |
| `requested_effect` | No | string | Intended effect (durable, ephemeral, etc.) |
| `context` | No | object | Execution context |
| `plan` | No | string | Human-readable plan description |
| `tool` | No | object | Tool to be wrapped |
| `risk_metadata` | No | object | Risk classification |
| `authorization_context` | No | object | Authorization information |

### Actor Object

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `id` | Yes | string | Actor identifier |
| `type` | Yes | string | Actor type (agent, user, service) |
| `identity` | No | URI | Decentralized identity |
| `metadata` | No | object | Additional actor metadata |

### Action Object

| Field | Required | Type | Description |
|-------|----------|------|-------------|
| `name` | Yes | string | Action name (e.g., "file.write") |
| `namespace` | No | string | Action namespace |
| `arguments` | No | object | Action arguments |

### Resource URI Format

Resources use URI format:
- `file:///path` - Local filesystem
- `https://api.example.com/*` - REST endpoints
- `s3://bucket/key` - S3 objects
- `mcp://server/tool` - MCP tools
- `topic://name` - Message topics

## Action Validation

CAIN validates that:

1. All required fields are present
2. `request_id` is unique
3. `timestamp` is valid ISO8601
4. `actor.id` is non-empty
5. `action.name` is non-empty
6. `resource` is a valid URI

## Versioning

The protocol uses semantic versioning for the schema. Minor additions are backward-compatible. Breaking changes increment the major version.

## Examples

### Minimal Action

```json
{
  "protocol_version": "1.0",
  "request_id": "req-minimal-001",
  "timestamp": "2026-09-01T12:00:00.000Z",
  "actor": {"id": "agent-001", "type": "agent"},
  "action": {"name": "read"},
  "resource": "file:///data/config.txt"
}
```

### Full Action with All Fields

See complete example above.

## Compatibility

This protocol is compatible with:
- HTTP/JSON transport
- MCP protocol (as tool annotations)
- Python SDK
- TypeScript SDK
- Any HTTP-capable system

## Related Protocols

- [Decision Protocol](./decision-protocol.md)
- [Evidence Protocol](./evidence-protocol.md)
- [Verification Protocol](./verification-protocol.md)

---

*This is CAIN Action Protocol v1.0*
*Part of CAIN Universal Action Infrastructure*
