# Master Implementation Context — Settlement, Settlement Confirmation & Audit Log

## 1. Project Context

You are working on an existing production-oriented Multi-Tenant SaaS Mess Management System.

**Repository:** `https://github.com/Rezowan6/Mess`

**Branch:** `module/monthly-settlement-payments`

**Backend Stack:**

- Node.js
- Express.js
- TypeScript
- MySQL
- Sequelize ORM
- Socket.IO
- JWT Authentication

**Architecture:** Existing modular architecture with Controller → Service → Repository → Model.

Your task is to complete the following three existing modules:

1. `auditLog`
2. `settlementConfirmation`
3. `settlement`

The `paymentMethod` module is already implemented. Do not rebuild it.

However, integrate the existing `paymentMethod` operations with the Audit Log module using minimal, additive changes where necessary.

---

# 2. Critical Instructions — Must Follow

Before writing any code:

1. Inspect the complete repository on the specified branch.
2. Read the existing modules and their related dependencies.
3. Inspect existing model associations, migrations, repository methods, route registration, middleware, utilities, and response patterns.
4. Inspect `BaseRepository` to understand its actual available methods and signatures.
5. Inspect existing authentication, tenant context, RBAC, notification, Socket.IO, and error-handling implementations.
6. Inspect `monthlyCalculation.service.ts` to understand how financial calculations and member balances are currently calculated.
7. Inspect the existing `settlement.service.ts` and preserve working methods.
8. Inspect the existing `paymentMethod.service.ts` before adding audit integration.

**Do not assume any method, utility, middleware, or repository function exists without checking the actual source code.**

## Architecture consistency

Follow the existing project's:

- Naming conventions.
- Import conventions.
- Error-handling conventions.
- Response structure.
- Repository abstraction.
- Sequelize transaction pattern.
- Validation pattern.
- Authentication middleware.
- Tenant middleware.
- RBAC middleware.
- Notification service.
- Socket.IO event structure.
- Logger implementation.
- Association conventions.
- Route registration structure.

Reuse existing utilities and middleware whenever possible.

Do not create duplicate utilities or duplicate middleware.

Do not introduce a new architecture or unnecessary dependencies.

Do not replace complete existing files when only a few methods need to be added or modified.

Do not modify unrelated modules.

Do not change existing APIs unnecessarily.

If a required change affects an existing API contract, explain the reason before changing it.

---

# 3. Existing Modules — Do Not Reimplement

The following infrastructure already exists and should be reused:

- Authentication module.
- User module.
- Tenant module.
- Tenant Membership module.
- Invite module.
- Refresh Token module.
- Notification module.
- Socket.IO integration.
- Meal Session module.
- Meal Request module.
- Meal Entry module.
- Expense module.
- Deposit module.
- Monthly Calculation module.
- Payment module.
- Payment Gateway abstraction.
- Payment Method module.
- Subscription module.
- RBAC and permission infrastructure.
- Shared repository abstraction.
- Existing error and response utilities.

The following files already exist in the three target modules:

### Settlement

`server/src/modules/settlement/`

- `settlement.association.ts`
- `settlement.controller.ts`
- `settlement.interface.ts`
- `settlement.model.ts`
- `settlement.repository.ts`
- `settlement.route.ts`
- `settlement.service.ts`

### Settlement Confirmation

`server/src/modules/settlementConfirmation/`

- `settlementConfirmation.association.ts`
- `settlementConfirmation.interface.ts`
- `settlementConfirmation.model.ts`
- `settlementConfirmation.repository.ts`

### Audit Log

`server/src/modules/auditLog/`

- `auditLog.model.ts`
- `auditLog.repository.ts`

Create only the missing files and modify existing files when required.

---

# 4. Required Implementation Order

Implement in this exact order:

## Phase 1 — Audit Log Module

Complete the audit logging infrastructure first.

Reason: Settlement Confirmation, Settlement, and existing Payment Method operations will depend on it.

## Phase 2 — Settlement Confirmation Module

Implement the payer/payee confirmation workflow.

Reason: Settlement lifecycle depends on reliable payment confirmation.

## Phase 3 — Settlement Module

Complete settlement creation, management, lifecycle, cancellation, dispute resolution, expiration, and summary operations.

## Phase 4 — Integration and Production Verification

Integrate all three modules with existing:

- Payment Method.
- Notification.
- Socket.IO.
- RBAC.
- Tenant middleware.
- Monthly Calculation.
- Existing route registration.

Then run the complete backend test and TypeScript verification process.

---

# 5. Phase 1 — Audit Log Module

## Objective

Build an immutable, tenant-isolated audit logging system.

It must record important financial and administrative actions.

Audit records must not be editable or deletable through normal application APIs.

## Files

Existing:

- `auditLog.model.ts`
- `auditLog.repository.ts`

Create:

- `auditLog.interface.ts`
- `auditLog.service.ts`
- `auditLog.controller.ts`
- `auditLog.validation.ts`
- `auditLog.route.ts`

Only add association changes if actual model registration or associations require them.

## A. Audit Log Interface

File:

`auditLog.interface.ts`

Define:

- `AUDIT_ACTION`
- `AUDIT_ENTITY_TYPE`
- `IAuditLogCreateInput`
- `IAuditLogQuery`
- `IAuditLogScope`
- `IAuditLogResponse`

Use the existing model's enums and database structure as the source of truth.

Existing action categories include:

- `SETTLEMENT_CREATED`
- `SETTLEMENT_PAID`
- `SETTLEMENT_CONFIRMED`
- `SETTLEMENT_CANCELLED`
- `SETTLEMENT_DISPUTED`
- `PAYMENT_METHOD_CREATED`
- `PAYMENT_METHOD_UPDATED`
- `PAYMENT_METHOD_DELETED`

Review whether additional actions are required, such as:

- `SETTLEMENT_DISPUTE_RESOLVED`
- `SETTLEMENT_EXPIRED`

If required, update the TypeScript enum, Sequelize model enum, and database migration consistently.

Do not create a TypeScript-only enum value that the database cannot persist.

## B. Audit Log Repository

File:

`auditLog.repository.ts`

First inspect `BaseRepository` and existing repository methods.

Reuse existing methods wherever possible.

Add only necessary methods, such as:

### `findAuditLogsByTenant()`

Responsibilities:

- Tenant-scoped audit log retrieval.
- Pagination.
- Date filtering.
- Action filtering.
- Entity type filtering.
- Actor filtering.
- Search where supported by the existing query utilities.
- Stable ordering by `createdAt DESC`, with a deterministic secondary order.

### `findAuditLogById()`

Responsibilities:

- Find one audit record using both audit ID and tenant ID.

### `findEntityAuditLogs()`

Responsibilities:

- Retrieve audit history for a specific entity.
- Require both tenant ID and entity identity.
- Support pagination.

### `findActorAuditLogs()`

Responsibilities:

- Retrieve actions performed by a particular actor.
- Enforce tenant scope.

Do not duplicate existing `paginate`, `findById`, or other BaseRepository methods.

## C. Audit Log Service

File:

`auditLog.service.ts`

Create class:

`AuditLogService`

Required methods:

### 1. `createAuditLog()`

Responsibilities:

- Validate required audit information.
- Accept tenant ID, actor ID, action, entity type, entity ID, old values, new values, and request metadata.
- Support an optional Sequelize transaction.
- Persist the audit record.
- Never expose secrets or sensitive payment information.
- Return the created audit record.

This method must support execution inside an existing business transaction.

Important:

If an audit record is mandatory for a financial operation, audit persistence must happen inside the same transaction as the business operation.

If the business transaction fails, the audit record must also roll back.

### 2. `createAuditLogs()`

Responsibilities:

- Support bulk audit record creation.
- Accept an optional transaction.
- Validate every item.
- Use bulk insertion where appropriate.
- Preserve tenant isolation.

### 3. `getAuditLogs()`

Responsibilities:

- Retrieve tenant-scoped audit history.
- Support pagination and filters.
- Normalize query values.
- Never permit cross-tenant access.

### 4. `getAuditLogById()`

Responsibilities:

- Retrieve one audit record.
- Enforce tenant scope.
- Return the existing project's standard not-found error.

### 5. `getEntityAuditLogs()`

Responsibilities:

- Retrieve audit history for a settlement or payment method.
- Validate entity type and ID.
- Enforce tenant isolation.

### 6. `getActorAuditLogs()`

Responsibilities:

- Retrieve audit history for a specific user.
- Enforce tenant scope.

## D. Audit Log Controller

File:

`auditLog.controller.ts`

Create class:

`AuditLogController`

Required handlers:

- `getAuditLogs`
- `getAuditLogById`
- `getEntityAuditLogs`
- `getActorAuditLogs`

Controller responsibilities:

- Read authenticated user and tenant context.
- Parse and validate query parameters.
- Call service methods.
- Return the project's standard response format.
- Never implement business logic.
- Never accept arbitrary tenant IDs from untrusted request bodies.

## E. Audit Log Validation

File:

`auditLog.validation.ts`

Create schemas for:

- Audit list query.
- Audit ID parameter.
- Entity audit query.
- Actor audit query.

Validate:

- Pagination.
- Date ranges.
- Allowed action values.
- Allowed entity types.
- IDs.
- Filter combinations.

Prevent invalid or excessively large pagination requests.

Audit creation should normally be internal to business services, not a public API.

## F. Audit Log Routes

File:

`auditLog.route.ts`

Recommended endpoints:

- `GET /`
- `GET /:id`
- `GET /entity/:entityType/:entityId`
- `GET /actor/:actorId`

Use existing:

- Authentication middleware.
- Tenant context middleware.
- Existing permission/RBAC middleware.
- Validation middleware.

Only authorized managers or administrators should be able to inspect tenant audit history.

Do not allow ordinary members to inspect other users' audit records.

Check existing permission constants before introducing new permissions.

---

# 6. Phase 2 — Settlement Confirmation Module

## Objective

Implement a secure payer/payee confirmation workflow.

The system must prevent unauthorized confirmation, duplicate actions, invalid state transitions, and race conditions.

## Files

Existing:

- `settlementConfirmation.association.ts`
- `settlementConfirmation.interface.ts`
- `settlementConfirmation.model.ts`
- `settlementConfirmation.repository.ts`

Create:

- `settlementConfirmation.service.ts`
- `settlementConfirmation.controller.ts`
- `settlementConfirmation.validation.ts`
- `settlementConfirmation.route.ts`

Add repository methods only when existing methods are insufficient.

## A. Existing Business Concepts

Existing party roles:

- `PAYER`
- `PAYEE`

Existing actions:

- `MARKED_PAID`
- `CONFIRMED_RECEIVED`
- `REJECTED`
- `DISPUTED`

Existing confirmation statuses:

- `PENDING`
- `CONFIRMED`
- `REJECTED`

Existing settlement statuses:

- `PENDING`
- `PAID`
- `AWAITING_CONFIRMATION`
- `COMPLETED`
- `CANCELLED`
- `DISPUTED`
- `EXPIRED`

Review the existing enum definitions and model indexes before implementation.

Important: `REJECTED` is a confirmation action, not an existing settlement status.

Do not introduce a new settlement status without a justified database migration and lifecycle design.

## B. Settlement Confirmation Repository

File:

`settlementConfirmation.repository.ts`

Inspect existing methods first.

Add only required methods.

### `findBySettlementId()`

Retrieve confirmation history for one settlement.

Must include tenant scope.

### `findBySettlementAndUser()`

Find an existing confirmation action for a user and settlement.

Must support duplicate prevention.

### `findSettlementConfirmationById()`

Retrieve a confirmation by ID with tenant scope.

### `findUserConfirmations()`

Retrieve confirmation history for a user with pagination and tenant scope.

### `findPendingConfirmations()`

Retrieve pending confirmations where needed by the business workflow.

### `createConfirmation()`

Create a confirmation record with transaction support if the existing BaseRepository does not already provide an equivalent method.

Use the actual BaseRepository API rather than duplicating its functionality.

## C. Settlement Confirmation Service

File:

`settlementConfirmation.service.ts`

Create class:

`SettlementConfirmationService`

All financial lifecycle operations must use Sequelize transactions and appropriate row-level locks.

Lock the settlement row before validating or changing its status.

Use the existing settlement repository and audit log service.

### 1. `markSettlementAsPaid()`

Purpose:

The payer confirms that they have sent the money.

Business logic:

1. Resolve tenant and authenticated user from trusted request context.
2. Retrieve settlement using settlement ID and tenant ID.
3. Lock the settlement row.
4. Verify settlement exists.
5. Verify authenticated user is the actual payer.
6. Verify settlement status is `PENDING`.
7. Validate payment-related information.
8. Prevent duplicate `MARKED_PAID` actions.
9. Create a confirmation record.
10. Update settlement status to `AWAITING_CONFIRMATION`.
11. Set appropriate payment timestamp and payment information.
12. Create an audit log in the same transaction.
13. Commit the transaction.
14. After commit, emit Socket.IO event and create notification.

Never allow an arbitrary user to mark another user's settlement as paid.

Do not trust `payerId`, `tenantId`, or `userId` supplied by the client.

### 2. `confirmSettlementReceived()`

Purpose:

The payee confirms receiving the payment.

Business logic:

1. Resolve authenticated user and tenant.
2. Lock settlement row.
3. Verify settlement exists.
4. Verify authenticated user is the actual payee.
5. Verify settlement status is `AWAITING_CONFIRMATION`.
6. Prevent duplicate `CONFIRMED_RECEIVED` actions.
7. Create confirmation record.
8. Update settlement status to `COMPLETED`.
9. Set `resolvedAt` or the appropriate completion timestamp according to the existing model.
10. Create audit log inside the same transaction.
11. Commit.
12. Emit notifications and Socket.IO events after commit.

Do not mark a settlement completed merely because the payer marked it paid.

The payee's confirmation is required.

### 3. `rejectSettlementConfirmation()`

Purpose:

The payee rejects the payer's payment claim.

Business logic:

1. Verify tenant and settlement.
2. Lock settlement row.
3. Verify authenticated user is the payee.
4. Verify status is `AWAITING_CONFIRMATION`.
5. Require a meaningful rejection reason.
6. Prevent duplicate rejection.
7. Create a confirmation record with action `REJECTED` and status `REJECTED`.
8. Move the settlement into the existing `DISPUTED` state, unless repository evidence establishes a different already-supported workflow.
9. Record the reason and actor.
10. Create audit log.
11. Commit.
12. Notify payer and relevant managers after commit.

Do not invent a `REJECTED` settlement status.

### 4. `disputeSettlement()`

Purpose:

Allow an authorized settlement party to dispute a settlement.

Business logic:

1. Verify tenant and settlement.
2. Lock settlement.
3. Verify the user is an eligible payer or payee.
4. Validate the current settlement state.
5. Require a dispute reason.
6. Prevent duplicate dispute actions.
7. Create a `DISPUTED` confirmation action.
8. Update settlement status to `DISPUTED`.
9. Save dispute actor, timestamp, and reason using existing model fields.
10. Create audit log.
11. Commit.
12. Notify relevant parties and authorized managers after commit.

Review the confirmation model's existing status enum carefully.

If the model cannot accurately represent a disputed confirmation record, propose a minimal, migration-backed schema adjustment instead of silently misusing `PENDING` or `REJECTED`.

### 5. `getSettlementConfirmations()`

Responsibilities:

- Retrieve confirmation history for a settlement.
- Enforce tenant scope.
- Enforce access rules.
- Support pagination if needed.
- Return relevant actor information through existing associations.

### 6. `getMySettlementConfirmations()`

Responsibilities:

- Retrieve the authenticated user's confirmation history.
- Enforce tenant scope.
- Support pagination and filters.

Never accept an arbitrary user ID as the source of identity.

### 7. `getSettlementConfirmationById()`

Responsibilities:

- Retrieve one confirmation record.
- Enforce tenant scope.
- Verify the requester is allowed to access it.

## D. Settlement Confirmation Controller

File:

`settlementConfirmation.controller.ts`

Create class:

`SettlementConfirmationController`

Required handlers:

- `markSettlementAsPaid`
- `confirmSettlementReceived`
- `rejectSettlementConfirmation`
- `disputeSettlement`
- `getSettlementConfirmations`
- `getMySettlementConfirmations`
- `getSettlementConfirmationById`

Controller rules:

- Use authenticated user context.
- Use tenant context middleware.
- Validate route parameters and body.
- Pass request metadata to service when required.
- Do not implement business rules in controllers.
- Return standard API responses.

Capture IP address and user agent using existing project conventions.

## E. Settlement Confirmation Validation

File:

`settlementConfirmation.validation.ts`

Create schemas for:

- Settlement ID parameter.
- Confirmation ID parameter.
- Mark-paid body.
- Confirm-received body.
- Reject body.
- Dispute body.
- Confirmation list query.

Validate:

- IDs.
- Notes and reasons.
- Transaction reference.
- Allowed payment-related input.
- String lengths.
- Pagination.

Never accept client-controlled tenant ID, actor ID, payer ID, or payee ID.

## F. Settlement Confirmation Routes

File:

`settlementConfirmation.route.ts`

Recommended endpoints:

- `POST /:settlementId/mark-paid`
- `POST /:settlementId/confirm-received`
- `POST /:settlementId/reject`
- `POST /:settlementId/dispute`
- `GET /:settlementId`
- `GET /:settlementId/history`
- `GET /my`
- `GET /confirmation/:id`

Use existing authentication, tenant, and permission middleware.

The exact route paths must be checked against the existing route mounting and avoid collisions with settlement routes.

Members may only perform actions allowed by their payer/payee relationship.

Manager access must not automatically permit impersonating the payer or payee.

---

# 7. Phase 3 — Settlement Module

## Objective

Complete the existing Settlement module without rewriting its working implementation.

Existing methods must be reviewed and preserved:

- `createSettlement`
- `getSettlements`
- `getSettlementById`
- `updateSettlement`
- `deleteSettlement`

The existing service currently has an important issue:

`createSettlement()` calls the repository create operation but does not capture and return the created settlement record.

Fix this while preserving the existing API contract.

Also inspect the current `updateSettlement()` because it may permit direct modification of protected lifecycle fields.

Generic update must not allow clients to bypass the confirmation workflow.

## A. Files

Existing:

- `settlement.association.ts`
- `settlement.controller.ts`
- `settlement.interface.ts`
- `settlement.model.ts`
- `settlement.repository.ts`
- `settlement.route.ts`
- `settlement.service.ts`

Create only if necessary:

- `settlement.validation.ts`

Update existing files where needed.

Do not create duplicate models, repositories, or services.

## B. Settlement Repository

File:

`settlement.repository.ts`

Inspect all existing methods before adding new ones.

Required repository capabilities:

### `findSettlementById()`

Retrieve a settlement with tenant scope.

Include relevant associations only where required.

### `findSettlements()`

Retrieve tenant-scoped settlements with:

- Pagination.
- Search.
- Status filter.
- Member filter.
- Payer filter.
- Payee filter.
- Meal session filter.
- Date range.
- Payment method filter.

Reuse existing query and pagination utilities.

### `findSettlementByIdForUpdate()`

Retrieve and lock a settlement row inside a transaction.

Use Sequelize's supported transaction locking mechanism.

### `findExistingIdempotencyKey()`

Check idempotency key within the correct tenant scope.

The database unique constraint must remain the final protection against concurrent duplicate creation.

### `findSettlementSummary()`

Retrieve aggregate information using efficient SQL/Sequelize aggregation.

Do not fetch every settlement and calculate large summaries in JavaScript.

### `findExpiredPendingSettlements()`

Find settlements eligible for expiration.

Must use indexed and tenant-aware filtering.

### `findSettlementsByMember()`

Retrieve a member's settlement history with tenant scope.

Only add these methods if equivalent existing repository methods do not already exist.

## C. Settlement Service

File:

`settlement.service.ts`

Create or update class:

`SettlementService`

### 1. `createSettlement()`

Responsibilities:

- Validate tenant.
- Validate meal session.
- Validate member membership.
- Validate payer and payee.
- Validate amount and currency.
- Validate payment method.
- Validate calculation snapshot.
- Check idempotency.
- Prevent duplicate settlement creation.
- Use a transaction where multiple database operations are involved.
- Persist settlement.
- Return the created record.
- Create audit log.
- Notify relevant parties after commit.

Financial amount must be validated and normalized safely.

Do not trust financial values calculated by the frontend.

### 2. `createSettlementFromCalculation()`

Purpose:

Create settlements using existing monthly calculation data.

Business logic:

1. Retrieve the required calculation data through the existing Monthly Calculation service.
2. Reuse existing financial calculation rules.
3. Do not duplicate monthly balance calculations.
4. Create an immutable calculation snapshot for the settlement.
5. Validate payer, payee, member, and tenant relationships.
6. Validate settlement amount.
7. Support idempotency.
8. Use a transaction.
9. Create audit record.
10. Emit events and notifications after commit.

The calculation snapshot must represent the values used when the settlement was created.

Do not recalculate historical settlement amounts when monthly calculations change later.

### 3. `getSettlements()`

Responsibilities:

- Tenant-scoped list.
- Pagination.
- Search.
- Status filtering.
- Member/payer/payee filtering.
- Meal session filtering.
- Payment method filtering.
- Date filtering.
- Efficient association loading.

### 4. `getSettlementById()`

Responsibilities:

- Retrieve settlement by ID and tenant.
- Include only relevant associations.
- Apply access control.
- Return standard not-found error.

### 5. `updateSettlement()`

This method must only update permitted editable fields.

Do not allow direct generic updates to:

- `status`
- `paidAt`
- `cancelledBy`
- `cancelledAt`
- `disputedBy`
- `disputedAt`
- `resolvedBy`
- `resolvedAt`
- Other lifecycle fields.
- Financial identity fields that should remain immutable.

Use a whitelist of editable properties.

Lifecycle changes must happen through dedicated service methods.

### 6. `cancelSettlement()`

Responsibilities:

1. Retrieve and lock settlement.
2. Verify tenant.
3. Verify requester permission.
4. Validate current status.
5. Prevent cancellation of completed/paid settlements unless an explicitly authorized reversal workflow exists.
6. Require cancellation reason where appropriate.
7. Set status to `CANCELLED`.
8. Save cancellation actor and timestamp.
9. Create audit record in the same transaction.
10. Commit.
11. Notify relevant parties after commit.

Never hard-delete a financially meaningful settlement merely to represent cancellation.

### 7. `resolveSettlementDispute()`

Purpose:

Allow an authorized manager to resolve a disputed settlement.

Responsibilities:

1. Retrieve and lock settlement.
2. Verify tenant and manager permission.
3. Verify status is `DISPUTED`.
4. Validate resolution outcome and reason.
5. Support only valid outcomes, such as:
   - `COMPLETED`
   - `CANCELLED`
6. Save resolver and resolution timestamp.
7. Persist resolution details using the existing model or a justified schema extension.
8. Create audit record.
9. Commit.
10. Notify payer and payee after commit.

Do not allow arbitrary status values.

### 8. `expirePendingSettlements()`

Purpose:

Expire eligible settlements.

Responsibilities:

- Find settlements whose expiration conditions are satisfied.
- Process in bounded batches.
- Use transactions and row locking.
- Skip settlements already completed, cancelled, or disputed.
- Update status to `EXPIRED`.
- Record the appropriate audit action.
- Avoid processing the same settlement concurrently.
- Support safe retries.
- Log failures.

Inspect the existing scheduler infrastructure before adding a scheduled job.

Do not create a new scheduler if the project already has one.

### 9. `getSettlementSummary()`

Responsibilities:

Provide tenant-scoped settlement summary.

Possible metrics:

- Total settlements.
- Pending amount.
- Awaiting confirmation amount.
- Completed amount.
- Cancelled count.
- Disputed count.
- Expired count.
- Status-wise totals.
- Payment-method-wise totals.

Use efficient database aggregation.

Normalize DECIMAL values consistently.

Do not use JavaScript floating-point arithmetic for financial calculations.

### 10. `deleteSettlement()`

Review the existing deletion behavior.

Financial records should normally be cancelled rather than hard-deleted.

If deletion is retained:

- Restrict it to eligible unpaid records.
- Verify manager permission.
- Use a transaction and row lock.
- Create an audit record before deletion.
- Never delete completed financial history.
- Preserve tenant isolation.

Prefer soft deletion or cancellation according to the existing model and project conventions.

## D. Settlement Controller

File:

`settlement.controller.ts`

Preserve existing handlers and add missing handlers.

Required handlers:

- `createSettlement`
- `getSettlements`
- `getSettlementById`
- `updateSettlement`
- `deleteSettlement`
- `createSettlementFromCalculation`
- `cancelSettlement`
- `resolveSettlementDispute`
- `getSettlementSummary`

Controller responsibilities:

- Authenticate request.
- Read tenant context.
- Validate inputs.
- Call service methods.
- Return standard API responses.
- Never implement business calculations.
- Never allow client-controlled actor or tenant identity.

## E. Settlement Validation

Create `settlement.validation.ts` only if no equivalent validation structure already exists.

Schemas:

- Create settlement.
- Update settlement.
- Settlement ID.
- Settlement list query.
- Create from calculation.
- Cancel settlement.
- Resolve dispute.
- Summary query.

Validate amount precision, currency, IDs, pagination, status filters, date ranges, and notes.

Do not allow protected lifecycle fields in generic update schemas.

## F. Settlement Routes

File:

`settlement.route.ts`

Preserve existing endpoints.

Add the following endpoints where not already available:

- `POST /`
- `GET /`
- `GET /summary`
- `POST /from-calculation`
- `GET /:id`
- `PATCH /:id`
- `POST /:id/cancel`
- `POST /:id/resolve-dispute`
- `DELETE /:id`

Use the existing route naming conventions and middleware.

Place static routes such as `/summary` and `/from-calculation` before dynamic `/:id` routes where required to avoid route matching conflicts.

Apply the correct RBAC permissions.

Do not assume every authenticated user can create, update, cancel, or resolve settlements.

---

# 8. Payment Method — Minimal Audit Integration Only

The Payment Method module is already implemented.

Do not rebuild:

- Payment Method model.
- Payment Method repository.
- Payment Method controller.
- Payment Method routes.
- Existing encryption logic.
- Existing CRUD business logic.

Inspect:

`server/src/modules/paymentMethod/paymentMethod.service.ts`

There is an existing TODO inside its update transaction:

`// Write the audit log here, with the same transaction`

Complete the audit integration.

Required audit events:

- `PAYMENT_METHOD_CREATED`
- `PAYMENT_METHOD_UPDATED`
- `PAYMENT_METHOD_DELETED`

Integration requirements:

1. Inject or import the existing AuditLogService according to project conventions.
2. Create audit entries inside the same transaction as the payment method mutation.
3. Capture old and new values for updates.
4. Record actor and tenant.
5. Record request metadata where available.
6. Redact encrypted account numbers, full account numbers, credentials, tokens, and other sensitive fields.
7. Never include decryption keys or raw payment credentials in audit records.
8. Preserve the existing Payment Method API and behavior.

Only make the minimum necessary modifications.

---

# 9. Transaction and Financial Consistency Rules

These rules apply to all three modules.

## Database transactions

Use Sequelize transactions for operations that modify multiple related records.

For example:

- Create settlement + audit log.
- Mark paid + confirmation + audit log.
- Confirm received + settlement update + audit log.
- Reject + dispute status update + audit log.
- Resolve dispute + audit log.
- Cancel settlement + audit log.
- Payment method update + audit log.

Use row-level locks for settlement lifecycle operations.

## Transaction boundaries

Database operations must complete before external side effects.

Correct pattern:

1. Begin transaction.
2. Lock and validate relevant records.
3. Perform business operation.
4. Create required audit records.
5. Commit.
6. Emit Socket.IO events.
7. Send notifications.

Do not send notifications or emit successful lifecycle events before the database transaction commits.

If reliable delivery is required, inspect the existing outbox infrastructure and reuse it. Do not introduce a second competing event-delivery architecture.

## Idempotency

Financial operations must be retry-safe.

Use:

- Existing database unique constraints.
- Existing idempotency key fields.
- Duplicate action checks.
- Transactional validation.

Do not rely only on application-level checks for concurrent requests.

## Money handling

- Respect MySQL DECIMAL precision.
- Do not use unsafe floating-point arithmetic.
- Normalize amounts consistently.
- Never trust client-calculated balances.
- Preserve immutable calculation snapshots.
- Avoid recalculating completed historical settlements.

---

# 10. Multi-Tenant Security

Every operation must enforce tenant isolation.

Rules:

1. Get tenant ID from existing trusted tenant context middleware.
2. Do not trust tenant IDs from request bodies or arbitrary query parameters.
3. Every repository query must include tenant scope where applicable.
4. Verify user membership before allowing member-level actions.
5. Verify payer/payee identity before accepting confirmation.
6. Verify manager permissions before administrative operations.
7. Prevent cross-tenant IDOR vulnerabilities.
8. Ensure associations do not accidentally expose records belonging to other tenants.
9. Do not rely on frontend RBAC for backend authorization.
10. Use the existing authentication and tenant middleware.

For all settlement-related operations, verify that the settlement belongs to the active tenant.

---

# 11. BIGINT ID Safety

Review ID types across:

- Settlement.
- Settlement Confirmation.
- Audit Log.
- User and related models.

The database uses BIGINT IDs in important settlement-related entities.

Avoid unsafe conversion of BIGINT IDs to JavaScript numbers.

Use the existing project's serialization convention.

Where necessary:

- Keep BIGINT IDs as strings at API boundaries.
- Ensure repository comparisons preserve exact values.
- Avoid `Number(id)` when the value may exceed `Number.MAX_SAFE_INTEGER`.
- Keep foreign key types consistent.
- Review the existing `settlementId` TypeScript type in Settlement Confirmation.

Do not change database types without checking migrations and associations.

---

# 12. Notification and Socket.IO Integration

Reuse existing notification and socket services.

Do not build another notification system.

Relevant events may include:

- Settlement created.
- Settlement marked paid.
- Payment confirmation received.
- Payment rejected.
- Settlement disputed.
- Dispute resolved.
- Settlement cancelled.
- Settlement expired.

Requirements:

- Use existing tenant-based Socket.IO rooms.
- Notify only relevant users and authorized recipients.
- Avoid duplicate notifications on retries.
- Emit events after transaction commit.
- Follow existing event naming conventions.
- Follow existing notification payload structure.
- Do not expose sensitive payment data through socket events.

Inspect existing meal planning and notification event implementations before adding settlement events.

---

# 13. RBAC and Permissions

Inspect existing permission constants and role-to-permission mapping.

Reuse existing permissions where they correctly represent the action.

If new permissions are required, add them consistently across:

- Permission constants.
- Role permission mapping.
- Backend route protection.
- Any existing frontend permission contract that must remain compatible.

Expected authorization boundaries:

| Operation                     | Authorization                                    |
| ----------------------------- | ------------------------------------------------ |
| View own settlement           | Settlement party / authorized member             |
| View tenant settlements       | Existing manager permission                      |
| Create settlement             | Existing authorized role                         |
| Mark paid                     | Actual payer                                     |
| Confirm received              | Actual payee                                     |
| Reject payment                | Actual payee                                     |
| Dispute settlement            | Eligible settlement party                        |
| Cancel settlement             | Authorized manager or explicitly permitted actor |
| Resolve dispute               | Authorized manager                               |
| View audit logs               | Authorized manager/admin                         |
| View own confirmation history | Authenticated user                               |

Do not allow manager access to impersonate another user's confirmation action.

---

# 14. Error Handling and Logging

Use existing:

- `ApiError`
- Existing async handler.
- Existing response utilities.
- Existing logger.
- Existing error middleware.

Handle cases such as:

- Settlement not found.
- Cross-tenant access.
- User not a payer.
- User not a payee.
- Invalid settlement state.
- Duplicate confirmation.
- Duplicate idempotency key.
- Invalid amount.
- Invalid payment method.
- Missing dispute reason.
- Unauthorized dispute resolution.
- Transaction failure.
- Audit persistence failure.
- Invalid BIGINT ID.

Use meaningful HTTP status codes consistent with the existing application.

Do not expose raw SQL errors, stack traces, credentials, or sensitive account information to clients.

Log useful operational context without logging secrets.

---

# 15. Database and Migration Review

Before changing models:

1. Inspect all existing migrations related to the three modules.
2. Compare migrations with current Sequelize model definitions.
3. Check enum values and indexes.
4. Check foreign key relationships.
5. Check BIGINT ID compatibility.
6. Check uniqueness constraints.
7. Check whether audit actions require additional enum values.

If a schema change is necessary:

- Create a proper migration.
- Ensure migration is reversible where practical.
- Update the model.
- Update TypeScript interfaces.
- Update associations if needed.
- Verify existing data remains valid.

Do not modify the database schema merely to simplify application code.

Do not assume a model change automatically updates an existing database.

---

# 16. Testing Requirements

Do not consider implementation complete without testing.

Use the existing testing framework and conventions.

If the repository currently lacks tests for these modules, add tests following the project's existing setup rather than introducing an unnecessary new testing framework.

## Audit Log Tests

- Create audit log.
- Create audit log within transaction.
- Rollback audit log when business transaction fails.
- Tenant isolation.
- Pagination.
- Entity history.
- Actor history.
- Unauthorized access.
- Immutability.
- Sensitive data redaction.

## Settlement Confirmation Tests

- Payer can mark settlement paid.
- Non-payer cannot mark settlement paid.
- Payee can confirm receipt.
- Non-payee cannot confirm receipt.
- Duplicate confirmation is prevented.
- Invalid status transition is rejected.
- Rejection creates correct confirmation history.
- Dispute workflow works.
- Tenant isolation works.
- Audit log is created transactionally.
- Notifications are emitted only after commit.
- Concurrent confirmation requests do not corrupt settlement state.

## Settlement Tests

- Settlement creation.
- Created record is returned.
- Idempotency works.
- Duplicate settlement prevention.
- Membership validation.
- Payer/payee validation.
- Calculation snapshot.
- Tenant isolation.
- Protected lifecycle fields cannot be updated through generic update.
- Cancellation.
- Dispute resolution.
- Expiration.
- Summary aggregation.
- Completed settlement cannot be improperly deleted.
- Audit log rollback consistency.
- Concurrent lifecycle updates.

## Integration Tests

Test the complete workflow:

1. Create settlement.
2. Payer marks it paid.
3. Payee confirms receipt.
4. Settlement becomes completed.
5. Audit history contains all expected actions.
6. Notifications are delivered after commit.

Also test:

1. Create settlement.
2. Payer marks it paid.
3. Payee rejects payment.
4. Settlement enters disputed state.
5. Manager resolves dispute.
6. Audit history records the complete lifecycle.

---

# 17. Performance and Scalability

Follow these principles:

- Use existing database indexes.
- Add indexes only after examining actual query patterns.
- Use pagination for list endpoints.
- Avoid N+1 queries.
- Avoid loading unnecessary associations.
- Use database aggregation for summaries.
- Process expiration in bounded batches.
- Use row-level locks only for lifecycle-critical operations.
- Avoid holding transactions open during network calls.
- Keep audit history immutable.
- Ensure audit list queries are tenant-scoped and indexed.
- Use existing notification/outbox infrastructure where available.

Do not create a large number of unnecessary repository methods.

---

# 18. Required Final Folder Structure

The target structure should remain consistent with the existing project.

```text
server/src/modules/
│
├── auditLog/
│   ├── auditLog.association.ts
│   ├── auditLog.interface.ts       [NEW]
│   ├── auditLog.model.ts
│   ├── auditLog.repository.ts
│   ├── auditLog.service.ts         [NEW]
│   ├── auditLog.validation.ts      [NEW]
│   ├── auditLog.controller.ts      [NEW]
│   └── auditLog.route.ts           [NEW]
│
├── settlementConfirmation/
│   ├── settlementConfirmation.association.ts
│   ├── settlementConfirmation.interface.ts
│   ├── settlementConfirmation.model.ts
│   ├── settlementConfirmation.repository.ts
│   ├── settlementConfirmation.service.ts     [NEW]
│   ├── settlementConfirmation.validation.ts  [NEW]
│   ├── settlementConfirmation.controller.ts  [NEW]
│   └── settlementConfirmation.route.ts       [NEW]
│
└── settlement/
    ├── settlement.association.ts
    ├── settlement.interface.ts
    ├── settlement.model.ts
    ├── settlement.repository.ts
    ├── settlement.service.ts       [UPDATE]
    ├── settlement.validation.ts    [CREATE IF NEEDED]
    ├── settlement.controller.ts    [UPDATE]
    └── settlement.route.ts         [UPDATE]
```

Also update only the necessary:

- Central route registration.
- Model/association registration.
- Permission constants and role mapping.
- Migration files.
- Existing Payment Method service audit integration.
- Existing scheduler registration if expiration scheduling is required.
- Existing notification/socket event definitions if needed.

Do not recreate files that already exist.

---

# 19. Implementation Workflow for Claude Code / Codex

Work in small, reviewable phases.

Do not implement all modules in one uncontrolled code generation step.

## Step 1 — Repository Audit

Read the complete relevant code.

Produce a short report containing:

- Existing files.
- Existing methods.
- Reusable utilities.
- Existing middleware.
- Existing repository capabilities.
- Existing route conventions.
- Missing files.
- Required schema changes.
- Potential conflicts.

Do not modify code in this step.

## Step 2 — Audit Log

Implement:

- Interface.
- Required repository methods.
- Service.
- Validation.
- Controller.
- Routes.
- Route registration.
- Model/migration changes only if necessary.

Then run TypeScript and relevant tests.

## Step 3 — Settlement Confirmation

Implement:

- Required repository methods.
- Service.
- Validation.
- Controller.
- Routes.
- Route registration.
- Transactional audit integration.
- Notification/socket integration.

Then run TypeScript and relevant tests.

## Step 4 — Settlement

Update existing:

- Repository.
- Service.
- Controller.
- Validation.
- Routes.

Preserve existing working functionality.

Implement lifecycle and financial consistency rules.

Then run TypeScript and relevant tests.

## Step 5 — Payment Method Audit Integration

Make only additive changes to the existing Payment Method service.

Do not rewrite the module.

## Step 6 — Final Integration

Verify:

- All routes are registered.
- All models and associations are registered.
- All permissions are connected.
- All tenant middleware is applied.
- All services use the correct repositories.
- Audit logs are transactionally consistent.
- Notifications are emitted after commit.
- No duplicate event or notification behavior exists.

## Step 7 — Final Verification

Run the existing project scripts for:

- TypeScript compilation.
- Linting.
- Unit tests.
- Integration tests.
- Migration validation.
- Build.

Fix errors caused by the implementation.

Do not claim production-ready status if important tests or migration checks have not been completed.

---

# 20. Code Quality Requirements

Every implementation must:

- Be TypeScript-first.
- Use explicit interfaces and return types according to existing conventions.
- Avoid `any` unless unavoidable and justified.
- Avoid duplicated business logic.
- Avoid duplicated validation.
- Keep controllers thin.
- Keep business logic in services.
- Keep database queries in repositories.
- Reuse shared utilities.
- Use transactions for financial consistency.
- Enforce tenant isolation.
- Enforce RBAC on the backend.
- Protect sensitive information.
- Preserve backward compatibility where practical.
- Include meaningful error handling.
- Be maintainable and testable.

## Final instruction

First analyze the repository. Then implement one phase at a time in the specified order.

Do not rewrite completed modules.

Do not generate code based on assumptions.

When an existing utility or method can solve a problem, reuse it.

When a new repository method is genuinely needed, add only that method.

When a schema change is required, explain why and provide the corresponding migration.

Preserve the existing architecture and coding style throughout the implementation.

The final result must be a fully integrated, tenant-safe, transactionally consistent, auditable, production-oriented implementation of Audit Log, Settlement Confirmation, and Settlement.
