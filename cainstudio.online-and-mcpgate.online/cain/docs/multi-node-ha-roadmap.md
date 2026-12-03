# CAIN Multi-Node High Availability Roadmap

**Document Version:** 1.0
**Date:** 2026-09-01
**Status:** PLANNED

---

## Current State: Single-Node

CAIN currently operates as a single-node deployment. This provides:
- ✅ Deterministic enforcement
- ✅ Strong consistency
- ✅ Simple deployment
- ⚠️ Single point of fault
- ⚠️ Limited horizontal scale

---

## Multi-Node HA Architecture

### Phase 1: Active-Passive Failover

**Timeline:** Q4 2026
**Goal:** Eliminate single point of fault

#### Components

1. **State Synchronization**
   - Evidence must be replicated across nodes
   - Policy state must be synchronized
   - Decision history must be consistent

2. **Health Monitoring**
   - Periodic health checks between nodes
   - Automatic failover on primary fault
   - Failback when primary recovers

3. **Traffic Management**
   - Load balancer integration
   - Session affinity for multi-step operations
   - Graceful drain for maintenance

#### Implementation

```
                    ┌─────────────┐
                    │   Client    │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │Load Balancer│
                    └──────┬──────┘
              ┌────────────┴────────────┐
              │                         │
        ┌─────▼─────┐            ┌──────▼──────┐
        │  Primary  │◄──────────►│   Passive    │
        │  (Active) │   Sync    │   (Standby)  │
        └─────┬─────┘            └──────────────┘
              │
        ┌─────▼─────┐
        │ Evidence  │
        │  Store    │
        └───────────┘
```

### Phase 2: Active-Active Clustering

**Timeline:** Q1 2027
**Goal:** Horizontal scale with strong consistency

#### Components

1. **Distributed Consensus**
   - Raft-based consensus for decisions
   - Quorum reads and writes
   - Leader election

2. **Sharded Evidence Store**
   - Evidence partitioned by tenant
   - Cross-shard queries supported
   - Consistent hashing

3. **Global Policy Engine**
   - Policy synchronized across cluster
   - Version vectors for conflict resolution
   - Rollback capability

#### Implementation

```
                    ┌─────────────┐
                    │   Client    │
                    └──────┬──────┘
                           │
                    ┌──────▼──────┐
                    │Load Balancer│
                    └──────┬──────┘
                           │
         ┌─────────────────┼─────────────────┐
         │                 │                 │
   ┌─────▼─────┐    ┌─────▼─────┐    ┌─────▼─────┐
   │   Node A  │◄──►│   Node B  │◄──►│   Node C  │
   │ (Leader) │    │ (Follower)│    │ (Follower)│
   └─────┬─────┘    └─────┬─────┘    └─────┬─────┘
         │                 │                 │
         └─────────────────┼─────────────────┘
                           │
                    ┌──────▼──────┐
                    │  Consensus  │
                    │   Store     │
                    └─────────────┘
```

### Phase 3: Geographic Distribution

**Timeline:** Q2 2027
**Goal:** Low-latency global enforcement

#### Components

1. **Multi-Region Deployment**
   - Regional CAIN clusters
   - Cross-region replication
   - Latency-based routing

2. **Conflict Resolution**
   - Vector clocks for causality
   - Last-write-wins for non-critical
   - Strong consistency for critical

3. **Disaster Recovery**
   - Cross-region failover
   - Point-in-time recovery
   - Data residency compliance

---

## Enforcement Guarantees

### Single-Node
| Guarantee | Status |
|-----------|--------|
| Decision consistency | ✅ |
| Evidence integrity | ✅ |
| Enforcement atomicity | ✅ |
| Zero downtime | ⚠️ Single-node |
| Horizontal scale | ❌ |

### Phase 1: Active-Passive
| Guarantee | Status |
|-----------|--------|
| Decision consistency | ✅ |
| Evidence integrity | ✅ |
| Enforcement atomicity | ✅ |
| Zero downtime | ✅ |
| Horizontal scale | ⚠️ Limited |

### Phase 2: Active-Active
| Guarantee | Status |
|-----------|--------|
| Decision consistency | ✅ |
| Evidence integrity | ✅ |
| Enforcement atomicity | ✅ |
| Zero downtime | ✅ |
| Horizontal scale | ✅ |

---

## Migration Path

### From Single-Node to Phase 1

1. **Deploy passive node**
   - Replicate evidence store
   - Sync policy state

2. **Configure load balancer**
   - Health check endpoints
   - Session affinity

3. **Enable failover**
   - Test failover manually
   - Monitor for issues
   - Automate after validation

### From Phase 1 to Phase 2

1. **Deploy consensus layer**
   - Configure Raft cluster
   - Migrate evidence to distributed store

2. **Sharding setup**
   - Define shard keys
   - Configure routing

3. **Validation**
   - Test split-brain scenarios
   - Verify consistency

---

## Testing Strategy

### Failover Tests
- Primary fault simulation
- Network partition simulation
- Data corruption recovery

### Performance Tests
- Latency under load
- Throughput scaling
- Resource utilization

### Chaos Tests
- Node fault injection
- Network delay injection
- Evidence store fault
- Policy engine fault

---

## Current Limitations (Documented)

| Limitation | Impact | Mitigation |
|------------|--------|------------|
| Single-node | Availability | Phase 1 HA |
| No horizontal scale | Throughput | Phase 2 clustering |
| No geographic distribution | Latency | Phase 3 multi-region |
| Manual failover | Operational | Phase 1 automation |

---

## Success Metrics

| Metric | Current | Phase 1 | Phase 2 | Phase 3 |
|--------|---------|---------|---------|---------|
| Availability | 99.9% | 99.99% | 99.999% | 99.999% |
| Max latency | 50ms | 50ms | 100ms | 150ms |
| Throughput | 1K/s | 10K/s | 100K/s | 1M/s |
| Nodes | 1 | 2 | 5+ | 15+ |

---

## Open Questions

1. **Consensus algorithm**: Raft vs. Paxos vs. Viewstamped Replication?
2. **Sharding strategy**: By tenant vs. by time vs. by policy?
3. **Conflict resolution**: Who decides on conflicts?
4. **Cross-region latency**: Acceptable staleness?

---

*This roadmap represents current plans and is subject to change based on feedback and priorities.*
