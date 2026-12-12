# System Monitoring — Server Integrated Implementation Phase Plan (বাংলা)

> **প্রকল্প:** Multi-Tenant SaaS Mess Management System  
> **Branch:** `module/monthly-settlement-payments`  
> **Scope:** Server-side monitoring foundation + Priority 1: Background Job & Worker Monitoring  
> **Document type:** Analysis-based implementation plan (এটি implementation নয়)  
> **Architecture rule:** Existing business modules, job queues এবং notification outbox pipeline আলাদা থাকবে। Monitoring তাদের read/observe করবে; business processing-এর বিকল্প হবে না।

---

## 1. উদ্দেশ্য ও বাস্তবায়নের সীমা

একটি **System Owner Monitoring Control Center**-এর server foundation তৈরি করা হবে, যাতে একই monitoring contract-এর অধীনে নিচের domain-গুলো পরবর্তীতে যুক্ত করা যায়:

1. Notification Health
2. Background Jobs & Workers — **প্রথম বাস্তবায়নের অগ্রাধিকার**
3. Payment & Subscription
4. Financial Integrity
5. Database & Infrastructure
6. Security & Authentication
7. Tenant Health
8. Realtime & API Health

এই implementation-এর প্রথম deliverable হবে Background Job & Worker Monitoring। অন্য domain-গুলোর source-of-truth ও future adapter boundary পরিকল্পনায় নির্ধারিত থাকবে; এই phase-এ সেগুলোর business logic বা duplicate data pipeline তৈরি করা হবে না।

### Non-goals

- Meal generation/approval বা notification delivery worker নতুন করে লেখা নয়।
- Meal Notification Outbox ও General Notification Outbox এক করা নয়।
- BullMQ, Redis Queue, RabbitMQ বা Kafka যোগ করা নয়।
- Existing business job-এর retry policy, tenant rules, meal automation timing বা financial lifecycle বদলানো নয়।
- Monitoring endpoint থেকে job retry/cancel/force-run করার ক্ষমতা প্রথম release-এ দেওয়া নয়।
- প্রতিটি heartbeat-কে AuditLog-এ লেখা নয়; এতে audit table অপ্রয়োজনীয়ভাবে বড় হবে।

---

## 2. Repository analysis — বর্তমান server architecture

### 2.1 Stack ও convention

- Node.js + TypeScript (ESM), Express 5, Sequelize 6, MySQL।
- Feature module pattern: Route → Controller → Service → Repository → Model → Validation।
- Request validation-এর জন্য Zod; response-এর জন্য `sendResponse`; async controller-এর জন্য `asyncHandler`।
- Structured logging: `src/utils/logger.ts` (Pino)।
- Database-backed jobs এবং `node-cron`; worker coordination-এ DB row lock / `SKIP LOCKED` / lease।
- Process role: `PROCESS_ROLE=all | api | worker`।
- App timezone: `Asia/Dhaka`।
- Existing backend policy registry: `src/helpers/permission.ts`।

### 2.2 Existing background jobs এবং data sources

| Source / Worker | Existing source of truth | বর্তমানে পাওয়া monitoring data | Gap / সতর্কতা |
|---|---|---|---|
| Meal Request Generation | `meal_request_generation_jobs`, `meal_request_generation_outbox` | status, attempts, availableAt, lockedBy, lockedAt, leaseExpiresAt, lastHeartbeatAt, completedAt, lastError, progress counters | Job-level duration-এর জন্য স্থায়ী startedAt নেই; createdAt enqueue time, তাই সেটিকে start time ধরে duration গণনা করা যাবে না। |
| Meal Request Approval | `meal_request_approval_jobs`, `meal_request_approval_job_items` | status, total/processed/approved/skipped/failed counters, startedAt, completedAt, lastHeartbeatAt, lockedBy, leaseExpiresAt, retryCount, nextRetryAt, errorCategory/code/diagnosticRef; item-level attempt/lease/error | ইতিমধ্যে সবচেয়ে পরিপূর্ণ observable job source। Adapter-এ parent ও item counters double count করা যাবে না। |
| Current Bill Bulk | `current_bill_jobs` | jobStatus, totalCount, nextIndex, createdCount, skippedCount, lockedAt, lastError | attempts, worker ownership, lease expiry, last heartbeat, startedAt এবং completedAt নেই। Worker error catch বর্তমানে log করে; job-এর lastError reliably update করে না। |
| Current Bill Notification Transfer | `current_bill_bulk_outbox` | status, attempts, lockedAt, lastError, notificationId, completedAt | `lockedAt` timeout ব্যবহার করে; সাধারণ lease/lockedBy contract নেই। এটি notification pipeline-এর নিজস্ব source হিসেবেই থাকবে। |
| Meal Notification | `meal_request_notification_outbox` | Persistence status/attempt/lease/error + আলাদা realtime ও push status/attempt/lease/error/completion | তিনটি channel-এর lifecycle পৃথকভাবে দেখাতে হবে; এগুলোকে একটি status-এ collapse করলে partial failure ঢাকা পড়বে। |
| General Notification | `notification_outbox` | Fanout, persistence, realtime, push — প্রত্যেক stage-এর পৃথক status, attempts, availableAt, lockedBy, lockedAt, leaseExpiresAt, lastError ও completedAt | এটি Meal Notification pipeline নয়। Stage-level backlog ও failure আলাদা adapter-এ aggregate করতে হবে। |
| Meal Scheduler | `meal_request_scheduler_locks` | Scheduler owner, lease, last scheduled date; schedule execution log | Scheduler lease/automation trigger health; Generation/Approval job-এর completion status-এর সঙ্গে গুলিয়ে ফেলা যাবে না। |
| Subscription Expiry | Subscription table + `expireSubscriptions.job.ts` | Expired row count Pino log-এ; immediate run + hourly interval | Durable run history নেই; worker/task runtime metadata দরকার। |
| Cleanup jobs | Refresh token, notification outbox, current bill, khala bill, push subscription, unverified user tables | Cron schedule + success/failure logs | সাধারণ cron task-গুলো business Job table নয়; runtime status/last run হিসেবে দেখাতে হবে। |

### 2.3 গুরুত্বপূর্ণ code-level findings

1. **`src/utils/metrics.ts` persistent metric store নয়।** Counter/Gauge/Histogram process memory-তে থাকে; প্রতি ৩০ সেকেন্ডে Pino log করে map clear হয়। API process অন্য process-এর metric map পড়তে পারে না। তাই এটিকে dashboard-এর source of truth করা যাবে না।
2. `recordWorkerHeartbeat` Generation, Approval ও notification worker flow-এ ব্যবহার হয়েছে; কিন্তু এটি memory gauge। DB-তে persistent worker online/offline presence তৈরি করে না।
3. `recordJobQueued` / `recordJobProcessing` helper থাকলেও সেগুলো durable queue state-এর বিকল্প নয়। Job counts source tables থেকেই গণনা করতে হবে।
4. **Current Bill bulk worker-এর lifecycle gap আছে:** `startCurrentBillBulkWorker()` cron schedule তৈরি করে, কিন্তু task reference/stop function নেই। `jobs/index.ts`-এর `stopAllJobs()`-এ এর stop counterpart নেই। Graceful shutdown-এ in-flight batch ও scheduler stop নিশ্চিত করতে হবে।
5. Current Bill bulk worker-এর error catch শুধু logger ব্যবহার করে। কোনো claimed job-এর error/attempt state DB-তে সংরক্ষিত না হলে dashboard শেষ error বা recovery history নির্ভরযোগ্যভাবে দেখাতে পারবে না।
6. `CurrentBillJob`-এ fixed stale-lock timeout আছে; Generation/Approval-এর মতো explicit lease ownership নেই। Monitoring-এর জন্য এই contract additive migration ও focused worker update দিয়ে উন্নত করতে হবে।
7. `server.ts`-এ startup এবং graceful shutdown আলাদা করে করা হয়েছে। নতুন worker heartbeat registry অবশ্যই role-aware startup ও graceful shutdown-এ register/unregister হবে।
8. `src/utils/logger.ts`-এ Pino redaction আছে। তবু API response-এ raw stack, credentials, authorization headers, gateway payload বা unbounded lastError expose করা যাবে না।
9. `AuditLog` immutable এবং বর্তমানে settlement/payment method/module access-এর মতো business action-এর জন্য। Heartbeat বা প্রতিটি job transition সেখানে লেখার প্রয়োজন নেই।
10. `PRODUCTION_DEPLOYMENT_GUIDANCE.md` অনুযায়ী API/worker process আলাদা deployment-এ চলতে পারে। Monitoring-কে শুধু current API process-এর memory বা in-process scheduler দেখে সিদ্ধান্ত নেওয়া যাবে না।

---

## 3. Architecture decision

### 3.1 Centralized control plane, decentralized source of truth

প্রস্তাবিত flow:

```text
System Owner Client
        |
        v
System Monitoring API (auth + systemOwnerAccess)
        |
        v
Monitoring Service / Aggregator
        |
        +--> Worker Registry Repository
        |
        +--> Background Job Source Adapters
        |       +--> Generation Jobs
        |       +--> Approval Jobs / Items
        |       +--> Current Bill Jobs
        |       +--> Meal Notification Outbox (separate)
        |       +--> General Notification Outbox (separate)
        |
        +--> Future Monitoring Adapters
                +--> Payment & Subscription
                +--> Financial Integrity
                +--> DB / Infrastructure
                +--> Security / Auth
                +--> Tenant Health
                +--> Realtime / API
```

**মূলনীতি:** প্রতিটি business module তার নিজস্ব status, transaction, retry ও outbox logic-এর owner থাকবে। Monitoring adapter শুধু read-only normalized projection তৈরি করবে। একাধিক source-এর original status-কে database-এ নতুন করে copy করে দ্বিতীয় job queue বানানো হবে না।

### 3.2 নতুন Monitoring module-এর প্রস্তাবিত structure

Existing module naming ও layering অনুসরণ করে নিচের structure প্রস্তাবিত। কাছাকাছি module-এর naming/export convention দেখে implementation-এর সময় সামান্য adjust করা যাবে; একই responsibility-এর duplicate file তৈরি করা যাবে না।

```text
server/src/modules/systemMonitoring/
├── systemMonitoring.route.ts
├── systemMonitoring.controller.ts
├── systemMonitoring.service.ts
├── systemMonitoring.repository.ts
├── systemMonitoring.interface.ts
├── systemMonitoring.validation.ts
├── workers/
│   ├── systemMonitoringWorker.model.ts
│   ├── systemMonitoringWorkerRegistry.service.ts
│   └── systemMonitoringWorker.repository.ts
├── jobs/
│   ├── jobMonitor.interface.ts
│   ├── jobMonitor.registry.ts
│   ├── jobMonitor.service.ts
│   └── adapters/
│       ├── mealRequestGeneration.adapter.ts
│       ├── mealRequestApproval.adapter.ts
│       ├── currentBillBulk.adapter.ts
│       ├── mealNotificationOutbox.adapter.ts
│       └── notificationOutbox.adapter.ts
└── alerts/
    ├── monitoringAlert.model.ts
    ├── monitoringAlert.service.ts
    └── monitoringAlert.repository.ts
```

- `systemMonitoring.service.ts` orchestrator; এখানে raw SQL বা সব module-এর business rule জমা করা যাবে না।
- Adapter registry-তে প্রতিটি source-এর আলাদা query/normalization থাকবে।
- Shared response contract একই হবে; adapter-কে নিজস্ব DB status mapping বজায় রাখতে হবে।
- Worker registry এবং job adapter আলাদা responsibility: Registry process/task জীবিত কি না জানাবে; Job adapter DB-তে থাকা কাজের অবস্থা জানাবে।

### 3.3 Worker presence — durable heartbeat

একটি additive table ব্যবহার করুন: **`system_monitoring_workers`** (নাম final migration design-এ যাচাই করতে হবে)।

প্রস্তাবিত fields:

| Field | Purpose |
|---|---|
| `id` | UUID/unique worker runtime key |
| `instanceId` | এক process-এর worker/task-গুলো group করার UUID |
| `workerName` | Stable logical name, যেমন `meal-request-generation` |
| `workerType` | `batch`, `outbox`, `scheduler`, `cleanup`, `reconciliation` |
| `processRole` | `all`, `api`, `worker` |
| `hostName`, `processId` | Runtime diagnostics |
| `status` | starting / online / stopping / stopped |
| `startedAt`, `lastHeartbeatAt`, `stoppedAt` | Lifecycle timestamps |
| `lastRunStartedAt`, `lastRunCompletedAt` | Last execution timing |
| `lastRunStatus`, `lastDurationMs` | Last execution result |
| `successCount`, `failureCount`, `processedCount` | Runtime counters (non-authoritative; source job tables remain canonical) |
| `lastError` | Sanitized, length-limited diagnostic summary |
| `metadata` | Allow-listed metadata only; never secrets/tokens |

**Identity & liveness rules**

- Process start-এ একবার `instanceId` তৈরি হবে। একই process-এর logical worker/task-এর worker key stable থাকবে; প্রতিটি polling cycle-এ নতুন identity হবে না।
- Worker start হলে `starting/online`, heartbeat interval-এ `lastHeartbeatAt` update, graceful stop-এ `stopping/stopped`।
- API aggregator-এ liveness computed হবে configured heartbeat interval × safety multiplier দিয়ে। উদাহরণ: ১৫ সেকেন্ড interval এবং ৩ interval-এর বেশি heartbeat না এলে `stale/offline`; exact threshold env config ও operational test দিয়ে স্থির হবে।
- Process crash হলে shutdown update হবে না; heartbeat stale হওয়াই offline শনাক্ত করার expected mechanism।
- Database heartbeat write failure-এর জন্য bounded retry/logging থাকবে; monitoring heartbeat failure যেন business worker-কে crash না করায়।
- Worker presence-এর জন্য নতুন business queue/cron worker বানানো যাবে না। Existing worker lifecycle-এ register/heartbeat/recordRun hooks যুক্ত হবে।

### 3.4 Job normalization contract

প্রতিটি adapter নিচের common read model return করবে:

- `source`, `jobId`, `jobType`, `tenantId`, nullable `mealSessionId`
- `status`: pending / processing / completed / failed / retry_wait / unknown
- `totalCount`, `processedCount`, `successCount`, `skippedCount`, `failedCount`, nullable `progressPercent`
- `attempts` বা `retryCount` এবং nullable `maxAttempts` (source না দিলে null)
- `workerId/lockedBy`, `lockedAt`, `leaseExpiresAt`, `lastHeartbeatAt`
- `createdAt`, nullable `startedAt`, nullable `completedAt`, nullable `durationMs`
- `lastErrorSummary`, `errorCategory`, `errorCode`, `diagnosticRef`
- derived flags: `isStuck`, `isLeaseExpired`, `isHeartbeatStale`

Rules:

- Source-এ না থাকা field বানিয়ে দেওয়া যাবে না; null/unknown পাঠাতে হবে।
- `createdAt` কখনোই স্বয়ংক্রিয়ভাবে `startedAt` নয়।
- Parent job এবং child item count একই summary-তে double-count হবে না।
- BIGINT identifier response-এ string হিসেবে রাখতে হবে, যদি source বা shared API contract string প্রত্যাশা করে।
- Raw worker lock token, stack trace, full gateway response, sensitive message বা SQL detail return নয়।
- `isStuck` শুধু elapsed time দিয়ে নয়; status + lease/heartbeat + configured SLA মিলিয়ে derive হবে।

---

## 4. Implementation phases

প্রতিটি phase-এর শেষে relevant test, type/build check এবং diff review করতে হবে। Phase শেষ না হলে পরের phase-এ unrelated refactor করা যাবে না।

### Phase 0 — Baseline verification & contract freeze

**উদ্দেশ্য:** implementation শুরু করার আগে current source contract ও worker ownership নিশ্চিত করা।

যাচাই:
- `server/AGENTS.md`, `src/jobs/index.ts`, `src/server.ts`, `src/helpers/permission.ts`।
- Generation, Approval, Current Bill, দুটো Notification Outbox-এর model/service/worker।
- `src/models/index.ts`-এ model registration pattern।
- `src/utils/logger.ts`, `src/utils/metrics.ts`, `configs/env.ts`।
- Existing tests: job progress, generation logic, notification outbox logic/cleanup, shutdown related tests থাকলে সেগুলো।
- Current API role behavior: `PROCESS_ROLE=all/api/worker`।

**Deliverable:** final source registry list, status mappings, alert thresholds, migration field list। এই phase-এ code change নয়।

### Phase 1 — Monitoring contracts & persistence model

**Files:**
- New: `src/modules/systemMonitoring/systemMonitoring.interface.ts`
- New: `src/modules/systemMonitoring/workers/systemMonitoringWorker.model.ts`
- New migration: `src/database/migrations/<timestamp>-create-system-monitoring-workers.js`
- Update: `src/models/index.ts`
- Update: `src/configs/env.ts` (শুধু monitoring heartbeat/retention/threshold setting প্রয়োজন হলে)

**কাজ:**
1. Worker registry model/table তৈরি; stable instance + worker identity, heartbeat, lifecycle, last-run summary store।
2. `createdAt/updatedAt` timestamps ও query indexes নিশ্চিত করা।
3. Migration additive হতে হবে; existing tables drop/rename নয়।
4. `metadata` allow-list ও `lastError` size limit নির্ধারণ।
5. Source-job status enum পরিবর্তন না করে normalization contract লিখে freeze করা।

**Acceptance:**
- নতুন migration existing records touch/delete করবে না।
- Sequelize model `src/models/index.ts`-এ register হবে।
- Worker registry table business job/outbox table-এর foreign key বা lifecycle-এর owner হবে না।

### Phase 2 — Central Worker Registry & runtime hooks

**Files:**
- New: `workers/systemMonitoringWorker.repository.ts`
- New: `workers/systemMonitoringWorkerRegistry.service.ts`
- Update: `src/server.ts`
- Update: `src/jobs/index.ts`
- Update existing worker lifecycle files under `src/jobs/**`।

**কাজ:**
1. Registry API: register, heartbeat, markStopping/Stopped, recordRunStart, recordRunSuccess, recordRunFailure।
2. One process → one `instanceId`; each logical worker/task → stable worker key।
3. Existing worker-গুলোতে lifecycle hook যুক্ত:
   - `mealRequestGenerationWorker`
   - `mealRequestApprovalWorker`
   - `currentBillBulkWorker`
   - `currentBillBulkNotificationWorker`
   - `mealNotification` persistence / realtime / push
   - `notificationOutbox` fanout / persistence / realtime / push
   - Meal request scheduler
   - Subscription expiry ও cleanup cron jobs
4. `PROCESS_ROLE` অনুযায়ী যে worker বাস্তবে start হয় শুধু সেটিই register হবে।
5. Heartbeat interval timer stable ও `unref()` হবে; multiple start হলে duplicate timer/task হবে না।
6. Shutdown-এ আগে নতুন cycle বন্ধ, active cycle drain, registry stopped update, তারপর DB close।
7. `currentBillBulk.worker.ts`-এ cron task reference + `stopCurrentBillBulkWorker()` যোগ করে `stopAllJobs()`-এ অন্তর্ভুক্ত করতে হবে। এটি monitoring-এর পাশাপাশি বিদ্যমান graceful shutdown gap ঠিক করবে।

**Acceptance:**
- এক worker-এর duplicate registry row তৈরি হবে না।
- idle worker-ও heartbeat দিয়ে online থাকবে।
- process kill/crash হলে heartbeat threshold অনুযায়ী offline দেখাবে।
- monitoring write failure-এর কারণে core processing থামবে না।
- SIGTERM/SIGINT-এ worker graceful stop এবং in-flight cycle wait প্রমাণিত হবে।

### Phase 3 — Job-source adapters & Current Bill observability gap closure

**Files:**
- New: `jobs/jobMonitor.interface.ts`, `jobs/jobMonitor.registry.ts`, `jobs/jobMonitor.service.ts`
- New adapters: Generation, Approval, Current Bill, Meal Notification Outbox, General Notification Outbox।
- Update: `currentBill/currentBillJob.model.ts`
- Update: `jobs/currentBill/currentBillBulk.worker.ts`
- Update: Current Bill job migration + model as required।

**Adapter implementation order:**

1. **Generation adapter:** existing job status, progress, attempts, lease, worker, heartbeat, error, completedAt read করবে। Missing `startedAt` না থাকলে প্রথমে field add/backfill policy নির্ধারণ; `createdAt` দিয়ে start duration অনুমান নয়।
2. **Approval adapter:** parent job summary এবং item-level failures আলাদা section/optional drill-down; source already stores startedAt/completedAt, heartbeat, lease, retry and diagnostics।
3. **Current Bill Bulk adapter:** monitoring-ready lifecycle-এর জন্য additive fields প্রয়োজন অনুযায়ী `attempts`, `lockedBy`, `leaseExpiresAt`, `lastHeartbeatAt`, `startedAt`, `completedAt` যোগ করুন। Existing `lockedAt` semantics না বুঝে সরাসরি rename/drop নয়। Worker claim/renew/release/failure update transaction-safe করতে হবে; error হলে lastError ও retry attempt persist হবে। Existing nextIndex/idempotency/unique constraint behaviour অক্ষত থাকবে।
4. **Meal Notification adapter:** base persistence এবং realtime/push channel আলাদা counts ও stage durations।
5. **General Notification adapter:** fanout/persistence/realtime/push stages আলাদা counts, backlog age, attempts, lease expiry, failures। Meal pipeline-এর সঙ্গে data merge নয়।
6. **Current Bill bulk outbox:** transfer stage-এর own status/attempts/error/backlog আলাদা দেখাবে; এটিকে current bill main job success-এর সমান ধরা যাবে না।

**Metrics:**
- Pending backlog, processing, completed/failed (time window), retry count।
- Oldest pending age, processing age, expired lease count।
- Per source worker throughput, average/p50/p95 duration (timestamps/sample থেকে)।
- Outbox প্রতি-stage pending/processing/failed count।
- Tenant-wise breakdown কেবল filter/drill-down-এ; overview-তে safe aggregate।

**Acceptance:**
- Dashboard aggregate source tables-এর current state-এর সঙ্গে মেলে।
- Worker failure-এ source status ভুলভাবে completed হবে না।
- Retry ও lease expiry গণনা পৃথকভাবে সঠিক।
- Existing job progress endpoint ও business consumer contract unchanged।

### Phase 4 — Read-only Monitoring API

**Files:**
- New: `systemMonitoring.route.ts`, `controller.ts`, `service.ts`, `repository.ts`, `validation.ts`
- Update: `src/routes/index.ts`
- Update: `src/app.ts`

**Authorization (critical):**
- `src/helpers/permission.ts`-এর existing `systemOwnerAccess` ব্যবহার করুন; নতুন ad-hoc role check chain নয়।
- এই router-এর জন্য `auth + systemOwnerAccess` ছাড়া tenant `contextMiddleware`, `moduleSubscriptionAccess`, meal-session middleware যোগ করা যাবে না।
- System Owner global platform role; monitoring overview-এর জন্য `X-Tenant-ID` প্রয়োজন হবে না।
- Tenant scoped view চাইলে query param validate করে explicit filter; client-provided tenant ID কখনো authorization bypass করতে পারবে না।

**Suggested endpoints:**

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/system-monitoring/overview` | Overall health cards + source summary + active alerts |
| GET | `/api/v1/system-monitoring/workers` | Worker instance list, online/stale/offline, role, heartbeat, last run |
| GET | `/api/v1/system-monitoring/jobs` | Cross-source paginated job list with status/type/tenant/date filters |
| GET | `/api/v1/system-monitoring/jobs/:source/:jobId` | Source-aware job detail + progress + attempts + sanitized error |
| GET | `/api/v1/system-monitoring/alerts` | Alert history/current open alerts |

API contract:
- Existing `sendResponse` এবং `ApiResponse` format reuse।
- Pagination query shared `getPaginationQuery` pattern বা validation-equivalent contract; maximum page size বাধ্যতামূলক।
- Date/time ISO 8601; timestamp interpretation consistent with `APP_TIMEZONE`।
- Overview response bounded aggregate; এক request-এ unbounded source rows fetch নয়।
- Query filters validated; unsupported source/status হলে 400।
- API read-only থাকবে; retry/cancel/replay controls আলাদা authorization+audit review ছাড়া যোগ নয়।

**Acceptance:**
- System Owner authenticated হলে global monitoring access পাবে।
- অন্য role 403; unauthenticated 401।
- Tenant context missing হলে System Owner monitoring ভাঙবে না।
- API response-এ secret, raw stack, private notification message বা unbounded DB diagnostics থাকবে না।

### Phase 5 — Alert rules & alert lifecycle

**Files:**
- New: `alerts/monitoringAlert.model.ts`, repository/service
- New additive migration for alert history, যদি durable acknowledgement/history Phase 1 release-এ scope-এ থাকে।
- Worker registry এবং adapter থেকে normalized detector input।

প্রথম Worker Monitoring alert types:

| Alert | Suggested initial condition |
|---|---|
| Worker offline | Expected worker-এর lastHeartbeatAt freshness window পার হয়েছে |
| Worker heartbeat stale | last heartbeat warning threshold পার হয়েছে কিন্তু offline threshold নয় |
| Stuck job | processing + lease expired / heartbeat stale |
| Queue backlog high | source-specific pending count threshold বা oldest age threshold অতিক্রম |
| Repeated job failure | নির্ধারিত window-তে failed/retry count threshold অতিক্রম |
| Worker failure rate high | source-specific failure ratio threshold অতিক্রম |
| Scheduler missed run | expected schedule window পার হলেও run/lease update হয়নি |

Rules:
- Threshold config/env বা typed config-এ থাকবে; controller-এ hardcode নয়।
- Alert key deterministic হবে (source + worker/job + alert type); repeated poll duplicate alert তৈরি করবে না।
- Alert state: open → acknowledged → resolved; resolution কারণ ও timestamps।
- False positive এড়াতে minimum observation window, grace period ও stale threshold থাকতে হবে।
- Alert scanner bounded interval-এ চলবে; API request প্রতি expensive full-table scan নয়।
- Monitoring alert নিজেই failure করলে Pino structured log/health status-এ প্রকাশ পাবে।

### Phase 6 — Query performance, security & operational hardening

- Existing source indexes verify; query plan/EXPLAIN ছাড়া blind index নয়।
- Missing fields/index additive migration-এ; source-specific status/lease index বজায়।
- Overview query bounded এবং concurrent source scan সীমিত; DB pool usage বিবেচনা।
- Error text truncate + sanitize; auth token/cookie/headers কখনো response নয়।
- System Owner global access; tenant ID filter is query scope only, permission proof নয়।
- API rate limit existing global limiter-এর অধীনে থাকবে; poll frequency client contract-এ সীমিত।
- Metrics aggregation raw event/notification content পড়বে না।
- Alert threshold ও retention policy documented; old worker rows/alerts cleanup policy explicit।
- `metrics.ts`-এর in-memory helpers optional operational counters হিসেবে থাকুক; persistent API contract-এর সঙ্গে একীভূত বলে ধরে নেওয়া যাবে না।

### Phase 7 — Verification, rollout & completion

**Tests:**

1. Unit: status mapping, progress percent, duration, lease-expired/stuck rules, heartbeat freshness, alert key dedupe।
2. Adapter tests: each source empty/non-empty, null timestamps, failed/retry, multiple notification stages।
3. Authorization tests: no token, normal tenant user, manager/admin, systemOwner।
4. Tenant isolation: cross-tenant global System Owner view expected; tenant filter malformed/overflow rejection; any future tenant-specific actor scope protected।
5. Integration: MySQL row lock / SKIP LOCKED query, Current Bill lease/retry state, concurrent worker claim, stale lease recovery।
6. Lifecycle: start once, duplicate start prevention, heartbeat update, graceful stop, simulated crash/stale row।
7. API: pagination bounds, filter combinations, stable response shape, redacted diagnostics।
8. Existing tests: generation/approval/outbox/settlement suites unaffected।

**Commands (server directory):**
```bash
npm test
npm run build
# প্রয়োজন অনুযায়ী targeted integration test
npm run test:integration
```

এছাড়া `git diff --check`; migration apply/rollback staging database-এ verify। Test/DB access না থাকলে সেগুলো pass হয়েছে দাবি করা যাবে না।

**Rollout order:**
1. Backup + additive migration।
2. Model/API code deploy with monitoring feature disabled or safe read-only fallback।
3. Process startup-এর সঙ্গে heartbeat registration।
4. Worker heartbeat & API data validate।
5. Background job overview enable।
6. Threshold observe করে alert চালু; প্রথমে warning-only।
7. Production traffic ও DB query load monitor করে threshold tune।

---

## 5. Future monitoring domain integration contract

পরবর্তী ৭টি domain একই control plane-এ adapter হিসেবে যুক্ত হবে; existing source-of-truth-এর ownership বদলাবে না।

| Monitoring domain | Primary source of truth (existing module/table family) | Future adapter responsibility |
|---|---|---|
| Notification Health | `notification_outbox`, `meal_request_notification_outbox`, `current_bill_bulk_outbox`, notification/push modules | Per-pipeline stage backlog, failure, latency, stale lease, push provider outcome |
| Payment & Subscription | `payments`, `subscriptions`, payment gateway/service, expiry job | Pending/failed/expired payment, subscription expiry/renewal lifecycle; amount/status authoritative source থেকে |
| Financial Integrity | `settlements`, confirmations, deposits, current/khala bills, expenses, monthly calculations, `audit_logs` | Reconciliation mismatch, duplicate/idempotency anomaly, unresolved dispute, calculation integrity |
| Database & Infrastructure | Sequelize pool/config, MySQL connection/query health, Redis Socket adapter/rate-limit usage, process runtime | DB connectivity/latency/pool saturation, Redis degradation, memory/CPU/event-loop where runtime telemetry available |
| Security & Authentication | auth/refresh-token/rate-limit/user activity logs, security-related audit events | Refresh failures, suspicious rate-limit spikes, token/auth error trend; token/session secrets কখনো expose নয় |
| Tenant Health | tenants, tenant memberships, module access, subscriptions, tenant-scoped jobs/outboxes | Tenant activity/error/backlog, noisy-neighbour signals, inactive/expired/over-limit state |
| Realtime & API Health | Express request logs/metrics, Socket.IO runtime, realtime relay/outboxes | API latency/error rate, socket connections, relay lag, event delivery/degradation |

প্রতিটি domain module-এর নিজস্ব adapter, typed response এবং alert rules থাকবে। Central service শুধু summary compose করবে। ভবিষ্যৎ domain যোগ করতে Generation/Approval/Notification-এর existing tables rewrite করতে হবে না।

---

## 6. Reusable utilities ও code duplication নিষেধাজ্ঞা

Implementation-এ আগে থেকে থাকা নিচের code reuse বাধ্যতামূলক:

- `src/helpers/permission.ts` → `systemOwnerAccess`।
- `src/middlewares/asyncHandler.ts`, `validate.middleware.ts`, `globalErrorHandler.ts`।
- `src/utils/sendResponse.utils.ts`, `ApiError.ts`, `ApiResponse.ts`, `logger.ts`।
- `src/common/repo/base.repository.ts` ও Sequelize transaction/repository conventions।
- `src/configs/env.ts` + `src/configs/time.ts` / existing date utilities।
- `src/modules/mealRequestGenerationJob/**`, `mealRequestApprovedJob/**`, `notification/**`-এর existing status/progress/retry/lease logic — copy নয়; adapter দিয়ে read/normalize।
- Existing `src/utils/metrics.ts` helper শুধু যেখানে runtime diagnostic counter হিসেবে বাস্তব value আছে; API persistence substitute নয়।

**অবশ্যই এড়িয়ে চলবেন:**
- প্রতিটি source-এর জন্য আলাদা duplicate Job table।
- দ্বিতীয় Notification Outbox বা central queue।
- Controller-এ SQL/Sequelize business query।
- প্রতিটি worker-এ আলাদা ভিন্ন heartbeat implementation।
- Existing status enum rename/merge।
- unbounded query, per-row N+1 lookup বা raw error dump।

---

## 7. Final acceptance checklist

- [ ] System Owner-only, tenant-independent monitoring API।
- [ ] Worker online/offline status durable heartbeat থেকে।
- [ ] Worker identity stable এবং process role aware।
- [ ] Generation, Approval, Current Bill bulk jobs unified read model-এ।
- [ ] Meal Notification ও General Notification pipeline পৃথক stage-এ দৃশ্যমান।
- [ ] Pending/processing/completed/failed, stuck age, retry, last error ও duration যথাযথভাবে দেখা যায়।
- [ ] Worker throughput source data/consistent counters থেকে দেখা যায়।
- [ ] Current Bill bulk job error/lease/attempt metadata durable হয়।
- [ ] সব worker graceful shutdown-এ stop/drain হয়; বিশেষ করে Current Bill bulk worker।
- [ ] Alerts deduplicated, threshold based, recoverable।
- [ ] API bounded, paginated, redacted এবং indexed।
- [ ] Existing business job endpoints, status transitions এবং notification semantics অক্ষত।
- [ ] Unit/integration/auth/lifecycle tests ও build verified।
- [ ] Future monitoring domain adapter দিয়ে যুক্ত করা যায়; duplicate pipeline প্রয়োজন হয় না।

**Implementation priority:** Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7।  
প্রথম release-এ Background Job & Worker Monitoring ছাড়া অন্য monitoring domain implement করবেন না; future domain-এর architecture boundary এই plan-এ নির্ধারিত থাকবে।
