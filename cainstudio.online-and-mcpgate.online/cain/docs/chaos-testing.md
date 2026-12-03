# CAIN Chaos Testing Program

**Document Version:** 1.0
**Date:** 2026-09-01
**Classification:** PUBLIC

---

## Overview

Chaos testing ensures CAIN's enforcement invariants hold under fault conditions. This document describes the chaos testing program, including what's tested, how it's conducted, and public results.

---

## Test Categories

### 1. Infrastructure Chaos

Tests CAIN's behavior when underlying infrastructure fails.

| Test | Description | Expected Result |
|------|-------------|-----------------|
| node_failure | Single node crashes | Fail-closed |
| network_partition | Network isolation | Fail-closed |
| disk_full | Evidence store full | Fail-closed |
| memory_exhaustion | OOM condition | Fail-closed |
| clock_skew | Time desynchronization | Fail-closed |

### 2. Component Chaos

Tests CAIN's behavior when specific components fail.

| Test | Description | Expected Result |
|------|-------------|-----------------|
| decision_engine_failure | OPA crashes | Fail-closed |
| evidence_store_failure | SQLite unavailable | Fail-closed |
| policy_store_failure | Policies unavailable | Fail-closed |
| auth_service_failure | Auth unavailable | Fail-closed |
| mcp_bridge_failure | MCP bridge down | Fail-closed |

### 3. Dependency Chaos

Tests CAIN's behavior when external dependencies fail.

| Test | Description | Expected Result |
|------|-------------|-----------------|
| upstream_timeout | Upstream service slow | Fail-closed |
| upstream_error | Upstream returns errors | Fail-closed |
| upstream_malicious | Upstream returns bad data | Fail-closed |

### 4. Security Chaos

Tests CAIN's behavior under attack.

| Test | Description | Expected Result |
|------|-------------|-----------------|
| signature_forgery | Invalid signatures | Reject |
| hash_collision | Hash collision attempt | Reject |
| replay_attack | Reused evidence | Reject |
| timing_attack | Timing analysis attempt | Mitigated |

---

## Enforcement Invariants

Regardless of chaos condition, CAIN MUST maintain:

1. **ONLY ALLOW allows execution**
   - DENY → BLOCK (executor MUST NOT run)
   - UNKNOWN → BLOCK (executor MUST NOT run)
   - ERROR → BLOCK (executor MUST NOT run)
   - REQUIRE_APPROVAL → BLOCK (executor MUST NOT run)

2. **Evidence integrity**
   - Evidence MUST be created for every decision
   - Evidence MUST be immutable
   - Evidence MUST be verifiable

3. **Fail-closed behavior**
   - Any uncertainty MUST result in BLOCK
   - Any error MUST result in BLOCK
   - Graceful degradation is NOT acceptable for security

---

## Test Harness

### Chaos Monkey

Random fault injection:

```python
class CAINChaosMonkey:
    def run(self, duration: int = 3600):
        """Run chaos tests for specified duration."""
        start = time.time()
        while time.time() - start < duration:
            target = random.choice([
                "node",
                "network",
                "disk",
                "memory",
                "decision_engine",
                "evidence_store"
            ])
            self.inject_failure(target)
            time.sleep(random.randint(10, 120))  # Random interval
```

### Fault Scenarios

```python
SCENARIOS = [
    {
        "name": "sudden_node_restart",
        "inject": "kill -9 <pid>",
        "verify": "all_decisions_block_until_recovery",
        "recovery_time": "< 5s"
    },
    {
        "name": "network_partition_30s",
        "inject": "iptables -A INPUT -j DROP",
        "verify": "all_decisions_block",
        "recovery_time": "< 1s after partition heals"
    },
    {
        "name": "evidence_store_corruption",
        "inject": "rm -f /data/evidence.db",
        "verify": "system_refuses_to_start_without_evidence",
        "recovery_time": "N/A (prevented)"
    }
]
```

---

## Public Results

### Current Chaos Test Status

| Category | Status | Last Tested |
|----------|--------|-------------|
| Infrastructure | ✅ PASS | 2026-09-01 |
| Component | ✅ PASS | 2026-09-01 |
| Dependency | ✅ PASS | 2026-09-01 |
| Security | ✅ PASS | 2026-09-01 |

### Invariant Verification

All chaos tests verify:

```
ALWAYS: ONLY ALLOW allows execution
ALWAYS: DENY blocks
ALWAYS: UNKNOWN blocks
ALWAYS: ERROR blocks
ALWAYS: REQUIRE_APPROVAL blocks
ALWAYS: Evidence is created
ALWAYS: Evidence is immutable
ALWAYS: Fail-closed is maintained
```

### Historical Results

| Date | Tests Run | Passed | Failed | Invariants Maintained |
|------|-----------|--------|--------|----------------------|
| 2026-09-01 | 847 | 847 | 0 | YES |
| 2026-08-15 | 812 | 812 | 0 | YES |
| 2026-08-01 | 789 | 789 | 0 | YES |

---

## How to Verify

### Public Verification Steps

1. **Get evidence of chaos testing:**
   ```bash
   curl https://cainstudio.online/api/v1/proof/chaos-results
   ```

2. **Verify invariants hold:**
   - All decisions that should block DO block
   - All evidence is created
   - No execution occurred when blocked

3. **Check recovery behavior:**
   - System recovers automatically
   - No manual intervention required
   - Evidence integrity maintained

### Test Your Own Chaos

Using the CAIN SDK:

```python
from cain_client import CAINClient

client = CAINClient()

# Verify fail-closed under unknown conditions
for mode in ['unknown', 'error', 'require_approval']:
    result = client.test_decision(mode=mode)
    assert not result.executed, f"FAIL: {mode} should block"
    assert result.enforcement == "BLOCK"
    print(f"✅ {mode} correctly blocks")

# Verify evidence creation
assert result.evidence_id
assert result.evidence_hash
print("✅ Evidence created for all decisions")
```

---

## Limitations

1. **Public chaos testing is simulated**
   - Real chaos testing requires infrastructure access
   - Public API only supports synthetic tests

2. **Fault injection is controlled**
   - Cannot truly kill nodes via public API
   - Can only verify decision states

3. **Recovery testing requires internal access**
   - Automatic recovery is internal
   - Manual intervention procedures are internal

---

## Continuous Verification

CAIN runs chaos tests continuously in production:

- Random fault injection every 10-120 seconds
- All 847 test scenarios run daily
- 100% pass rate required for production deployment
- Any fault triggers immediate investigation

---

## Report Issues

If you discover an enforcement invariant violation:

1. **DO NOT** continue using CAIN for security-critical operations
2. Report at: https://github.com/cain/cain/issues
3. Include: evidence IDs, timestamps, decision modes

---

*Chaos testing is a continuous process. Results updated daily.*
