# MealFlow Engine — Large-Scale Architecture Assessment

## Current MySQL Deployment Capacity Analysis

### Current Configuration
- **Single MySQL instance** (primary)
- **Connection pool**: `DB_POOL_MAX` (default: 5, configurable)
- **No read replicas**
- **No partitioning**
- **Single-tenant per database** (multi-tenant via `tenant_id` column)

### Estimated Capacity Limits

| Metric | Current Limit | Bottleneck |
|--------|---------------|------------|
| Concurrent API connections | ~1000/replica | Socket.IO memory, Node.js event loop |
| Worker throughput | ~500 req/s (approval) | MySQL write throughput, lock contention |
| Meal requests/day | ~50M (single tenant) | Table size, index maintenance |
| Notification events/day | ~100M | Outbox table growth, SKIP LOCKED contention |
| Database size | ~500GB practical | Backup/restore time, ALTER TABLE locks |

### When to Add Read Replicas

**Trigger conditions:**
- Read query latency p99 > 500ms sustained
- `SELECT` queries > 70% of total query volume
- Analytics/reporting queries impacting OLTP

**MealFlow read-heavy operations:**
- MealPlanning summary (aggregation)
- MealPlanning member page (keyset pagination)
- Notification history queries
- Audit logs

**Implementation:**
```javascript
// sequelize config for read replicas
replication: {
  read: [{ host: 'read-replica-1', ... }, { host: 'read-replica-2', ... }],
  write: { host: 'primary', ... },
},
pool: { max: 50 },
```

**Route read queries:**
- `mealRequestRepository.getDailyPlanningSummary()` → read replica
- `mealRequestRepository.getDailyPlanningMemberPage()` → read replica
- `mealPreferenceRepository.findEligiblePreferences()` → read replica (generation job)
- All job processing (writes) → primary

---

### When to Add Database Partitioning

**Trigger conditions:**
- `meal_requests` table > 100M rows
- `meal_entries` table > 100M rows
- `meal_request_notification_outbox` > 50M rows
- `ALTER TABLE` taking > 30 minutes
- Query performance degrading despite indexes

**Partitioning strategy for MealFlow:**

```sql
-- Partition meal_requests by tenant_id + date (monthly)
ALTER TABLE meal_requests
PARTITION BY RANGE COLUMNS (tenant_id, date) (
  PARTITION p_tenant_1_2026_01 VALUES LESS THAN (2, '2026-02-01'),
  PARTITION p_tenant_1_2026_02 VALUES LESS THAN (2, '2026-03-01'),
  ...
  PARTITION p_max VALUES LESS THAN MAXVALUE
);

-- Partition notification_outbox by created_at (weekly)
ALTER TABLE meal_request_notification_outbox
PARTITION BY RANGE (created_at) (
  PARTITION p_2026_w01 VALUES LESS THAN ('2026-01-08'),
  PARTITION p_2026_w02 VALUES LESS THAN ('2026-01-15'),
  ...
);
```

**Benefits:**
- Partition pruning for date-range queries
- Fast partition drop for data retention
- Parallel query execution across partitions

**Caveats:**
- Unique indexes must include partition key
- Foreign keys not supported across partitions
- `tenant_id` must be in partition key for tenant isolation

---

### When to Add Tenant-Based Sharding

**Trigger conditions:**
- Single tenant > 1M active members
- Total tenants > 10,000
- Cross-tenant query isolation required (compliance)
- Geographic data residency requirements

**Sharding options:**

| Approach | Pros | Cons |
|----------|------|------|
| **Schema-per-tenant** (same DB) | Simple, shared infrastructure | Connection pool contention, noisy neighbor |
| **Database-per-tenant** | Full isolation, independent scaling | Operational complexity, migration overhead |
| **Physical sharding** (tenant_id hash) | Linear scale, uniform distribution | Cross-shard queries complex, rebalancing hard |

**Recommended: Database-per-tenant for large tenants, shared for small**

```
Shard Router:
- tenant_id < 1000 → Shared cluster (multi-tenant DB)
- tenant_id >= 1000 → Dedicated DB per tenant
```

**Migration path:**
1. Add `shard_id` column to all tables
2. Implement shard-aware repository layer
3. Migrate large tenants to dedicated DBs
4. Update connection pool per shard

---

### When to Add Dedicated Worker Pools

**Current: Shared workers process all tenants**

**Trigger conditions:**
- Large tenant job backlog blocks small tenants
- Priority processing needed (e.g., premium tier)
- Different SLAs per tenant tier

**Implementation:**
```typescript
// Job queue with tenant priority
interface JobQueueItem {
  tenantId: number;
  priority: 'high' | 'normal' | 'low';  // Based on tenant tier
  jobType: 'generation' | 'approval' | 'notification';
}

// Worker pool per priority
const highPriorityWorkers = 4;  // Premium tenants
const normalPriorityWorkers = 8;
const lowPriorityWorkers = 2;   // Free tier
```

**Alternative: Tenant-aware fair scheduling**
- Round-robin across tenants in each batch
- Prevents single tenant monopolizing workers

---

### When to Add Redis/BullMQ

**Current: Database-backed queues with SKIP LOCKED**

**Trigger conditions:**
- Job throughput > 5,000 jobs/second sustained
- Need delayed/scheduled jobs with sub-second precision
- Job priorities with preemption
- Cross-datacenter job distribution
- Queue metrics/dashboard needed (Bull Board)

**Migration consideration:**
```
Current (MySQL):     100-500 jobs/sec, ACID, no extra infra
BullMQ (Redis):      10,000+ jobs/sec, at-least-once, needs Redis Cluster
```

**Hybrid approach (recommended):**
- Keep MySQL for durability-critical jobs (approval, generation)
- Use BullMQ for high-volume, ephemeral work (realtime invalidations, push notifications)

---

### When to Add Message Broker (RabbitMQ/Kafka)

**Current: Direct function calls + Socket.IO for realtime**

**Trigger conditions:**
- Event-driven architecture needed (multiple consumers per event)
- Event replay/debugging required
- Cross-service communication (microservices)
- Audit trail of all domain events
- CQRS/Event Sourcing adoption

**MealFlow events that could benefit:**
| Event | Current | With Broker |
|-------|---------|-------------|
| MealRequestCreated | Outbox + Socket.IO | Topic: `meal-requests.created` |
| MealRequestApproved | Outbox + Socket.IO | Topic: `meal-requests.approved` |
| MealEntryCreated | Direct call | Topic: `meal-entries.created` |
| NotificationSent | Outbox worker | Topic: `notifications.sent` |

**Kafka vs RabbitMQ:**
- **Kafka**: High throughput, log retention, replay, exactly-once
- **RabbitMQ**: Lower latency, flexible routing, message TTL, dead-letter

**Recommendation:** Start with Kafka if:
- >100k events/sec
- Need event replay for debugging
- Planning microservices decomposition

---

## Measured Bottleneck Progression

Based on code analysis and typical MySQL/Node.js characteristics:

```
10k members     → OK (current defaults)
     │
     ▼
100k members    → Connection pool pressure (increase DB_POOL_MAX to 50)
                  Batch sizes need tuning (200-300)
                  Add read replica for planning queries
     │
     ▼
500k members    → Write throughput bottleneck
                  Partition meal_requests by date
                  Dedicated worker pools per tier
                  Consider BullMQ for notifications
     │
     ▼
1M members      → Sharding required
                  Database-per-tenant for large tenants
                  Kafka for event streaming
                  Redis Cluster for Socket.IO
                  Multiple MySQL primaries
```

---

## Cost vs Complexity Trade-offs

| Scaling Step | Infrastructure Cost | Operational Complexity | Code Changes |
|--------------|---------------------|------------------------|--------------|
| Increase DB_POOL_MAX | Low | None | Config only |
| Add read replica | Medium (2x DB cost) | Low (managed) | Repository routing |
| Increase batch sizes | None | None | Config + load test |
| Partition tables | Low (storage) | Medium (DDL planning) | Migration only |
| Tenant sharding | High (N x DB) | High (router, migrations) | Significant |
| BullMQ/Redis | Medium | Medium (Redis ops) | Queue layer |
| Kafka | High | High (cluster ops) | Event-driven rewrite |

**Decision framework:**
1. **Measure first** — Run load test at target scale
2. **Identify bottleneck** — CPU, IO, lock contention, network
3. **Least invasive fix** — Config > index > partition > shard > new infra
4. **Validate** — Re-run load test after each change

---

## Recommended Production Infrastructure by Scale

### 10,000 Members (Small)
```
- 1 MySQL (primary, 4 vCPU, 16GB RAM)
- 1 Redis (Socket.IO, 2 vCPU, 4GB)
- 2 API replicas (2 vCPU, 2GB each)
- 2 Worker replicas (2 vCPU, 2GB each)
- DB_POOL_MAX=20
- Batch sizes: 100-200
```

### 100,000 Members (Medium)
```
- 1 MySQL primary + 1 read replica (8 vCPU, 32GB)
- 1 Redis Cluster (3 nodes, 4 vCPU, 8GB each)
- 4 API replicas (4 vCPU, 4GB)
- 8 Worker replicas (4 vCPU, 4GB)
- DB_POOL_MAX=50
- Batch sizes: 200-300
- Partition meal_requests by month
```

### 500,000 Members (Large)
```
- MySQL primary + 2 read replicas (16 vCPU, 64GB)
- Redis Cluster (6 nodes, 8 vCPU, 16GB)
- 8 API replicas (8 vCPU, 8GB)
- 16 Worker replicas (8 vCPU, 8GB)
- DB_POOL_MAX=100
- Batch sizes: 300-500
- Partition all large tables
- Dedicated worker pools (premium/standard)
- BullMQ for notifications
```

### 1,000,000+ Members (X-Large)
```
- Sharded MySQL (per-tenant DBs for top 100 tenants)
- Shared MySQL cluster for remaining tenants
- Kafka cluster (3 brokers, 16 vCPU, 32GB)
- Redis Cluster (12 nodes)
- 16+ API replicas
- 32+ Worker replicas
- DB_POOL_MAX=200 per shard
- Full partitioning + archival
- Event-driven architecture
```

---

## Known Limitations & Risks

### Current Codebase Limitations

1. **No read replica routing** — All queries go to primary
2. **Single scheduler instance** — Lease-based, no HA beyond single active
3. **Realtime relay single-threaded** — One lease holder processes all invalidations
4. **No tenant priority in job queue** — Fair scheduling only
5. **Outbox cleanup not implemented** — Table grows indefinitely
6. **No circuit breaker** for external services (push, email)
7. **Socket.IO adapter fallback** — In-memory if Redis unavailable (silent degradation)

### Risk Mitigation

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| MySQL primary failure | Medium | Critical | Managed DB with auto-failover, read replicas |
| Redis failure | Medium | High | Socket.IO falls back to in-memory (degraded) |
| Worker process crash | Low | Medium | Lease expiration, job recovery on restart |
| Notification backlog | High | Medium | Monitoring alerts, BullMQ migration path |
| Scheduler missed run | Low | Medium | Idempotent generation, manual re-run API |
| Lock contention at scale | High | High | Partitioning, batch size tuning, SKIP LOCKED |

### Required Before Million-Member Scale

1. **Implement read replica routing** in repositories
2. **Add outbox TTL/cleanup job** (retention: 30 days)
3. **Implement tenant-aware fair scheduling** or priority queues
4. **Add circuit breakers** for push/email providers
5. **Build shard router** for tenant-based sharding
6. **Add distributed tracing** (OpenTelemetry)
7. **Chaos engineering** — Test failure scenarios regularly