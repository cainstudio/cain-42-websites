# One End-to-End Protected Workflow (isolated, synthetic)

Reproduced by the Evolution 13 adversary suite and Evolution 9/10 experiments. No production or third-party systems.

```
AGENT PROPOSES  ->  CAIN AUTHORIZES/DENIES  ->  MCPGATE VALIDATES AUTHORITY  ->  TOOL EXECUTES OR REFUSES  ->  EVIDENCE
```

| Case | Mechanism | Result |
|---|---|---|
| Allowed action | authorized step executes; real effect re-read | EFFECT_VERIFIED |
| Denied action | authorize_fn returns denied | EFFECT_REJECTED, executor never invoked |
| Changed parameters after approval | canonical action digest mismatch | DENIED |
| Replayed authority | single-use lease consumed | DENIED (LEASE_ALREADY_CONSUMED) |
| Revoked authority | revocation checked before effect | DENIED |
| Wrong tenant | capability tenant binding | DENIED (TENANT_MISMATCH) |
| Insufficient quorum | 2f+1 rule | NOT COMMITTED |
| Verifier unavailable | fail-closed | DENIED (POLICY_UNAVAILABLE_FAIL_CLOSED) |
| Direct access outside gate | OUTSIDE declared coverage | NOT PREVENTED (labelled) |
| Crash/restart during execution | durable coordinator recovery | OUTCOME_UNKNOWN, not success |

## Atomicity / retries (honest)
Authorization and external side effects are NOT atomic. The coordinator records durable intent, uses idempotency keys,
and represents uncertain outcomes as OUTCOME_UNKNOWN. Retries are **at-least-once**; duplicate side effects are possible
where the target is not idempotent. **Exactly-once is NOT claimed.**

Evidence: artifacts/evolution13/, artifacts/evolution10/, artifacts/evolution9/, /evidence/v2/.
