# CAIN Universal Tool Wrapper v1.0

## Overview

The CAIN Universal Tool Wrapper allows developers to protect any function or tool with CAIN enforcement without rewriting agent architecture.

**Version:** 1.0
**Language:** Python
**CAIN Protocol:** v1.0

## Core Principle

```python
# Before (unprotected)
result = existing_tool(args)

# After (CAIN-protected)
result = cain.protect(existing_tool, action="tool.name", resource="...")(args)
```

## Installation

```bash
pip install cain-sdk
```

## Quick Start

```python
from cain import CAIN

# Initialize
cain = CAIN(api_key="your-api-key")

# Protect a function
@cain.protect(action="file.write", resource="s3://bucket/{path}")
def write_to_s3(path, content):
    # This only runs if CAIN ALLOWs
    return s3.put_object(Bucket="bucket", Key=path, Body=content)
```

## Universal Tool Wrapper

### Python

```python
"""
CAIN Universal Tool Wrapper - Python
===================================
Wrap any function with CAIN enforcement.
"""

import functools
import json
import hashlib
from typing import Any, Callable, Dict, Optional, Union

class CAINToolWrapper:
    """
    Universal wrapper that adds CAIN enforcement to any function.
    
    Usage:
        wrapper = CAINToolWrapper(api_key="...")
        
        @wrapper.protect(
            action="mytool.execute",
            resource="mytool://resource",
            fail_closed=True
        )
        def my_function(arg1, arg2):
            # This only runs if CAIN ALLOWs
            return do_something(arg1, arg2)
    """
    
    def __init__(
        self,
        api_key: str,
        endpoint: str = "https://cainstudio.online",
        fail_closed: bool = True,
        timeout: int = 30
    ):
        self.api_key = api_key
        self.endpoint = endpoint
        self.fail_closed = fail_closed
        self.timeout = timeout
    
    def protect(
        self,
        action: str,
        resource: str,
        fail_closed: Optional[bool] = None,
        audit: bool = True
    ):
        """
        Decorator to protect a function with CAIN.
        
        Args:
            action: The CAIN action name
            resource: The resource identifier
            fail_closed: If True (default), deny on any CAIN error
            audit: If True, record evidence for this call
        """
        def decorator(func: Callable) -> Callable:
            @functools.wraps(func)
            def wrapper(*args, **kwargs):
                # Build the CAIN request
                import uuid
                request_id = f"req-{uuid.uuid4().hex[:12]}"
                
                cain_request = {
                    "protocol_version": "1.0",
                    "request_id": request_id,
                    "timestamp": __import__('datetime').datetime.now(
                        __import__('datetime').timezone.utc
                    ).isoformat(),
                    "actor": {
                        "id": "sdk-python",
                        "type": "sdk"
                    },
                    "action": {
                        "name": action,
                        "arguments": {"args": str(args), "kwargs": str(kwargs)}
                    },
                    "resource": resource,
                    "context": {
                        "function": func.__name__,
                        "module": func.__module__
                    }
                }
                
                # Call CAIN
                decision = self._call_cain(cain_request)
                
                # Handle the decision
                if decision is None:
                    # CAIN unavailable - fail closed by default
                    if fail_closed if fail_closed is not None else self.fail_closed:
                        raise CAINError(
                            f"CAIN unavailable, failing closed. "
                            f"Action '{action}' on '{resource}' was not allowed."
                        )
                    else:
                        # Fail open - execute anyway
                        return func(*args, **kwargs)
                
                # Check decision
                if decision.get("decision") == "ALLOW":
                    # Execute the function
                    result = func(*args, **kwargs)
                    
                    if audit:
                        self._record_execution(decision.get("evidence_id"), "success")
                    
                    return result
                
                elif decision.get("decision") == "DENY":
                    if audit:
                        self._record_execution(
                            decision.get("evidence_id"), 
                            "denied"
                        )
                    raise CAINDeny(
                        f"CAIN DENY: {action} on {resource}",
                        decision=decision
                    )
                
                elif decision.get("decision") == "REQUIRE_APPROVAL":
                    raise CAINApprovalRequired(
                        f"CAIN requires approval: {action} on {resource}",
                        decision=decision
                    )
                
                else:
                    # UNKNOWN or ERROR - fail closed
                    if audit:
                        self._record_execution(
                            decision.get("evidence_id"),
                            decision.get("decision", "error").lower()
                        )
                    raise CAINError(
                        f"CAIN decision {decision.get('decision')} on "
                        f"{action}/{resource} - failing closed",
                        decision=decision
                    )
            
            return wrapper
        return decorator
    
    def _call_cain(self, request: Dict) -> Optional[Dict]:
        """Make the CAIN API call."""
        import requests
        
        try:
            response = requests.post(
                f"{self.endpoint}/api/v1/decision",
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json=request,
                timeout=self.timeout
            )
            
            if response.status_code == 200:
                return response.json()
            elif response.status_code == 401:
                raise CAINAuthError("Invalid API key")
            else:
                return None
        
        except requests.exceptions.Timeout:
            return None
        except requests.exceptions.RequestException:
            return None
    
    def _record_execution(self, evidence_id: Optional[str], outcome: str):
        """Record execution outcome (optional)."""
        pass


class CAINError(Exception):
    """Base CAIN exception."""
    def __init__(self, message: str, decision: Optional[Dict] = None):
        super().__init__(message)
        self.decision = decision


class CAINDeny(CAINError):
    """CAIN denied the action."""


class CAINApprovalRequired(CAINError):
    """CAIN requires human approval."""


class CAINAuthError(CAINError):
    """CAIN authentication error."""


# Convenience function for inline use
def trust_action(
    action: str,
    resource: str,
    actor: str = "sdk-python",
    **context
) -> Dict:
    """
    Check if an action is trusted by CAIN.
    
    Returns the CAIN decision.
    """
    # Implementation here
    pass
```

### TypeScript

```typescript
/**
 * CAIN Universal Tool Wrapper - TypeScript
 * =======================================
 * Wrap any function with CAIN enforcement.
 */

// Decision types
type DecisionState = 'ALLOW' | 'DENY' | 'REQUIRE_APPROVAL' | 'UNKNOWN' | 'ERROR';
type EnforcementState = 'PERMIT' | 'BLOCK';

interface CAINDecision {
  decision: DecisionState;
  enforcement: EnforcementState;
  evidence_id?: string;
  request_id: string;
}

interface CAINRequest {
  protocol_version: '1.0';
  request_id: string;
  timestamp: string;
  actor: { id: string; type: string };
  action: { name: string; arguments?: Record<string, unknown> };
  resource: string;
  context?: Record<string, unknown>;
}

class CAINToolWrapper {
  constructor(
    private apiKey: string,
    private endpoint: string = 'https://cainstudio.online',
    private failClosed: boolean = true
  ) {}

  /**
   * Protect a function with CAIN enforcement.
   */
  protect(
    action: string,
    resource: string,
    options: { failClosed?: boolean; audit?: boolean } = {}
  ) {
    const { failClosed = this.failClosed, audit = true } = options;

    return function <T extends (...args: unknown[]) => unknown>(
      target: T,
      context: ClassMethodDecoratorContext
    ): T {
      return function (this: unknown, ...args: unknown[]): unknown {
        const requestId = `req-${crypto.randomUUID().slice(0, 12)}`;
        
        const request: CAINRequest = {
          protocol_version: '1.0',
          request_id: requestId,
          timestamp: new Date().toISOString(),
          actor: { id: 'sdk-typescript', type: 'sdk' },
          action: { name: action, arguments: { args, context: context } },
          resource,
        };

        const decision = this._callCAIN(request);

        if (!decision) {
          if (failClosed) {
            throw new Error(
              `CAIN unavailable, failing closed. Action '${action}' on '${resource}' was not allowed.`
            );
          }
          return target.apply(this, args);
        }

        if (decision.decision === 'ALLOW') {
          const result = target.apply(this, args);
          if (audit && decision.evidence_id) {
            this._recordExecution(decision.evidence_id, 'success');
          }
          return result;
        }

        if (decision.decision === 'DENY') {
          if (audit && decision.evidence_id) {
            this._recordExecution(decision.evidence_id, 'denied');
          }
          throw new Error(`CAIN DENY: ${action} on ${resource}`);
        }

        if (decision.decision === 'REQUIRE_APPROVAL') {
          throw new Error(`CAIN requires approval: ${action} on ${resource}`);
        }

        // UNKNOWN or ERROR - fail closed
        throw new Error(
          `CAIN decision ${decision.decision} on ${action}/${resource} - failing closed`
        );
      } as T;
    };
  }

  private _callCAIN(request: CAINRequest): CAINDecision | null {
    // Implementation uses fetch
    return null; // Placeholder
  }

  private _recordExecution(evidenceId: string, outcome: string): void {
    // Record execution outcome
  }
}

export { CAINToolWrapper, CAINDecision, CAINRequest };
export type { DecisionState, EnforcementState };
```

### HTTP

```bash
# CAIN Universal Tool Wrapper - HTTP
# ==================================
# Use CAIN via any HTTP-capable tool

# 1. Check if action is allowed
curl -X POST https://cainstudio.online/api/v1/decision \
  -H "Authorization: Bearer $CAIN_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "protocol_version": "1.0",
    "request_id": "req-http-001",
    "timestamp": "2026-09-01T12:00:00.000Z",
    "actor": {"id": "http-client", "type": "client"},
    "action": {"name": "mytool.execute"},
    "resource": "mytool://resource"
  }'

# Response:
# {
#   "decision": "ALLOW",
#   "enforcement": "PERMIT",
#   "evidence_id": "ev-...",
#   "request_id": "req-http-001"
# }

# 2. If ALLOW, execute the tool
# (Tool execution is your responsibility)

# 3. Record evidence
curl -X POST https://cainstudio.online/api/v1/evidence \
  -H "Authorization: Bearer $CAIN_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "evidence_id": "ev-...",
    "outcome": "success"
  }'
```

### MCP Server Integration

```json
{
  "mcp_server": {
    "name": "cain-protected",
    "transport": "http",
    "endpoint": "https://cainstudio.online/mcp",
    "tools": [
      {
        "name": "cain-check",
        "description": "Check if an action is allowed by CAIN",
        "inputSchema": {
          "type": "object",
          "properties": {
            "action": {
              "type": "string",
              "description": "Action to check"
            },
            "resource": {
              "type": "string", 
              "description": "Resource identifier"
            }
          },
          "required": ["action", "resource"]
        },
        "sideEffects": "none",
        "safetyClassification": "READ_ONLY"
      },
      {
        "name": "cain-protect",
        "description": "Protect a tool with CAIN enforcement",
        "inputSchema": {
          "type": "object",
          "properties": {
            "tool": {
              "type": "string",
              "description": "Tool to protect"
            },
            "action": {
              "type": "string",
              "description": "CAIN action name"
            },
            "resource": {
              "type": "string",
              "description": "Resource pattern"
            }
          },
          "required": ["tool", "action"]
        },
        "sideEffects": "enforcement",
        "safetyClassification": "CONSEQUENTIAL"
      }
    ]
  }
}
```

## Sidecar / Gateway Pattern

For infrastructure-level enforcement:

```yaml
# docker-compose.yml example
services:
  agent:
    image: my-agent
    depends_on:
      - cain-gateway
    environment:
      CAIN_ENDPOINT: http://cain-gateway:8080

  cain-gateway:
    image: cain-gateway
    ports:
      - "8080:8080"
    environment:
      CAIN_UPSTREAM: https://cainstudio.online
      CAIN_API_KEY: ${CAIN_API_KEY}
    # All agent traffic now flows through CAIN
```

## Error Handling

| Error | Meaning | Recommended Action |
|-------|---------|-------------------|
| `CAINDeny` | Action was denied | Log and inform user |
| `CAINApprovalRequired` | Human approval needed | Request human review |
| `CAINError` (fail closed) | CAIN unavailable, error state | Block action |
| `CAINError` (fail open) | CAIN unavailable, error state | Execute with caution |

## Best Practices

1. **Always specify fail_closed=True** for consequential actions
2. **Use specific action names** (e.g., "file.write" not "write")
3. **Use specific resources** (e.g., "s3://bucket/path" not "s3://bucket/*")
4. **Log all CAIN decisions** for audit trail
5. **Handle CAIN errors explicitly** - don't silently catch

## Complete Example

```python
from cain import CAINToolWrapper, CAINDeny

cain = CAINToolWrapper(
    api_key="ca_xxxxx",
    fail_closed=True
)

@cain.protect(
    action="email.send",
    resource="smtp://mail.server/{to}",
    fail_closed=True
)
def send_email(to: str, subject: str, body: str):
    """Send email through protected SMTP."""
    return smtp.send(to, subject, body)

# Usage
try:
    send_email(
        to="user@example.com",
        subject="Deployment Complete",
        body="Your deployment succeeded."
    )
except CAINDeny as e:
    print(f"Email blocked: {e}")
    # Notify appropriate personnel
```

---

*This is CAIN Universal Tool Wrapper v1.0*
*Part of CAIN Universal Action Infrastructure*
