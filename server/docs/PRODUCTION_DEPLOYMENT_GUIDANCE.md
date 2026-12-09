# MealFlow Engine — Production Deployment Guidance

## Process Architecture

### Recommended Process Separation

Run API servers and workers as **separate processes** (separate containers/pods):

| Process Type | Role | Scaling Strategy |
|--------------|------|------------------|
| **API Server** | HTTP, WebSocket, in-app notification fan-out/persistence, realtime relay | Horizontal (stateless) |
| **Worker** | Background jobs (generation, approval, notifications) | Horizontal (per job type) |

**Rationale:**
- API servers need low-latency response, WebSocket connection handling
- Workers have different resource profiles (CPU-intensive batch processing)
- Independent scaling prevents job backlogs from affecting API latency
- Failure isolation: worker crash doesn't bring down API

### Process Role Configuration

Set `PROCESS_ROLE` environment variable:
- `all` — Runs both API and workers (development only)
- `api` — Runs HTTP server + Socket.IO + in-app notification delivery + realtime relay
- `worker` — Runs background job workers only

API replicas run the bounded notification fan-out and persistence stages so
in-app notifications continue to reach members even when no dedicated worker
is available. Database leases coordinate these stages across API and worker
replicas. Push delivery remains a worker/all-role responsibility.

---

## Replica Strategy

### API Replicas
```
min: 2 (HA)
max: Based on CPU/memory + connection count
target: 70% CPU utilization, <1000 connections/replica
```
- Use Horizontal Pod Autoscaler (HPA) with custom metrics:
  - Active WebSocket connections
  - Request latency p99
  - HTTP request rate

### Worker Replicas (per job type)

| Job Type | Min Replicas | Max Replicas | Concurrency per Replica |
|----------|--------------|--------------|------------------------|
| Meal Request Generation | 1 | 4 | `MEAL_REQUEST_GENERATION_WORKER_CONCURRENCY` (default: 2) |
| Meal Request Approval | 1 | 8 | `MEAL_REQUEST_APPROVAL_WORKER_CONCURRENCY` (default: 2) |
| Notification Persistence | 1 | 4 | `MEAL_NOTIFICATION_WORKER_CONCURRENCY` (default: 2) |
| Notification Push | 1 | 8 | `MEAL_NOTIFICATION_PUSH_CONCURRENCY` (default: 4) |
| Notification Realtime | 1 | 4 | `MEAL_NOTIFICATION_WORKER_CONCURRENCY` (default: 2) |
| Realtime Relay | 1 | 2 | Single-threaded (lease-based) |
| Scheduler | 1 | 1 | Single active (lease-based) |

**Scaling triggers:**
- Job queue depth (approval/generation jobs pending)
- Outbox backlog (notification events pending)
- Worker CPU/memory utilization

---

## Worker Concurrency & Batch Sizes

### Configuration (Environment Variables)

```bash
# Meal Request Generation
MEAL_REQUEST_GENERATION_BATCH_SIZE=100        # Preferences per batch
MEAL_REQUEST_GENERATION_WORKER_CONCURRENCY=2  # Parallel workers per process
MEAL_REQUEST_GENERATION_LEASE_SECONDS=120     # Lease duration
MEAL_REQUEST_GENERATION_MAX_ATTEMPTS=5        # Retry attempts

# Meal Request Approval
MEAL_REQUEST_APPROVAL_BATCH_SIZE=100          # Requests per approval batch
MEAL_REQUEST_APPROVAL_WORKER_CONCURRENCY=2    # Parallel workers per process
MEAL_REQUEST_APPROVAL_LEASE_SECONDS=120       # Lease duration
MEAL_REQUEST_APPROVAL_MAX_ATTEMPTS=5          # Retry attempts

# Notifications
MEAL_NOTIFICATION_BATCH_SIZE=100              # Events per persistence batch
MEAL_NOTIFICATION_WORKER_CONCURRENCY=2        # Persistence/realtime workers
MEAL_NOTIFICATION_PUSH_CONCURRENCY=4          # Push workers (higher = more parallel)
MEAL_NOTIFICATION_PUSH_RATE_PER_SECOND=20     # Rate limit for push API
MEAL_NOTIFICATION_MAX_ATTEMPTS=5
MEAL_NOTIFICATION_LOCK_SECONDS=120
MEAL_NOTIFICATION_POLL_INTERVAL_MS=2000
```

### Deriving Safe Initial Values

**Do NOT use universal batch sizes.** Calculate from benchmarks:

1. **Run load test** at target scale (see `tests/load/load-test.runner.ts`)
2. **Measure**:
   - Batch latency (p50, p95, p99)
   - DB connection pool usage
   - Memory per worker
   - Lock contention

3. **Set batch size** where:
   - Batch latency < 5 seconds (allows graceful shutdown)
   - Memory per worker < 200MB
   - DB pool usage < 70% of max

4. **Set concurrency** where:
   - `concurrency * batch_size` ≈ max throughput from benchmarks
   - Total connections across workers < `DB_POOL_MAX * 0.7`

**Example derivation from benchmark (100k members):**
- Batch size 100: 2.3s latency, 45 req/s
- Batch size 200: 4.1s latency, 49 req/s
- Batch size 300: 6.8s latency, 44 req/s

→ Choose **batch_size=200** (best throughput/latency tradeoff)
→ With 4 workers: ~200 req/s theoretical max

---

## MySQL Connection Pool Configuration

### Pool Sizing Formula

```
DB_POOL_MAX = (api_replicas * api_connections_per_replica) + (worker_replicas * worker_concurrency * 2) + buffer
```

Where:
- `api_connections_per_replica` ≈ 5-10 (idle + active)
- `worker_concurrency` = configured concurrency per worker process
- `buffer` = 10-20 for migrations, admin queries

### Example Configurations

| Scale | API Replicas | Worker Replicas | DB_POOL_MAX |
|-------|--------------|-----------------|-------------|
| 10k members | 2 | 4 (2 gen + 2 approval) | 20 |
| 100k members | 4 | 12 (4 gen + 4 approval + 4 notif) | 50 |
| 500k members | 8 | 24 | 100 |
| 1M members | 16 | 48 | 200 |

### Pool Settings (MySQL)

```javascript
pool: {
  max: env.DB_POOL_MAX,
  min: Math.min(5, env.DB_POOL_MAX),
  acquire: 30000,      // 30s max wait for connection
  idle: 10000,         // 10s before releasing idle
  evict: 60000,        // Check idle every 60s
}
```

---

## Redis Adapter Requirements

### Required for Multi-Instance Socket.IO

```bash
SOCKET_REDIS_URL=redis://:password@host:6379/0
```

**Without Redis adapter:**
- Events only delivered to clients on same API instance
- Realtime relay may emit duplicate invalidations
- Not production-ready for horizontal scaling

The same `SOCKET_REDIS_URL` coordinates the notification push rate limiter
across worker processes. Configure it on every API and worker instance when
running multiple replicas; without it, push limiting is process-local.

The API rate limiters use this Redis URL when configured and fail startup if
the configured Redis store cannot be reached. For horizontally scaled API
instances, configure the same Redis URL on every instance so limits are shared.
Without Redis, limits use process-local memory and are not shared across replicas.

Set `TRUST_PROXY` to the exact number of trusted reverse-proxy hops in front of
the API (for example, `1` for one proxy). It defaults to `0`; do not set it to
`true` or a hop count that lets clients bypass the trusted proxy, since client
IP-based limits rely on Express's trusted-proxy resolution.

`ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, and `VERIFY_TOKEN_SECRET` must
each be unique, contain at least 32 UTF-8 bytes, and must not be default or
placeholder values in production.

API rate limits are applied globally (300 requests/IP/minute), with tighter
limits for login (30/IP/15 minutes and 20 failed attempts/account/hour), registration
(5/IP/hour), email verification (20/IP/15 minutes), invite acceptance
(30/IP/15 minutes), and payment operations. Tune these thresholds against
real client and gateway traffic before launch.

**Redis sizing:**
- Memory: ~1KB per connected socket + pub/sub overhead
- 100k connections ≈ 100-200MB
- Use Redis Cluster for >50k connections

---

## Queue Infrastructure

### Current Implementation: Database-Backed Jobs

The system uses **MySQL tables as queues** (not RabbitMQ/Kafka):
- `meal_request_generation_jobs` + items
- `meal_request_approval_jobs` + items
- `meal_request_notification_outbox` (3-channel)
- `notification_outbox` (bounded tenant fan-out and separate persistence,
  realtime, and push stages)
- `current_bill_bulk_outbox` (legacy bulk events are transactionally handed
  off to `notification_outbox`)

**Advantages:**
- ACID guarantees with job data
- No extra infrastructure
- Works with existing MySQL backup/restore
- SKIP LOCKED for efficient work claiming (MySQL 8.0+)

**When to add external queue:**
- Job throughput > 10k/sec sustained
- Need priority queues
- Cross-region job distribution
- Job scheduling with complex DAGs

---

## Graceful Shutdown Behavior

### Current Implementation (server.ts)

```typescript
const SHUTDOWN_TIMEOUT_MS = 10_000;

process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));
```

### Shutdown Sequence

1. **Stop accepting new work** — Workers finish current batch
2. **Wait for active cycles** — `activeCycle` promise resolves
3. **Stop cron schedulers** — `workerTask?.stop()`
4. **Close Socket.IO** — Disconnect all clients gracefully
5. **Close HTTP server** — `closeIdleConnections()`
6. **Close DB pool** — `sequelize.close()`

### Required Kubernetes Configuration

```yaml
terminationGracePeriodSeconds: 30
preStop:
  exec:
    command: ["/bin/sh", "-c", "sleep 10"]  # Allow in-flight requests to complete
```

### Worker-Specific Graceful Shutdown

Each worker type implements:
```typescript
export const stopMealRequestApprovalWorker = async (): Promise<void> => {
  workerTask?.stop();
  workerTask = null;
  if (activeCycle) await activeCycle;  // Wait for in-flight batch
};
```

**Critical:** Batch processing must complete within `SHUTDOWN_TIMEOUT_MS`. Current batch sizes (100-500) with 5s timeout should be safe.

---

## Database Backup & Migration Order

### Backup Strategy

| Data | Frequency | Retention |
|------|-----------|-----------|
| Full DB dump | Daily | 30 days |
| Binlog/Incremental | Every 5 min | 7 days |
| Point-in-time recovery | Continuous | 24 hours |

### Migration Order (Zero-Downtime)

1. **Additive migrations only** — New tables, columns (nullable), indexes
2. **Deploy new code** — Compatible with old + new schema
3. **Backfill data** — If needed (run as separate job)
4. **Remove old columns** — Only after code no longer references them
5. **Never** — `DROP COLUMN`, `RENAME TABLE`, or `ALTER TYPE` in same deploy

### MealFlow-Specific Migration Considerations

- **MealRequest indexes**: Add new indexes CONCURRENTLY (MySQL 8.0+ supports `ALGORITHM=INPLACE`)
- **Notification outbox**: Never drop — contains retry state
- **Generic notification outbox**: Apply
  `20261208210400-create-notification-outbox.js` before deploying the workers.
  API processes handle realtime delivery; worker processes handle fan-out,
  persistence, and push. Both require MySQL 8.0+ or MariaDB 10.6+ for
  `SKIP LOCKED`.
- **Job tables**: Add `completedAt` index before large-scale cleanup
- **Scheduler lock**: Single row — no migration needed

---

## Environment Variable Checklist

### Required for Production

```bash
# Process
PROCESS_ROLE=api|worker
NODE_ENV=production

# Database
DB_HOST=
DB_PORT=
DB_NAME=
DB_USER=
DB_PASS=
DB_POOL_MAX=50
DB_CA=  # SSL cert for managed DB

# Redis (Socket.IO)
SOCKET_REDIS_URL=redis://...

# Set to the exact count of trusted reverse proxies (0 when directly exposed)
TRUST_PROXY=1

# Use three distinct, randomly generated secrets, each at least 32 UTF-8 bytes
ACCESS_TOKEN_SECRET=
REFRESH_TOKEN_SECRET=
VERIFY_TOKEN_SECRET=

# Timezone
APP_TIMEZONE=Asia/Dhaka

# MealFlow Tuning (adjust after load testing)
MEAL_REQUEST_GENERATION_BATCH_SIZE=200
MEAL_REQUEST_GENERATION_WORKER_CONCURRENCY=4
MEAL_REQUEST_APPROVAL_BATCH_SIZE=200
MEAL_REQUEST_APPROVAL_WORKER_CONCURRENCY=4
MEAL_NOTIFICATION_BATCH_SIZE=200
MEAL_NOTIFICATION_WORKER_CONCURRENCY=4
MEAL_NOTIFICATION_PUSH_CONCURRENCY=8
MEAL_NOTIFICATION_PUSH_RATE_PER_SECOND=50

# Logging
LOG_LEVEL=info
```

---

## Health Checks

### API Server
- `GET /health` — Returns 200 if DB + Redis reachable
- Check: DB pool available connections > 10%

### Worker
- No HTTP endpoint (run as separate process)
- Monitor: Job processing rate > 0, no stuck jobs > 5 min
- Metric: `worker_heartbeat` < 60s ago

---

## Monitoring Alerts

| Alert | Condition | Severity |
|-------|-----------|----------|
| API High Latency | p99 > 2s for 5m | Warning |
| API Error Rate | 5xx > 1% for 5m | Critical |
| Worker Stuck | No heartbeat > 2m | Critical |
| Job Backlog | Pending jobs > 10k for 10m | Warning |
| Outbox Backlog | Pending notifications > 50k | Warning |
| DB Pool Exhausted | Used > 90% for 5m | Critical |
| Realtime Relay Lag | Cursor lag > 10k events | Warning |