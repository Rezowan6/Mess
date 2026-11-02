# Server Engineering Rules (AGENTS.md)

These instructions apply to the entire `server/` directory. Follow them before changing or generating backend code.

## 1. Mandatory repository-first workflow

- Work against the current checked-out branch. The repository context for this task is `module/monthly-settlement-payments`; do not switch branches unless explicitly requested.
- Before coding, inspect the relevant source files, their imports/callers, model associations, migrations, route registration, middleware, shared helpers, and related tests.
- Treat the current repository implementation as the source of truth. Do not rely on generic Express/Sequelize patterns from memory when this codebase already has an established pattern.
- Search for an existing helper, middleware, service, repository method, type, constant, or response utility before creating another one.
- Make the smallest additive change that solves the task. Preserve existing behavior and public API contracts unless a change is necessary and explicitly explained.
- Do not rewrite complete files or unrelated modules. Do not create duplicate abstractions or add dependencies without a clear need.
- If a required detail cannot be established from the repository, inspect further; do not invent APIs, permission names, event names, database columns, or utility signatures.

## 2. Backend architecture

The project uses a modular Express + TypeScript + Sequelize architecture:

```text
server/src/
├── modules/          # Feature modules; module-specific files
├── common/repo/      # Shared BaseRepository
├── configs/          # Environment and database configuration
├── constans/         # Existing constants (keep the current spelling/path)
├── helpers/          # Shared context, permission, ID, socket helpers
├── middlewares/      # Authentication, access control, async/error handling
├── models/           # Model exports and association setup
├── routes/           # Central route exports
├── socket/           # Socket.IO setup, events, rooms, realtime constants
├── jobs/             # Scheduled/background jobs
├── types/            # Shared request, scope, pagination types
└── utils/            # Shared errors, logging, response, encryption, etc.
```

Keep responsibilities separated:

- **Route:** HTTP method/path and middleware composition only.
- **Controller:** Read validated request data/context, call service, send response.
- **Service:** Business rules, authorization-sensitive business checks, transaction orchestration, and side-effect coordination.
- **Repository:** Sequelize/database access only. Extend `BaseRepository` and add custom query methods only when existing methods are insufficient.
- **Model:** Database columns, constraints, indexes, and model-level configuration.
- **Interface/type:** Shared module input/output contracts and domain types.
- **Validation:** Validate untrusted route params, query strings, and request bodies using the validation approach already present in the repository.

Do not put business logic in controllers or SQL/Sequelize query construction in controllers.

## 3. TypeScript, ESM, and imports

- TypeScript strict mode is enabled. Respect `strict`, `noUncheckedIndexedAccess`, and `exactOptionalPropertyTypes`.
- The package uses ESM (`"type": "module"`) and NodeNext module resolution.
- Follow the existing import convention: relative and alias imports use the emitted `.js` suffix, e.g. `import { ApiError } from "@/utils/ApiError.js"`.
- Use the existing `@/*` alias for imports from `src/`.
- Use `import type` for type-only imports where appropriate.
- Avoid `any`; use explicit types, inferred Sequelize types, and `unknown` with safe narrowing.
- Preserve existing filename casing and naming conventions. This repository contains both camelCase and legacy directory names; do not rename paths as part of unrelated work.
- Do not add Next.js-specific APIs or conventions. This is an Express backend.

## 4. Existing shared infrastructure — reuse it

Inspect and reuse these existing project facilities before writing alternatives:

- `BaseRepository`: `create`, `createWithOptions`, `bulkCreate`, `findById`, `findByIdWithOptions`, `findOne`, `findOneWithOptions`, `findAll`, `findAllWithOptions`, `paginate`, `paginateGrouped`, `update`, `delete`, `restore`, `count`, `sum`, and `exists`.
- `ApiError` from `@/utils/ApiError.js` for expected HTTP errors.
- `asyncHandler` from `@/middlewares/asyncHandler.js` for async Express handlers.
- `sendResponse` from `@/utils/sendResponse.utils.js` for the standard API response envelope.
- `getTenantContext` from `@/helpers/getTenantContext.helper.js` for trusted request context.
- `getIdParam` from `@/helpers/getIdParam.helper.js` for existing numeric route IDs.
- Permission helpers from `@/helpers/permission.js`, including `adminAccess`, `managerAccess`, `adminAndManagerAccess`, `allAccess`, `adminAndManagerTenantAccess`, and `allTenantAccess`.
- Existing auth/access middleware, global error handler, logger, date/query helpers, encryption utilities, notification service, and Socket.IO service.

Important: `getTenantContext(req)` currently requires membership, user, and meal-session context. Some tenant-level endpoints may intentionally use access helpers with `requireMealSession: false`; inspect the actual access middleware and request context types before selecting a helper. Do not bypass middleware or fabricate context.

The BaseRepository methods have specific signatures. Read `server/src/common/repo/base.repository.ts` before adding a custom repository method. Pass Sequelize options such as `transaction`, `lock`, `include`, and `order` through the existing options-based methods when possible.

## 5. Request context, authentication, tenant isolation, and RBAC

- Identity must come from the authenticated request context, never from client-supplied `userId`, `actorId`, or equivalent fields.
- Tenant ID must come from trusted tenant/membership context, not the request body or an arbitrary query parameter.
- Apply the existing auth and access middleware at routes. Frontend permission checks are not backend authorization.
- Use the project's permission helpers and existing role constants. Inspect `access.middleware.ts`, role definitions, and request-context types before changing authorization.
- Every tenant-owned read, update, and delete must be scoped by tenant ID (and meal-session ID where the domain requires it).
- Verify resource ownership/membership before acting on a user-provided resource ID. Prevent IDOR and cross-tenant access.
- Do not assume manager access means a manager can impersonate a member or perform an action reserved for a specific payer/payee.
- Do not expose internal records or sensitive fields through broad Sequelize includes.

## 6. Controllers, routes, and responses

Follow the patterns in existing modules such as `paymentMethod`, `settlement`, and `mealSession`.

- Controllers should use `asyncHandler`, the appropriate context/ID helpers, service methods, and `sendResponse`.
- Preserve established response keys, status codes, and message style.
- Route files should use `express.Router()` and compose the existing permission middleware with controller handlers.
- Keep static routes (e.g. `/summary`, `/history`) before potentially conflicting dynamic routes (e.g. `/:id`).
- Register new module routers in both `server/src/routes/index.ts` and `server/src/app.ts` using the existing URL prefix conventions.
- Do not create a second route-registration mechanism.

## 7. Sequelize models, repositories, and migrations

- Use the existing Sequelize v6 conventions and database instance from `@/configs/db.js`.
- Keep model declarations, TypeScript interfaces, database columns, associations, and migrations consistent.
- Model associations are initialized through `server/src/models/associations.ts`; inspect it and add setup calls there only when a new association setup function is genuinely needed.
- Models are exported through `server/src/models/index.ts`. Update exports when adding a model; do not duplicate imports/exports.
- A model change does not update an already-deployed database. Create a migration for schema changes and inspect existing migration configuration and naming.
- Keep migrations reversible where practical. Never delete or rewrite historical migrations to hide a schema mismatch.
- Use database constraints and unique indexes for invariants that must survive concurrent requests.
- Avoid N+1 queries, unbounded list queries, unnecessary eager loading, and duplicate pagination logic.
- Use existing pagination types and repository pagination methods. Validate page/limit bounds before passing them to repositories.

## 8. Transactions and concurrency

- Use Sequelize transactions for multi-record business operations that must succeed or fail together.
- Pass the same transaction to every participating repository/model write.
- Use row locks (typically `transaction.LOCK.UPDATE`) for state transitions and other read-modify-write flows vulnerable to races.
- Keep transactions short. Never make network requests, send email/push notifications, or emit success events while a database transaction is still open.
- Commit first; then perform Socket.IO and notification side effects.
- For critical delivery guarantees, inspect and reuse existing outbox/job infrastructure rather than introducing a competing queue design.
- Use database uniqueness/idempotency constraints for retry-safe financial operations; application pre-checks alone are not sufficient.
- Handle unique-constraint conflicts and concurrent state changes with clear domain errors.

## 9. Financial data and BIGINT safety

- Treat money as financial data: validate positive values and decimal precision, preserve MySQL DECIMAL semantics, and avoid unsafe floating-point arithmetic for calculations.
- Never trust frontend-calculated balances or totals. Reuse the existing Monthly Calculation service/domain rules instead of duplicating financial calculations.
- Preserve immutable calculation snapshots where historical settlement correctness depends on them.
- Review Sequelize/MySQL BIGINT serialization carefully. Do not blindly convert BIGINT IDs to JavaScript `number`; preserve exact string IDs when values may exceed `Number.MAX_SAFE_INTEGER`.
- Keep model, interface, foreign-key, repository, route-param, and API serialization types consistent. The existing settlement-related models contain BIGINT fields, so inspect their actual mappings before changing ID types.
- Never log or return raw account numbers, secrets, tokens, encrypted values, or payment credentials.

## 10. Audit, notifications, and real-time events

- Reuse `notificationService`, `socketService`, `SocketEvent`, `RealtimeResource`, `RealtimeAction`, and existing tenant/user/meal-session socket rooms.
- Follow existing event names and payload shapes; inspect current consumers before adding or changing events.
- Emit success events only after the database transaction commits.
- Send notifications only to intended users and avoid duplicate delivery on retries.
- Treat audit records as append-only. Never add normal update/delete endpoints for audit history.
- For mandatory audit events, write the audit record in the same transaction as the business mutation so both commit or roll back together.
- Audit payloads must be minimal and redact sensitive values. Capture actor, tenant, entity, action, and request metadata only when available from trusted context.
- Do not let notification or socket failures silently corrupt or reverse an already committed financial operation; follow the project's logging/error policy.

## 11. Background jobs and lifecycle

- Inspect `server/src/jobs/index.ts`, existing job modules, and server startup before adding a scheduler.
- Register jobs through the established job startup flow. Avoid starting the same job from multiple places.
- Jobs must be safe to retry, bounded/batched for large datasets, tenant-aware, and protected against concurrent duplicate processing.
- Log operational failures using the existing logger. Do not keep long-running database transactions open while processing unrelated records.

## 12. Error handling and logging

- Throw `ApiError(statusCode, message)` for expected business and request errors.
- Let unexpected errors reach the existing global error handler through `asyncHandler`.
- Do not return raw database errors, stack traces in production, secrets, or internal implementation details.
- Use the existing logger for actionable operational context. Never log passwords, tokens, full payment account numbers, or encryption material.
- Do not swallow errors unless the operation is explicitly best-effort (for example, post-commit notification delivery) and the failure is logged.

## 13. Validation and API safety

- Inspect the repository for the current Zod validation pattern and validation middleware before adding schemas.
- Validate all untrusted params, query strings, and request bodies at the route boundary.
- Reject unknown/protected fields where appropriate; do not pass raw `req.body` directly into Sequelize updates.
- Whitelist editable fields in services as well as validation schemas for sensitive lifecycle operations.
- Enforce string lengths, enum values, numeric ranges, date ranges, pagination limits, and required reasons/notes.
- Do not trust client-provided tenant, actor, payer, payee, ownership, status-transition, or financial snapshot fields.

## 14. Testing and verification

- Inspect the existing test setup and scripts before adding tests or choosing a framework.
- Add/update tests for changed business rules, tenant isolation, authorization, invalid transitions, duplicate/idempotent requests, transactions, and concurrent operations where relevant.
- Run the relevant server checks after each implementation phase. At minimum, use the existing build/type-check script (`npm run build`) and any configured lint/test scripts.
- Run migrations against an appropriate development/test database when schema changes are made; do not claim migration success without running them.
- Review the final diff for unrelated changes, accidental API changes, secrets, generated files, and missing route/model/association registration.
- Report exactly which checks passed, failed, or could not be run. Never claim tests or production readiness without evidence.

## 15. Current settlement-related work

When working on the settlement feature area, inspect these modules together because their data and lifecycle are connected:

- `modules/settlement/`
- `modules/settlementConfirmation/`
- `modules/auditLog/`
- `modules/paymentMethod/`
- `modules/monthlyCalculation/`
- `modules/notification/`
- `socket/`
- `models/` and the relevant migrations.

Current repository facts to preserve:

- Settlement routes are mounted at `/api/v1/settlements` through `routes/index.ts` and `app.ts`.
- Settlement currently uses the shared `managerAccess` route pattern; do not broaden access without reviewing the intended member workflow and RBAC model.
- Settlement and settlement-confirmation records contain BIGINT identifiers.
- The Settlement service currently creates a record without returning the created instance; the controller expects a data result. Verify and correct this when modifying that flow.
- The generic Settlement update flow currently accepts lifecycle-related fields in its input type/service. Protect status and lifecycle transitions behind dedicated business operations.
- The Payment Method service contains an audit-integration TODO in its update transaction. Preserve its existing CRUD/encryption behavior and make only necessary additive audit changes.
- Monthly calculation logic already exists. Reuse it; do not create a second source of truth for balances or member costs.
- Notification and Socket.IO infrastructure already exists and uses tenant-aware delivery. Reuse it.

These are inspection notes, not permission to implement all related work at once. Change only what the current task requires.

## 16. Implementation discipline

For any multi-file feature, work in reviewable phases:

1. Inspect and report existing architecture, reusable code, missing pieces, and schema/API impact. Do not edit during this audit unless explicitly asked.
2. Implement the smallest coherent module slice, including required model/interface/repository/service/controller/validation/routes and registrations.
3. Integrate existing middleware, permissions, notifications, sockets, and audit behavior.
4. Add or update tests.
5. Run build/type checks and relevant tests; review the diff.
6. Summarize changed files, business behavior, migrations, checks run, and unresolved risks.

Do not skip analysis, silently change contracts, or generate speculative code. Prioritize correctness, tenant isolation, financial consistency, and consistency with the existing codebase over speed.
