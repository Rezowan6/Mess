Server Engineering Rules --- AGENTS.md
MealFlow Engine | Multi-Tenant SaaS Mess Management System
These instructions apply to the entire server/ directory. Follow them
before changing or generating backend code.

1. Project Context
   Repository: Rezowan6/Mess
   Working branch: module/monthly-settlement-payments
   Project: Multi-Tenant SaaS Mess Management System
   Current backend stack:
   Node.js
   TypeScript (strict mode)
   Express.js
   MySQL
   Sequelize v6
   Socket.IO
   Existing cron/background-job infrastructure
   MealFlow Engine objective
   Improve the meal-processing workflow so it can handle large workloads
   reliably:

Generate daily meal requests from active meal preferences.
Automatically approve eligible requests at Maghrib + 5 minutes.
Create meal entries efficiently from approved requests.
Persist member-specific notifications and deliver safe real-time
updates.
Track background-job progress and failures.
Recover safely after worker crashes and retries.
Preserve strict tenant and meal-session isolation.
Support multiple API and worker instances.
The target may eventually include hundreds of thousands or millions of
members. Do not claim a throughput or processing-time target without
representative load tests on the actual infrastructure.

2. Mandatory Repository-First Workflow
   Before making changes:

Read server/AGENTS.md and server/PLAN.md, if present.
Confirm the current branch and inspect the actual checked-out
repository.
Inspect the target module, its callers, imports, related modules,
tests, routes, middleware, models, associations, and migrations.
Inspect existing repositories, BaseRepository, shared helpers,
response/error utilities, constants, and transaction patterns.
Inspect job registration, worker lifecycle, server startup/shutdown,
and Socket.IO room/event handling when relevant.
Inspect package.json, TypeScript configuration, Sequelize version,
MySQL configuration, and existing test scripts.
Search for reusable code before creating a new helper, service,
repository method, middleware, event, or abstraction.
Treat repository code as the source of truth. Never invent method
signatures, permission names, event names, columns, routes, or
response formats.
Do not edit during an analysis-only task. When implementation is
requested, make the smallest coherent change for the requested phase.

3. Existing Backend Architecture
   The project follows a modular Express + TypeScript + Sequelize
   architecture:

server/src/
├── modules/ # Feature modules
├── common/repo/ # Shared BaseRepository
├── configs/ # Environment and database configuration
├── constans/ # Existing constants directory; preserve its spelling/path
├── helpers/ # Tenant context, permission, ID and socket helpers
├── middlewares/ # Authentication, access, validation and error handling
├── models/ # Model exports and association setup
├── routes/ # Central route registration
├── socket/ # Socket.IO setup, events, rooms and realtime constants
├── jobs/ # Scheduled and background jobs
├── types/ # Shared request, scope and pagination types
└── utils/ # Errors, logging, response and other shared utilities
Keep responsibilities separated:

Route: HTTP method/path and middleware composition.
Controller: Read validated request data and trusted context,
call services, and send responses.
Service: Business rules, transaction orchestration, domain
checks, and side-effect coordination.
Repository: Sequelize/database access only.
Model: Database columns, constraints, indexes, and model
configuration.
Validation: Validate untrusted route params, query strings, and
request bodies using the existing project pattern.
Interface/type: Domain and module input/output contracts.
Do not put business logic in controllers or Sequelize query construction
in controllers.

4. TypeScript, ESM and Imports
   Respect the repository's strict TypeScript settings, including
   strict, noUncheckedIndexedAccess, and
   exactOptionalPropertyTypes.
   The project uses ESM ("type": "module") and NodeNext module
   resolution.
   Follow the existing .js import suffix convention, including alias
   imports, for example:
   import { ApiError } from "@/utils/ApiError.js".
   Use the existing @/\* alias for imports from src/.
   Use import type for type-only imports.
   Avoid any. Prefer explicit types, inferred Sequelize types, and
   unknown with safe narrowing.
   Preserve existing filename casing and legacy directory names. Do not
   rename paths as unrelated cleanup.
   This is an Express backend. Do not introduce Next.js-specific APIs
   or conventions.
5. Reuse Existing Shared Infrastructure
   Inspect the actual implementation and signatures before using or
   extending:

BaseRepository in server/src/common/repo/base.repository.ts.
ApiError from ApiError.js.
asyncHandler from asyncHandler.js.
sendResponse from sendResponse.utils.js.
getTenantContext from getTenantContext.helper.js.
getIdParam from getIdParam.helper.js.
Permission helpers from permission.js, including the
existing access helpers.
Existing authentication/access middleware, validation middleware,
logger, date/query helpers, encryption utilities, notification
service, and Socket.IO service.
BaseRepository already provides common CRUD, pagination, aggregate,
and existence operations. Read its source before adding custom
repository methods. Prefer existing options-based methods for Sequelize
options such as transaction, lock, include, and order.

Important: getTenantContext(req) may require membership, user, and
meal-session context. Some tenant-level endpoints intentionally use
access helpers with requireMealSession: false. Inspect the actual
middleware and request-context types; do not bypass middleware or
fabricate context.

6. Authentication, Tenant Isolation and RBAC
   Derive identity from authenticated request context, never from
   client-supplied userId, actorId, or equivalent fields.
   Derive tenant ID from trusted tenant/membership context, not
   arbitrary body or query values.
   Apply existing authentication and access middleware at the route
   boundary. Frontend permission checks are not backend authorization.
   Use existing permission helpers and role constants. Inspect their
   implementation before changing authorization.
   Scope every tenant-owned read, update, and delete by tenant ID, and
   by meal-session ID wherever required by the domain.
   Verify resource ownership and membership before acting on a resource
   ID. Prevent IDOR and cross-tenant access.
   Do not assume manager access permits impersonating a member or
   performing an action reserved for a specific payer/payee.
   Avoid broad Sequelize includes that expose private or sensitive
   fields.
   Never weaken validation, authorization, or tenant isolation to
   improve performance.
7. Routes, Controllers and API Contracts
   Follow established module patterns, including modules such as
   paymentMethod, settlement, and mealSession.
   Controllers should use the existing asyncHandler, context/ID
   helpers, service methods, and sendResponse.
   Preserve established response envelopes, keys, status codes, and
   message conventions unless the requested phase explicitly changes
   the contract.
   Route files should use the existing router and middleware
   composition pattern.
   Register static routes (for example /summary or /history) before
   potentially conflicting dynamic routes (for example /:id).
   Register new routers through the existing central route-registration
   mechanism only.
   Do not pass raw req.body directly into Sequelize updates. Validate
   and whitelist editable fields.
   When changing an API contract, document the old and new formats and
   identify affected frontend integrations. Do not make frontend
   changes unless requested.
8. Sequelize Models, Repositories and Migrations
   Use the existing Sequelize v6 conventions and database instance from
   db.js.
   Keep model declarations, interfaces, database columns, foreign keys,
   associations, and migrations consistent.
   Inspect server/src/models/associations.ts and
   server/src/models/index.ts when adding or changing
   models/associations.
   Create migrations for schema changes. Never rely on
   sequelize.sync() to alter production schema.
   Keep migrations reversible where practical. Do not rewrite
   historical migrations to conceal schema mismatches.
   Do not remove existing data or constraints without a safe migration
   and rollback strategy.
   Use database constraints and unique indexes for invariants that must
   survive concurrent requests.
   Avoid N+1 queries, unbounded list queries, unnecessary eager
   loading, and duplicated pagination logic.
   Use existing pagination types and repository methods. Validate
   page/limit bounds.
   Before adding indexes, inspect query patterns and existing indexes;
   justify the migration and consider write overhead.
9. Transactions, Concurrency and Idempotency
   Use Sequelize transactions for multi-record operations that must
   succeed or fail together.
   Pass the same transaction to every participating repository/model
   write.
   Use row locks for vulnerable read-modify-write state transitions
   where appropriate.
   Keep transactions short and bounded.
   Never make network requests, send email/push notifications, or emit
   success events while a transaction is open.
   Commit first, then perform post-commit side effects, or use a
   durable outbox when delivery guarantees are required.
   Use database uniqueness/idempotency constraints for critical
   operations. Application pre-checks alone do not prevent races.
   Handle unique-constraint conflicts and concurrent state changes with
   clear domain errors.
   Do not rely on in-memory locks for coordination across processes or
   machines.
10. MealFlow Engine --- High-Scale Processing Rules
    These rules apply to meal requests, meal preferences, meal entries, meal
    planning, schedulers, workers, notifications, and their directly related
    models/migrations.

Data processing
Never load all members, preferences, requests, or IDs into
application memory for a large operation.
Use bounded batches and keyset/cursor pagination for large datasets.
Prefer set-based SQL and bulk database operations when they preserve
business rules.
Eliminate N+1 existence checks and per-member database round trips.
Configure batch sizes and worker concurrency; respect the database
connection-pool capacity.
Avoid storing huge member-ID arrays in JSON columns.
Make job progress updates atomic and accurate.
Keep API requests responsive; large bulk operations should use
durable asynchronous jobs when appropriate.
Job reliability
Jobs and workers must be restart-safe, idempotent, tenant-aware, and
safe across multiple instances.
Prevent duplicate scheduled jobs and concurrent processing with
database-backed coordination.
Implement bounded retries with exponential backoff and jitter where
appropriate.
Recover stale worker leases/locks safely.
Support graceful worker shutdown and safe resumption.
Make failed jobs visible and provide a controlled retry/recovery
path.
Do not assume SKIP LOCKED is available. Verify the deployed MySQL
version and Sequelize support first.
Do not run a large workload synchronously inside a cron callback.
Scheduling
Preserve the required business rule: automatic approval occurs at
Maghrib + 5 minutes.
Inspect the existing scheduler, prayer-time calculation, timezone
handling, and daily generation flow before changing it.
Verify whether automatic request generation and approval are
actually orchestrated in the correct order.
Design for missed scheduler execution, process restarts,
daylight/timezone differences, and multiple application instances.
Use existing date/time utilities and configuration where possible.
Do not introduce hardcoded coordinates or timezone assumptions
without confirming project requirements.
Meal entries and planning
Meal-entry creation must be retry-safe and protected by
database-level uniqueness where appropriate.
Check existing duplicate data before adding or changing unique
constraints.
Meal-planning summaries should use SQL aggregation where practical.
Paginate member-level results; do not construct huge in-memory
response arrays.
Preserve existing meal cutoff, preference, duplicate-prevention,
approval, and meal-session rules. 11. Notifications, Outbox and Socket.IO
Reuse notificationService, socketService, SocketEvent,
RealtimeResource, RealtimeAction, and existing
tenant/user/meal-session rooms.
Inspect current event consumers and payload contracts before adding
or changing events.
Persist private notifications for their intended recipients only.
Never send one member's private notification payload to a shared
tenant or meal-session room.
For bulk operations, prefer bounded notification persistence and
safe room-level invalidation events where appropriate.
Use a durable outbox/job pattern when notifications must survive
process crashes. Avoid a competing queue/outbox abstraction if one
already exists.
Emit success events only after commit.
Make notification delivery idempotent and retryable; separate
database persistence from socket/push delivery.
If the deployment uses multiple Socket.IO instances, verify whether
the existing adapter supports cross-instance room delivery before
changing infrastructure.
Push delivery should be rate-limited and handled independently from
critical database transactions. 12. Financial Data, BIGINT and Sensitive Information
Treat money as financial data. Validate positive amounts and decimal
precision; preserve MySQL DECIMAL semantics.
Avoid unsafe floating-point arithmetic for financial calculations.
Never trust frontend-calculated balances or totals. Reuse the
existing Monthly Calculation service and domain rules.
Preserve immutable calculation snapshots where historical settlement
correctness depends on them.
Review Sequelize/MySQL BIGINT serialization carefully. Do not
blindly convert BIGINT IDs to JavaScript number when values may
exceed Number.MAX_SAFE_INTEGER.
Keep model, interface, foreign-key, repository, route-param, and API
serialization types consistent.
Never log or return passwords, tokens, secrets, raw account numbers,
encrypted values, or payment credentials. 13. Audit and Side Effects
Treat audit records as append-only. Do not add normal update/delete
endpoints for audit history.
For mandatory audit events, write the audit record in the same
transaction as the business mutation.
Keep audit payloads minimal and redact sensitive values.
Capture actor, tenant, entity, action, and request metadata only
when available from trusted context.
Notification/socket failures must not silently corrupt or reverse an
already committed financial operation. Follow the existing logging
and retry policy. 14. Validation, Errors and Logging
Inspect the current Zod validation pattern and validation middleware
before adding schemas.
Validate untrusted params, query strings, and request bodies at the
route boundary.
Enforce string lengths, enum values, numeric ranges, date ranges,
pagination limits, and required reasons/notes.
Reject protected or unknown fields where appropriate.
Whitelist editable fields in services for sensitive lifecycle
operations.
Never trust client-provided tenant, actor, payer, payee, ownership,
status-transition, or financial snapshot fields.
Throw ApiError(statusCode, message) for expected request/business
errors.
Let unexpected errors reach the existing global error handler
through asyncHandler.
Use the existing logger for actionable operational context.
Do not expose raw database errors, stack traces in production,
secrets, or internal implementation details.
Do not swallow errors unless the operation is explicitly best-effort
and the failure is logged. 15. Testing and Verification
Before adding tests, inspect the existing test setup and scripts. Use
the project's established framework and conventions.

Add or update relevant tests for:

Business rules and invalid state transitions.
Tenant isolation and authorization.
Duplicate and idempotent requests.
Concurrent requests/workers and race conditions.
Transaction rollback and partial batch failure.
Retry, stale-lock recovery, and worker restart.
Validation and API response contracts.
Notification recipient privacy and realtime event behavior.
After implementation:

Review every changed file and the complete diff.
Check imports, strict TypeScript types, model registration,
associations, route registration, and migration consistency.
Run the production build/type-check and relevant tests/lint scripts.
Run migrations only against an appropriate development/test
database; never claim migration success without executing them.
Report exactly which checks passed, failed, or could not be run.
List changed files and explain their purpose.
Explain migration/deployment order and rollback considerations.
Report unresolved risks honestly.
Do not claim production readiness or million-record scalability without
evidence from query analysis and representative load testing.

16. Scope and Implementation Discipline
    Implement only the phase described in the current task/prompt.
    Modify only the requested module and directly dependent files
    required to complete it.
    Do not refactor unrelated modules, change unrelated frontend code,
    or add dependencies without explicit justification.
    Do not silently change existing business rules or API contracts.
    If a dependency or requirement is unclear, inspect further and
    report the uncertainty instead of guessing.
    Prefer small, reviewable implementation steps over a large rewrite.
    For multi-file work, follow this sequence:
    Analyze existing architecture and report reusable code, gaps,
    schema/API impact, and risks.
    Implement the smallest coherent phase.
    Integrate existing middleware, permissions, audit, notification,
    and socket behavior where required.
    Add/update tests.
    Run checks and review the diff.
    Summarize changed files, behavior, migrations, checks, and
    remaining risks.
17. MealFlow Engine Phase Sequence
    Implement one phase at a time. Do not start a later phase unless
    explicitly requested.

Phase 1 --- MealRequest
Durable background bulk-approval jobs.
Bounded chunk processing and keyset pagination.
Job progress/status API.
Duplicate/race-condition protection and retry recovery.
Phase 2 --- MealEntry
Remove N+1 existence checks.
Batch-fetch existing request IDs and bulk-insert missing
entries.
Idempotency and transaction safety.
Phase 3 --- MealPreference / Auto Meal Request
Efficient request generation from active preferences.
Tenant/session/date scoping and duplicate prevention.
Bounded processing without loading all member IDs.
Phase 4 --- Scheduler & Automation
Maghrib + 5 minutes scheduling.
Distributed duplicate-run protection.
Missed-run recovery, retry, and lifecycle handling.
Phase 5 --- Notification & Outbox
Per-recipient notification persistence.
Durable, retryable delivery.
Safe room-level realtime invalidation.
Phase 6 --- MealPlanning
SQL-based aggregation where practical.
Paginated member lists and bounded memory usage.
Phase 7 --- Performance & Production Validation
Query-plan analysis and index review.
Representative load and failure testing.
Worker/database capacity, monitoring, and scaling
recommendations.
These phases are a roadmap, not authorization to implement all phases at
once.

⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮⋮
