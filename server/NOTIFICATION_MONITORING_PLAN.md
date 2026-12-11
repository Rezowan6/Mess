# System Owner Notification Control Center — Server Implementation Plan

> **Repository:** `Rezowan6/Mess`  
> **Target branch:** `notification-monitoring`  
> **Scope:** Backend only — System Owner Notification Control Center  
> **Status:** Planning document; implementation has not started  
> **Primary rule:** Preserve the General Notification Outbox and Meal Request Notification Outbox as two independent pipelines. Build one monitoring and operations layer over them; do not merge their tables, workers, state machines, or delivery logic.

---

## 1. Master Implementation Prompt

Act as a senior backend engineer working inside this existing production-oriented multi-tenant SaaS codebase.

Implement the **System Owner Notification Control Center** in phases, strictly following this document and the repository's `server/AGENTS.md`.

Before each phase:
1. Read this plan and the exact source files named in that phase.
2. Trace callers, route middleware, model registration, worker ownership, transaction boundaries, migrations, and existing tests.
3. Confirm the current implementation still matches the assumptions below. If it differs, update the plan/implementation to match the actual code rather than forcing an assumed design.
4. Report the exact current flow, root issue, files to change, and intended minimal changes before coding.

During implementation:
- Use strict TypeScript, ESM imports, existing Express/Sequelize/module conventions, Zod validation, `ApiError`, `asyncHandler`, `sendResponse`, existing logger, and existing repository/service patterns.
- Keep controllers thin. Put query composition and orchestration in services; put SQL/Sequelize access in repositories.
- Reuse the existing centralized `systemOwnerAccess` policy from `server/src/helpers/permission.ts`. Do not invent an ad-hoc role check or require tenant membership for global System Owner endpoints.
- Never trust a client-supplied actor ID. The actor must come from the authenticated `req.user`. Validate and scope all requested tenant/member/entity IDs on the server.
- Do not change notification creation business logic, event keys, payloads, delivery ordering, worker cadence, retry/backoff settings, retention policy, or existing tenant-facing notification APIs unless a narrowly required and separately justified compatibility change is approved.
- Do not introduce a third notification delivery pipeline. The monitoring module is an operations/read-model layer, not a new dispatcher.
- Do not run General pipeline operations against Meal rows or Meal operations against General rows. Dispatch by explicit `source` and source-specific identifiers.
- Do not report a notification as wholly failed just because one optional delivery channel failed. Return aggregate outcome and each stage/channel independently.
- Every System Owner mutation must be authorized, validated, concurrency-safe, idempotent where applicable, and audited through the existing AuditLog module.
- Use migrations for schema changes. Never rely on Sequelize `sync` to alter production schema.
- Add tests for success, failure, tenant isolation, source isolation, concurrency, idempotency, invalid states, and worker compatibility.
- Run relevant tests, typecheck/build, lint (if configured), and `git diff --check`. Do not claim a check passed unless it was actually run.
- Do not touch client code or generate client implementation instructions in this file.

**Completion definition:** all phases and acceptance criteria in this document are implemented and verified; both original pipelines still work independently; global monitoring can accurately inspect both; safe stage-level recovery is available; all System Owner operations are audited; and no unresolved backend TODO remains for this feature.

---

## 2. Repository Analysis — Current Architecture

### 2.1 Existing General Notification pipeline

Primary files:
- `server/src/modules/notification/notification.model.ts`
- `server/src/modules/notification/notification.service.ts`
- `server/src/modules/notification/notification.repository.ts`
- `server/src/modules/notification/notificationOutbox.constants.ts`
- `server/src/modules/notification/notificationOutbox.model.ts`
- `server/src/modules/notification/notificationOutbox.repository.ts`
- `server/src/modules/notification/notificationOutbox.logic.ts`
- `server/src/modules/notification/notificationOutbox.service.ts`
- `server/src/jobs/notification/notificationOutbox.worker.ts`
- `server/src/jobs/notification/deleteExpiredNotificationOutbox.job.ts`
- `server/src/jobs/index.ts`
- `server/src/database/migrations/20261208210400-create-notification-outbox.js`
- `server/src/database/migrations/20261111000000-add-notification-outbox...` (verify exact migration names from the current migration directory; do not assume this example filename exists)

Observed structure:
- Shared table: `notification_outbox`.
- Event audience supports a direct user or active tenant-member fan-out.
- Four independently tracked stages: `fanout`, `persistence`, `realtime`, and `push`.
- Each stage has its own status, attempt count, availability time, lock/lease fields, last error, and completion time.
- General outbox uses a unique `eventKey`; child records can refer to a parent event through `parentEventId`.
- The worker has separate stage processors and uses database row locking/leases, bounded batches/concurrency, retry delay, and maximum attempts.
- Persistence links an outbox row to a persisted `notifications` row through `notificationId`.
- Realtime and Push are independent delivery channels after persistence.
- Existing cleanup is retention-based and transaction-safe; it removes only eligible terminal rows after its configured retention window and handles child/parent ordering.

Important interpretation:
- `fanoutStatus` is a General-pipeline stage. It has no equivalent stage in the Meal pipeline.
- A General outbox row is not necessarily equivalent to exactly one persisted notification: active-member fan-out may create child rows/recipient notifications. The monitoring read model must not double-count parent events, child events, and persisted notifications as if they were three separate user notifications.
- General stage status must be read from its own row and not inferred from the persisted notification row.

### 2.2 Existing Meal Request Notification pipeline

Primary files:
- `server/src/modules/mealRequestNotification/mealRequestNotification.constants.ts`
- `server/src/modules/mealRequestNotification/mealRequestNotification.logic.ts`
- `server/src/modules/mealRequestNotification/mealRequestNotificationOutbox.model.ts`
- `server/src/modules/mealRequestNotification/mealRequestNotificationOutbox.repository.ts`
- `server/src/jobs/mealRequest/mealNotificationOutbox.worker.ts`
- `server/src/modules/mealRequest/mealRequest.service.ts` (trace actual enqueue call sites)
- `server/src/database/migrations/20261117120000-create-meal-request-notification-outbox.js`
- `server/src/modules/mealRequestNotification/MEAL-NOTIFICATION-OUTBOX.md`

Observed structure:
- Dedicated table: `meal_request_notification_outbox`.
- It stores meal-request event context: `eventKey`, `eventType`, `mealRequestId`, `tenantId`, `mealSessionId`, `userId`, `actorId`, `actorType`, notification type/title/message.
- Persistence has its own primary `status` state machine: `pending`, `processing`, `notification_created`, `completed`, `failed`.
- Realtime and Push have their own channel status, attempts, available-at, lock/lease, last-error, and completion fields.
- Persistence creates the notification using the stable source event key; notification uniqueness protects against duplicate persistence on retry.
- Meal pipeline also emits Meal-domain invalidations. These are not equivalent to General outbox realtime notification invalidations.
- The worker is started separately from General workers in `server/src/jobs/index.ts`.
- Meal outbox is intentionally specialized and must remain so.

Important interpretation:
- Meal does **not** have General's fanout stage. Do not fabricate a Meal fanout stage in the API or database.
- Meal persistence status `notification_created` is an intermediate state, not automatically equivalent to General `completed`.
- Meal realtime/push channel failures must remain independent of persistence completion.
- Preserve Meal Request domain invalidations and existing event semantics when adding monitoring/retry support.

### 2.3 Existing AuditLog architecture

Primary files:
- `server/src/modules/auditLog/auditLog.model.ts`
- `server/src/modules/auditLog/auditLog.interface.ts`
- `server/src/modules/auditLog/auditLog.validation.ts`
- `server/src/modules/auditLog/auditLog.repository.ts`
- `server/src/modules/auditLog/auditLog.service.ts`
- `server/src/modules/auditLog/auditLog.controller.ts`
- `server/src/modules/auditLog/auditLog.route.ts`
- `server/src/helpers/permission.ts`

Observed structure:
- AuditLog is append-only: model hooks reject update and delete.
- Audit actions and entity types are closed enums/constants and are reflected in the database migration. New notification-monitoring audit actions/entity types therefore require coordinated model/constants + migration changes.
- `AuditLog.tenantId` and `actorId` are nullable; the existing service validates IDs and redacts sensitive keys in old/new JSON values.
- Existing AuditLog query endpoints are tenant-oriented. Their System Owner access uses an explicitly selected tenant context. Do not reuse that tenant-scoped controller flow as a global monitoring API.
- The existing permission helper exposes `systemOwnerAccess` as authenticated System Owner-only access without tenant membership. Use it for the new global endpoints.

### 2.4 App and job registration

- `server/src/app.ts` mounts routers explicitly and applies subscription middleware to many tenant modules. The new global monitoring router must be mounted explicitly and must not be wrapped in tenant module-subscription middleware.
- `server/src/routes/index.ts` is the central router export registry.
- `server/src/jobs/index.ts` starts and stops the two notification pipelines separately. Monitoring must not replace or merge these worker registrations.
- Existing global API rate limiting and global error handling already apply in `app.ts`.

### 2.5 Existing constraints to preserve

- MySQL/Sequelize is the current database stack.
- Both outbox workers depend on row locking / `SKIP LOCKED`; the existing code checks supported database versions. Keep recovery compatible with the same database constraints.
- Use the existing `MEAL_NOTIFICATION_*` environment configuration and worker retry policy. Do not silently add a second set of retry settings.
- Redis is optional for single-instance deployment; Socket.IO and distributed push-rate behavior have deployment-specific considerations documented in the Meal outbox guide. Monitoring must not require Redis.
- Existing notification retention/cleanup must be considered when defining historical visibility. Do not promise indefinite history if source outbox rows are purged.

---

## 3. Target Architecture

```text
System Owner API
      |
      v
Notification Monitoring Module (read model + guarded operations)
      |
      +------------------------------+
      |                              |
      v                              v
General Outbox Adapter         Meal Outbox Adapter
      |                              |
      v                              v
notification_outbox           meal_request_notification_outbox
      |                              |
General workers                 Meal workers
      |                              |
      +---------------+--------------+
                      |
                      v
              Existing notifications
                      |
                      v
               Existing AuditLog
```

The module may normalize records into a common **response DTO**, but it must preserve source-specific fields and state machines. Do not create a combined outbox table or a worker that processes both sources.

### 3.1 Suggested module boundary

Create a dedicated backend module following existing module conventions:

`server/src/modules/notificationMonitoring/`

Expected files (adjust naming to match repository conventions after inspecting nearby modules):
- `notificationMonitoring.route.ts`
- `notificationMonitoring.controller.ts`
- `notificationMonitoring.service.ts`
- `notificationMonitoring.repository.ts` (or source-specific repositories/adapters if that keeps SQL clearer)
- `notificationMonitoring.validation.ts`
- `notificationMonitoring.interface.ts`
- `notificationMonitoring.logic.ts` (only for pure normalization/state helpers)

Do not create an unnecessary generic framework. Keep source-specific queries explicit and readable.

### 3.2 Source identity and normalized response contract

Every monitoring record must carry:
- `source`: `general` or `meal`
- `sourceEventId`: ID from the correct outbox table
- `eventKey`
- `tenantId`
- `userId` where applicable
- `notificationId` where persistence has produced one
- `notificationType`, title, and message where safe/available
- `createdAt`, `updatedAt`
- source-specific event metadata (meal request/session/date/event type for Meal; audience/parent/child/fanout cursor for General where relevant)
- a stage/channel breakdown with status, attempt count, last error, next available time, lock/lease information where safe, and completion time.

Do not use a bare `id` as a cross-pipeline identifier. The same numeric ID may exist in both tables. Any detail/retry request must include `source` and `sourceEventId`.

### 3.3 Aggregate outcome rules

Expose both:
1. **Pipeline/source status** — the source's own lifecycle status.
2. **Delivery channel statuses** — persistence, realtime, and push independently; General additionally exposes fanout.

Define aggregate labels in pure tested logic. Examples:
- `processing`: one or more relevant stages are processing.
- `pending`: at least one required stage is pending and none is failed.
- `partially_failed`: one or more stages failed while another relevant stage completed or is still active.
- `failed`: a required pipeline stage reached terminal failure and no safe stage remains active; keep the individual channel statuses visible.
- `completed`: all required stages are terminal-success according to that source's rules.
- `completed_with_delivery_issue`: persistence succeeded but an optional realtime/push channel failed or was skipped. This is a monitoring summary, not a mutation of source state.

Do not collapse `skipped` into `failed`. A missing/disabled push subscription may be a legitimate skipped outcome depending on the existing worker result. Distinguish `skipped`, `not_applicable`, and `unknown` in the normalized DTO where necessary.

---

## 4. API Contract

Base path:

`/api/v1/system-owner/notification-monitoring`

All endpoints:
- use `systemOwnerAccess` only;
- do not require `X-Tenant-ID` for global overview/list endpoints;
- do not pass through tenant module-subscription access;
- validate every query and path parameter with strict Zod schemas;
- use bounded pagination (maximum 100);
- support date filters with explicit inclusive/exclusive semantics documented in validation;
- use stable ordering (`createdAt` plus source ID as tie-breaker);
- return the existing `sendResponse` envelope and pagination metadata.

### 4.1 Read endpoints

| Method | Route | Purpose |
|---|---|---|
| GET | `/overview` | Global totals and stage/channel statistics across both sources |
| GET | `/notifications` | Unified paginated monitoring list; source filter: `all/general/meal` |
| GET | `/notifications/:source/:sourceEventId` | Exact source-aware outbox detail |
| GET | `/tenants` | Tenant-wise notification totals/status summary |
| GET | `/tenants/:tenantId` | One tenant's combined summary and paginated notification records |
| GET | `/members/:userId` | Member's notification history across tenants/sources, with tenant context shown |

List filters (as relevant):
- `source`
- `tenantId`
- `userId`
- `notificationType`
- `aggregateStatus`
- source-specific `stageStatus` / `stage`
- `startDate`, `endDate`
- `page`, `limit`, `sortOrder`

Validation rules:
- `source=all` is valid for list/overview; detail/retry must use a concrete source.
- Stage names must be validated against the selected source. Reject `fanout` for `meal`; reject unknown values.
- Do not accept tenant/member IDs from a request body as authority. They are filters only; access is still System Owner-only and queries must verify the referenced tenant/member exists where needed.
- Date ranges must be valid and start must not be after end.
- Avoid loading all rows into Node memory and sorting them. Use database-side pagination or a safe source-aware pagination strategy.

**Cross-source pagination requirement:** the two tables have independent IDs and timestamps. Do not fetch page N independently from each source and concatenate; that produces incorrect global ordering and totals. Implement a correct strategy (for example, fetch bounded ordered candidates from each source, merge by a stable composite cursor in service, and calculate accurate total counts from each source; or use a carefully parameterized UNION ALL read query with explicit source discriminator). Keep source state columns separate in the mapped result. Add tests for page boundaries and equal timestamps.

### 4.2 Overview metrics

At minimum:
- total source events (with clearly defined counting unit);
- persisted notifications (count actual `notifications` rows, not outbox parent + child rows);
- successfully persisted;
- realtime completed / failed / pending;
- push completed / failed / pending / skipped;
- fanout pending / failed (General only);
- persistence pending / processing / failed;
- partially failed;
- stale/stuck processing;
- counts split by General and Meal;
- counts by tenant and date range where requested.

The response must define whether a card counts source events, recipient outbox rows, or persisted user notification rows. Never mix these units in one total.

A row is **stuck** only by a documented condition, e.g. status is `processing` and its lease has expired, or a pending row has exceeded a configurable/defined age threshold. Do not classify a merely delayed but valid backoff row as stuck. Return the reason and age/lease metadata.

### 4.3 Detail endpoint

Return:
- source identity and original event context;
- source-specific stage/channel state;
- attempt counts and timestamps;
- sanitized last errors (do not expose stack traces, secrets, tokens, provider credentials, or internal sensitive payloads);
- persisted notification link and current notification existence/status if available;
- retry eligibility per stage with a machine-readable reason;
- relevant audit history for this source event.

Do not return push subscription endpoints, encryption keys, VAPID secrets, raw authorization data, or unrelated member private data.

---

## 5. Recovery Design — Critical Safety Requirements

### 5.1 API contract

| Method | Route | Purpose |
|---|---|---|
| POST | `/notifications/:source/:sourceEventId/retry` | Retry the source's currently eligible failed stage(s), using explicit server-derived eligibility |
| POST | `/notifications/:source/:sourceEventId/retry-stage` | Retry one named stage/channel only |
| POST | `/retry-batch` | Retry a bounded, explicitly selected set of source-aware failed events |

Request examples (illustrative contract only; validate with strict Zod):
- Single stage: `{ "source": "general", "stage": "push" }` if source is not already part of the path; prefer source in the path to avoid ambiguity.
- Batch: `{ "items": [{ "source": "meal", "sourceEventId": "123", "stage": "push" }] }`.

Use one canonical contract in implementation; do not accept contradictory source identifiers in both route and body.

### 5.2 Retry must requeue the existing source row

- General retries update only the selected stage's existing General outbox row and its existing stage-specific scheduling/lease fields.
- Meal retries update only the selected Meal outbox row and its existing persistence/channel fields.
- Do not create a new notification, new outbox event, or a duplicate notification row to recover a delivery channel.
- Preserve existing event key/source-event key and persisted `notificationId`.
- For a Push-only retry, persistence and realtime must remain unchanged; for Realtime-only retry, persistence and push remain unchanged.
- A persistence retry is allowed only when the existing source row's state and notification link prove it is safe. If a notification already exists, do not recreate it; reconcile the existing row or reject with a clear reason.
- A General fanout retry is only for a failed eligible fanout row. Never rerun fanout for a direct-user event or a completed fanout.
- Meal has no fanout retry stage.

### 5.3 State eligibility and worker race protection

Before requeue:
1. Start a DB transaction.
2. Select the source row using the correct source repository and a row lock.
3. Verify source identity, current status, attempt count, max attempts, lease/lock state, and stage dependencies.
4. Reject if the stage is completed, skipped, not applicable, currently processing under a valid lease, or otherwise unsafe.
5. Reject if maximum attempts have been exhausted unless a separately specified and tested operator override policy is introduced. Default behavior: no override.
6. Ensure no duplicate retry request can be accepted while another recovery request is active.
7. Reset only the chosen stage's required status/availability/lock/error fields according to that pipeline's established worker claim contract.
8. Preserve historical attempts and last-error evidence in audit data before clearing or replacing mutable current error fields.
9. Commit the requeue and audit record atomically when possible; if the audit write fails, the operation must not silently enqueue an unaudited retry.

Do not hold a DB transaction open while calling Socket.IO, Web Push, Redis, or another external service. The existing workers perform the actual delivery.

### 5.4 Worker compatibility

The current workers claim rows by status, availability, lease expiry, and source-specific predicates. Before writing recovery updates, inspect the full claim and completion methods in both workers. Set fields so the existing correct worker claims exactly the intended row and stage on its next cycle.

Do not:
- call worker-private functions directly from controllers;
- invoke provider push from the HTTP request;
- bypass existing rate limiting;
- alter global worker retry constants;
- set a stage to `processing` from the API;
- clear a valid worker lease;
- retry a successful stage just because a later stage failed.

### 5.5 Batch recovery

- Strictly bound batch size (initial default maximum 50; final value must align with existing worker/database capacity).
- Each item includes `source`, `sourceEventId`, and `stage`; no ambiguous bare IDs.
- Process each item with the same validation/locking logic as single retry.
- Return per-item result: accepted/rejected, reason, audit reference, source identity.
- One invalid item must not make accepted items ambiguous. Prefer per-item transactions and an overall summary.
- Enforce System Owner authorization and rate limits.
- Prevent a batch from crossing source adapters accidentally.

---

## 6. Error Diagnostics and Resolution Guidance

Monitoring should classify errors without pretending every issue is automatically repairable.

Create a pure, tested diagnostic classifier that maps sanitized error text/code and stage to:
- `category`
- `retryable`
- `suggestedAction`
- `requiresConfigurationChange`
- `requiresDataRepair`

Initial categories:
- no active push subscription / expired subscription;
- invalid VAPID or provider configuration;
- temporary push-provider/network error;
- database persistence error;
- missing tenant/member/notification reference;
- invalid or unsupported payload;
- exhausted retry attempts;
- expired worker lease / worker unavailable;
- unknown error.

Rules:
- Do not infer a precise category from vague text; use `unknown` when uncertain.
- No active/expired subscription may be a legitimate no-delivery outcome; verify existing push-service semantics before classifying it as a failure.
- Invalid VAPID/configuration errors need operator/server configuration repair, not repeated retries.
- Temporary provider/network errors may be retried only when current source-stage state allows it.
- Database/data-integrity errors require investigation before retry.
- Never expose secrets or raw provider request details in API responses.
- Suggested actions are guidance only. The backend must not claim that a configuration or data repair has occurred.

---

## 7. Audit and Retry History

Reuse the existing AuditLog service. Do not create a separate audit platform.

### 7.1 Required audit coverage

Record each System Owner action:
- single retry request;
- stage-specific retry request;
- each item in a batch retry;
- retry rejected due to invalid/unsafe state (record only when enough validated source identity exists);
- recovery accepted/requeued;
- administrative resolution/override if such a capability is explicitly added later.

Each audit record should identify:
- actor ID from authenticated request;
- target tenant ID;
- source and source event ID;
- target member ID if available;
- stage;
- before and after status;
- attempt count before and after;
- sanitized reason/error category;
- result and rejection reason;
- request ID, IP address, and user agent using existing conventions.

### 7.2 Audit schema work

Current AuditLog action/entity enums are closed and mirrored in the DB. Add only the minimal notification-specific action/entity values required. Coordinate:
- `AUDIT_LOG_ACTIONS` and `AUDIT_LOG_ENTITY_TYPES` in `auditLog.model.ts`;
- corresponding public types/constants in `auditLog.interface.ts`;
- a forward-only migration that extends the existing MySQL ENUM columns safely;
- tests proving the new actions/entities can be inserted and remain immutable.

Use the source event ID as `entityId` only if the selected AuditLog entity type and ID contract support it. Since both outbox tables may have the same numeric ID, include `source` in structured old/new values and choose entity types that make the identity unambiguous. If this cannot be represented safely, use a stable audit entity identity strategy rather than silently colliding records.

AuditLog's `tenantId` should be the target tenant for tenant-specific retries; `actorId` should be the authenticated System Owner. Do not use null tenant IDs for tenant-specific actions.

### 7.3 Retry history UI data contract

Detail API should return chronologically ordered audit records associated with the source + source event ID. Do not expose unrelated audit records or allow the client to choose actor identity.

---

## 8. Phase-by-Phase Implementation Plan

Each phase is independently reviewable. Do not begin the next phase until current phase tests and acceptance criteria pass.

### Phase 0 — Baseline verification and architecture map

**Goal:** Confirm current branch implementation and freeze compatibility boundaries before coding.

Inspect:
- `server/AGENTS.md`
- both outbox models, repositories, constants, logic, worker files, migrations, and the Meal outbox documentation;
- `server/src/modules/notification/notification.model.ts` and repository;
- `server/src/modules/auditLog/*`;
- `server/src/helpers/permission.ts`, `server/src/routes/index.ts`, `server/src/app.ts`;
- `server/src/jobs/index.ts`;
- relevant notification, meal-notification, and cleanup tests.

Tasks:
1. Trace each source from enqueue → persistence → realtime → push.
2. Document exact status transitions and retry eligibility for every stage.
3. Identify which worker owns each stage and how it claims work.
4. Confirm cleanup retention and whether Meal outbox cleanup exists.
5. Verify notification table uniqueness/source-event links and model registration.
6. Verify AuditLog migration strategy and request metadata conventions.
7. Record existing tests and baseline test/typecheck results.

**Deliverable:** concise implementation notes in the PR/phase summary; no production code changes unless a test fixture or baseline issue must be corrected separately.

**Acceptance:**
- No assumptions remain about source stage fields or worker claim conditions.
- No General/Meal pipeline merge is proposed.
- Baseline checks are recorded honestly.

### Phase 1 — Monitoring module foundation, authorization, and DTOs

**Goal:** Add a dedicated server module with secure System Owner-only routing and tested source-aware types.

Tasks:
1. Create `notificationMonitoring` module using the existing route/controller/service/repository/validation layering.
2. Register the router in `server/src/routes/index.ts` and mount it in `server/src/app.ts` at the exact base path.
3. Apply `systemOwnerAccess` at router level. Do not apply tenant subscription middleware or tenant-member context middleware.
4. Define source discriminators, stage unions, query DTOs, source-aware identifiers, normalized status DTOs, and retry-eligibility result types.
5. Add strict Zod schemas for pagination, filters, IDs, source, stage, and date range.
6. Ensure controller uses authenticated System Owner context only for actor identity.
7. Add route authorization and validation tests.

**Acceptance:**
- Non-System Owner receives 403.
- Unauthenticated requests receive existing authentication behavior.
- System Owner can call global endpoints without `X-Tenant-ID`.
- No tenant membership or subscription is required.
- Invalid source/stage/IDs/date ranges are rejected.
- No existing route behavior changes.

### Phase 2 — Read-only source adapters and global monitoring APIs

**Goal:** Deliver accurate global, tenant, member, list, and detail read models without changing either worker.

Tasks:
1. Implement General source queries using `NotificationOutbox` and its repository conventions.
2. Implement Meal source queries using `MealRequestNotificationOutbox` and its repository conventions.
3. Query persisted notifications separately where necessary; preserve source-event relationship and avoid duplicate counting.
4. Implement source-aware detail lookup. A numeric ID without source must never be accepted.
5. Implement global overview with separate General/Meal breakdowns and clearly defined counting units.
6. Implement unified list with correct global ordering, stable tie-breakers, filters, and accurate combined pagination metadata.
7. Implement tenant summaries and tenant-specific details.
8. Implement member history across tenants and sources; show tenant/session context and paginate.
9. Implement stuck detection using valid lease expiry and documented age thresholds.
10. Sanitize error output and omit sensitive push/subscription data.
11. Add indexes only after inspecting actual query plans and existing indexes; provide migration if needed.

**Acceptance:**
- All read endpoints return consistent response envelopes and pagination metadata.
- General rows expose fanout + persistence + realtime + push.
- Meal rows expose persistence + realtime + push and do not expose fanout.
- Global ordering and page boundaries are correct when source IDs overlap or timestamps tie.
- Totals distinguish source events, recipient rows, and persisted notifications.
- Tenant/member filters cannot leak another tenant's records through a join or association.
- Stuck counts exclude valid backoff/pending rows and active unexpired leases.
- Read-only monitoring does not mutate source rows.

### Phase 3 — Stage diagnostics and retry eligibility

**Goal:** Explain what failed and calculate safe recovery eligibility without yet requeueing work.

Tasks:
1. Implement pure source-aware stage-state evaluators.
2. Implement aggregate outcome rules from section 3.3.
3. Implement error diagnostic categories and suggested actions.
4. Implement a retry-eligibility function for each source/stage.
5. Return explicit machine-readable reasons such as `already_completed`, `not_applicable`, `active_lease`, `max_attempts_reached`, `dependency_not_completed`, `notification_already_exists`, or `source_record_not_found`.
6. Include retry eligibility in detail response.
7. Add table-driven tests for every General and Meal stage/status combination.

**Acceptance:**
- Push failure does not change successful persistence/realtime into failed.
- Completed/skipped/not-applicable stages cannot be retried.
- Meal fanout is rejected.
- General stage dependency checks match actual worker behavior.
- Diagnostic classification never claims automatic repair.
- Every eligibility result is deterministic and test-covered.

### Phase 4 — AuditLog extension and immutable retry history

**Goal:** Prepare the existing audit system to record notification operations.

Tasks:
1. Add minimal notification-monitoring audit action and entity values.
2. Add a forward migration extending the AuditLog ENUM values; follow existing migration naming and MySQL compatibility conventions.
3. Update model/interface constants and types.
4. Add a service helper in the monitoring module that calls existing `auditLogService.createAuditLog`.
5. Capture actor, tenant, source, event ID, member, stage, before/after status, attempt counters, result, sanitized error/reason, and request metadata.
6. Ensure audit writes participate in the same transaction as accepted/rejected operation records where possible.
7. Add tests for valid inserts, redaction, immutable behavior, and source disambiguation.

**Acceptance:**
- Every accepted retry request has an immutable audit record.
- Batch retry writes an independently traceable record per item.
- Tenant and actor IDs are correct.
- Secrets and sensitive values are redacted.
- Existing AuditLog actions and endpoints remain compatible.
- Audit failure cannot result in an unaudited retry being queued.

### Phase 5 — Safe single-event and stage-level recovery

**Goal:** Requeue only the selected failed stage on the correct existing worker.

Tasks:
1. Implement General retry adapter with transaction + row lock.
2. Implement Meal retry adapter with transaction + row lock.
3. Re-read and validate stage state immediately before mutation.
4. Apply only the minimal stage-specific status, availability, error, lock, and lease updates needed for the existing worker to claim the row.
5. Preserve event key, notification ID, source linkage, attempt history, and all unrelated stage state.
6. Use existing worker max-attempt and backoff policy. Default: reject exhausted attempts; do not silently reset attempts or bypass max retry.
7. Audit the accepted operation in the same transaction.
8. Add concurrency protection so two System Owner requests cannot enqueue the same stage simultaneously.
9. Add endpoint-level idempotency behavior: repeated requests for an already-requeued/processing stage return a stable conflict/already-queued result and do not increment attempts twice.
10. Do not perform delivery inside the request. The existing source worker executes the retry.

**Acceptance:**
- General Push retry changes only General Push scheduling/state fields.
- Meal Push retry changes only Meal Push scheduling/state fields.
- Persistence retry never creates a duplicate notification when the notification already exists.
- Realtime retry does not re-run persistence or push.
- Completed stages remain untouched.
- Valid active worker leases are never stolen.
- Repeated/concurrent requests cannot create duplicate work.
- Worker processes the requeued item without special controller-to-worker calls.
- Every accepted/rejected action is audited.

### Phase 6 — Batch recovery and operational safeguards

**Goal:** Support controlled recovery for a selected set of failed items.

Tasks:
1. Add strict batch schema with bounded item count.
2. Require source + source event ID + stage for every item.
3. Reuse the same single-item service/transaction path; do not duplicate retry logic.
4. Use per-item results and transactions so partial success is explicit.
5. Add batch-level request metadata and per-item AuditLog records.
6. Add rate limiting or bounded operation safeguards consistent with existing API practices.
7. Ensure duplicate items in one batch are deduplicated/rejected deterministically.
8. Return accepted, rejected, and already-queued counts with per-item reasons.

**Acceptance:**
- Batch size is bounded.
- One invalid item does not hide the result of other items.
- No cross-source ID confusion.
- No duplicate retry enqueue.
- Each accepted item has an audit record.
- Batch processing does not hold one large transaction or block workers.

### Phase 7 — Integration, regression, and production-readiness verification

**Goal:** Prove the Control Center is complete without breaking existing notification delivery.

Tests to add/extend:
- overview aggregation for General + Meal;
- source-aware global pagination and equal-timestamp tie-breaks;
- tenant and member filters;
- source ID collision;
- General fanout/persistence/realtime/push status matrix;
- Meal persistence/realtime/push status matrix;
- partial failure and skipped channel semantics;
- stuck lease detection;
- error redaction and classification;
- System Owner-only access without tenant header;
- retry eligibility matrix;
- General stage retry and Meal stage retry;
- persistence duplicate prevention;
- active lease/concurrent retry conflict;
- batch partial success and duplicate batch item;
- AuditLog transaction rollback and immutable history;
- cleanup/retention interaction;
- worker compatibility after requeue.

Run:
- focused new unit/integration tests;
- existing `notification.service`, `notificationOutbox.logic`, outbox cleanup, and Meal notification tests;
- relevant migration tests or a disposable test database migration cycle;
- server typecheck/build and lint scripts from `server/package.json`;
- `git diff --check`.

Perform a final manual review:
- compare both workers before/after;
- confirm no pipeline merge;
- confirm no changes to normal notification enqueue semantics;
- confirm no client files changed;
- confirm no API endpoint bypasses System Owner authorization;
- confirm every mutation is audited;
- confirm monitoring totals have documented units;
- confirm migrations are forward-only and rollback implications are documented.

**Acceptance:**
- All focused and regression checks pass.
- Existing General and Meal workers still start/stop through the same job lifecycle.
- Normal notification creation and delivery remain unchanged.
- Monitoring and recovery work for both sources.
- No unsafe retry path or unaudited mutation remains.
- No unresolved backend implementation TODO remains for this feature.

---

## 9. Required File Impact Map

This is a planning map, not permission to edit every listed file. Change only files required by the phase after verifying their current contents.

### New module
- `server/src/modules/notificationMonitoring/notificationMonitoring.route.ts`
- `server/src/modules/notificationMonitoring/notificationMonitoring.controller.ts`
- `server/src/modules/notificationMonitoring/notificationMonitoring.service.ts`
- `server/src/modules/notificationMonitoring/notificationMonitoring.repository.ts` and/or explicit source adapters
- `server/src/modules/notificationMonitoring/notificationMonitoring.validation.ts`
- `server/src/modules/notificationMonitoring/notificationMonitoring.interface.ts`
- `server/src/modules/notificationMonitoring/notificationMonitoring.logic.ts`

### Integration points
- `server/src/routes/index.ts`
- `server/src/app.ts`
- `server/src/helpers/permission.ts` — only if the existing `systemOwnerAccess` policy cannot be reused as-is; prefer no change.
- `server/src/modules/auditLog/auditLog.model.ts`
- `server/src/modules/auditLog/auditLog.interface.ts`
- `server/src/modules/auditLog/auditLog.service.ts` — only if a small reusable capability is genuinely needed; prefer calling existing service.
- new migration under `server/src/database/migrations/`
- tests under `server/tests/`

### Existing source files to preserve unless a verified defect requires a minimal change
- `server/src/modules/notification/notificationOutbox.*`
- `server/src/modules/mealRequestNotification/mealRequestNotificationOutbox.*`
- `server/src/jobs/notification/notificationOutbox.worker.ts`
- `server/src/jobs/mealRequest/mealNotificationOutbox.worker.ts`
- `server/src/jobs/index.ts`
- `server/src/modules/notification/notification.service.ts`
- `server/src/modules/mealRequest/mealRequest.service.ts`

Do not refactor these files merely to make the monitoring module look symmetrical. General and Meal are intentionally different.

---

## 10. Non-Goals / Explicitly Out of Scope

- Any client-side page, component, hook, API client, route, or UI implementation.
- Merging General and Meal outbox tables, workers, constants, or state machines.
- Replacing existing notification delivery with a new unified dispatcher.
- Changing notification titles/messages, event keys, notification payloads, or normal creation call sites.
- Automatically changing VAPID, Redis, database, provider, or environment configuration.
- Recreating missing tenant/member records or repairing arbitrary data-integrity issues automatically.
- Changing existing notification cleanup/retention without separate evidence and migration plan.
- Exposing push subscription endpoints, credentials, secrets, or raw provider request data.
- Giving System Owner unrestricted access to unrelated tenant business data.

---

## 11. Final Phase Completion Report Format

At the end of implementation, report:

1. **Completed phases:** phase-by-phase status.
2. **Changed files:** exact paths and why each changed.
3. **API contract:** final routes, query/body schema, response DTO.
4. **Pipeline preservation:** explicit confirmation General and Meal remain separate.
5. **Recovery safety:** stage-specific retry behavior, idempotency, concurrency, max attempts.
6. **Audit:** action/entity migration and recorded fields.
7. **Tests/checks:** exact commands and pass/fail results.
8. **Migration status:** created, executed, and verified (state each separately).
9. **Remaining risks:** only real outstanding items; do not claim completion with unresolved blockers.

**Do not start client-side implementation from this document. The next task will be a separate client-side planning document after the server implementation is completed and verified.**
