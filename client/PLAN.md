# Client Implementation Plan --- Audit Log, Settlement Confirmation & Settlement

**Repository:** `https://github.com/Rezowan6/Mess`\
**Branch:** `module/monthly-settlement-payments`\
**Implementation target:** `client/` only\
**Backend contract source:** the completed server modules on the same
branch\
**Goal:** Complete the three client modules with production-quality UI,
API integration, tenant-aware caching, RBAC-aware navigation, and
reliable realtime updates.

------------------------------------------------------------------------

## 1. Mandatory Instructions for Copilot

You are implementing the client side of an existing production-oriented
Multi-Tenant SaaS Mess Management System.

Before coding, read and inspect:

1.  `server/AGENTS.md`
2.  `server/PLAN.md`
3.  This `client/PLAN.md`
4.  The current implementation of all three backend modules on branch
    `module/monthly-settlement-payments`.
5.  The existing client Settlement module and its dependencies.

### Important scope note about AGENTS.md

`server/AGENTS.md` explicitly applies to the `server/` directory and
describes Express/Sequelize backend conventions. Reuse its
repository-first, security, validation, minimal-change, and
production-quality principles, but do not copy its backend architecture
literally into React. Apply the actual client architecture described in
this plan.

There is currently no confirmed root-level `AGENTS.md` or
`client/AGENTS.md`. Do not create or modify an AGENTS file unless
explicitly requested.

### Strict implementation rules

-   Work on the existing branch. Do not switch branches.
-   Implement only client-side changes under `client/`.
-   Do not modify server source files, backend migrations, database
    schema, or backend API behavior.
-   Treat the existing backend implementation as the API source of
    truth.
-   Inspect real files and imports before creating or modifying
    anything.
-   Reuse existing components, hooks, stores, utilities, API client,
    query client, query-key conventions, guards, and form patterns.
-   Do not add dependencies unless a concrete requirement cannot be met
    by installed packages.
-   Do not duplicate existing shared components or utilities.
-   Do not replace complete files unnecessarily.
-   Do not invent API endpoints, permissions, event names, response
    fields, or business rules.
-   If a required UI workflow cannot be supported by the current backend
    API, document the exact gap. Do not fake the workflow with
    client-only state.
-   Preserve unrelated modules and existing behavior.

------------------------------------------------------------------------

## 2. Project and Technology Context

### Client stack confirmed in the repository

-   React 19
-   TypeScript 6
-   Vite
-   React Router 7
-   Tailwind CSS 4
-   DaisyUI 5
-   Axios
-   TanStack React Query 5
-   React Hook Form
-   Zod
-   Zustand
-   Socket.IO Client
-   Lucide React
-   Day.js
-   Recharts
-   React Hot Toast

Do not install another form, HTTP, state, routing, or query library.

### Existing client architecture

The existing application follows a feature/module-oriented React
architecture:

``` text
client/src/
├── app/
│   ├── layouts/
│   ├── providers/
│   └── router/
├── modules/
│   ├── auth/
│   ├── tenant/
│   ├── dashboard/
│   ├── settlement/
│   ├── payment-method/
│   ├── notification/
│   └── ...existing feature modules
├── pages/
├── services/
│   ├── queryClient.ts
│   ├── socket.ts
│   └── realtime/
├── shared/
│   ├── components/
│   ├── constants/
│   ├── forms/
│   ├── guards/
│   ├── hooks/
│   ├── lib/
│   ├── store/
│   ├── types/
│   └── utils/
├── assets/
├── App.tsx
├── main.tsx
└── index.css
```

Follow the actual folder and filename conventions of nearby modules.
Existing modules commonly organize feature code into `api/`, `types/`,
`hooks/`, `schemas/`, `pages/`, `components/`, `query/`, and `routes/`.

------------------------------------------------------------------------

## 3. Existing Reusable Client Infrastructure --- Reuse It

Inspect the implementation and use the following existing infrastructure
instead of creating alternatives.

### App and providers

-   `src/main.tsx`
-   `src/App.tsx`
-   `src/app/providers/query.provider.tsx`
-   `src/app/providers/auth.provider.tsx`
-   `src/app/providers/SocketProvider.tsx`
-   `src/app/router/index.tsx`
-   `src/app/router/dashboard.routes.tsx`
-   `src/app/layouts/Dashboard.layout.tsx`

`QueryProvider`, `AuthProvider`, `SocketProvider`, and `ThemeProvider`
are already mounted. Do not add duplicate providers.

### HTTP and query infrastructure

-   `src/shared/lib/axios.ts` --- existing Axios instance, credentials,
    auth token, tenant header, meal-session header, and refresh
    handling.
-   `src/services/queryClient.ts` --- existing React Query client and
    global mutation success/error toast handling.
-   `src/shared/types/api.types.ts` --- `ApiResponse<T>` with optional
    pagination metadata.
-   `src/shared/constants/api.ts` --- centralized API endpoint
    constants.
-   `src/shared/constants/queryKeys.ts` --- centralized query-key
    registry.
-   Existing feature query-key and invalidation files.

Do not create a second Axios instance or QueryClient.

### Tenant and authenticated-user context

-   `src/shared/hooks/useCurrentTenantContext.ts`
-   `src/modules/tenant/store/tenant.store.ts`
-   `src/modules/dashboard/store/dashboardSession.store.ts`
-   `src/modules/auth/store/auth.store.ts`
-   `src/shared/constants/headers.ts`

Axios automatically attaches the current tenant header and, when
selected, the meal-session header. Do not manually duplicate this
behavior in each API function.

Settlement and settlement confirmation queries are tenant + meal-session
scoped. Audit Log is tenant-scoped and must not require a selected meal
session.

### RBAC and route guards

-   `src/shared/constants/permissions.ts`
-   `src/shared/constants/rolePermissions.ts`
-   `src/shared/constants/roles.ts`
-   `src/shared/hooks/useRBAC.ts`
-   Existing `PermissionGuard` and `RoleGuard` implementations.

Use server-aligned permissions and role checks. Frontend guards are only
UX controls; the backend remains authoritative.

### Existing reusable UI

Inspect and reuse as appropriate:

-   `shared/components/layout/pages/ManagementPage`
-   `shared/components/ui/Button`
-   `shared/components/ui/Button/AddButton`
-   `shared/components/ui/Modal`
-   `shared/components/ui/ConfirmModal`
-   `shared/store/confirm.store`
-   `shared/forms/RecordFormModal`
-   `shared/components/ui/Badge`
-   `shared/components/ui/Input`
-   `shared/components/ui/Select`
-   Existing table, pagination, loading, empty-state, error-state, and
    feedback components.
-   Existing toast utilities.

`AddButton` already requires a permission. `RecordFormModal` already
provides the common modal form layout. The global confirm modal/store
should be reused for destructive or irreversible actions.

### Existing form, formatting, and realtime utilities

-   React Hook Form + `zodResolver`
-   Zod schemas in feature `schemas/` directories
-   Existing currency and date utilities
-   `useOnlineStatus`
-   `services/realtime/realtime-invalidation.ts`
-   `services/realtime/realtime.types.ts`
-   `services/socket.ts`
-   `shared/constants/socket-event.ts`

Use existing conventions. Do not introduce a new global state store for
data that belongs in React Query.

------------------------------------------------------------------------

## 4. Backend Contract --- Source of Truth

The three backend modules have already been implemented on this branch.
Inspect their current source before coding, especially:

``` text
server/src/modules/auditLog/
server/src/modules/settlementConfirmation/
server/src/modules/settlement/
server/src/routes/index.ts
server/src/app.ts
server/src/socket/realtime.constant.ts
server/src/socket/socket-event.ts
```

The endpoint and DTO details below are based on the completed backend
implementation. If the checked-out source differs, the actual source
code wins; report the discrepancy.

### 4.1 Audit Log API

Base path:

`/api/v1/audit-logs`

Read-only endpoints:

  Method   Endpoint                          Purpose
  -------- --------------------------------- --------------------------
  GET      `/`                               Tenant-scoped audit list
  GET      `/:id`                            Audit record detail
  GET      `/entity/:entityType/:entityId`   History for one entity
  GET      `/actor/:actorId`                 History for one actor

Supported list filters include:

-   `actorId`
-   `action`
-   `entityType`
-   `entityId`
-   `startDate`
-   `endDate`
-   `page`
-   `limit`
-   `sortOrder`

Current backend audit entity types include `SETTLEMENT` and
`PAYMENT_METHOD`. Current audit actions include settlement
creation/payment/confirmation/cancellation/dispute/update/dispute-resolution
and payment-method create/update/delete actions. Read the backend enum
file rather than duplicating or guessing enum values.

Security and behavior:

-   Audit Log is append-only.
-   There are no public create, update, or delete endpoints.
-   Routes use the existing admin/manager tenant-access middleware.
-   The backend resolves tenant identity from trusted tenant context.
-   Audit queries use tenant-only context and do not require a
    meal-session context.
-   Sensitive values are redacted by the backend; the UI must still
    avoid exposing secret-like values or rendering raw internal data
    indiscriminately.

### 4.2 Settlement Confirmation API

Base path:

`/api/v1/settlement-confirmations`

  -----------------------------------------------------------------------------------
  Method                  Endpoint                            Purpose
  ----------------------- ----------------------------------- -----------------------
  POST                    `/:settlementId/mark-paid`          Payer records that
                                                              payment was sent

  POST                    `/:settlementId/confirm-received`   Payee confirms receipt

  POST                    `/:settlementId/reject`             Payee rejects the
                                                              payment claim;
                                                              settlement becomes
                                                              disputed

  POST                    `/:settlementId/dispute`            Either actual
                                                              settlement party
                                                              disputes

  GET                     `/:settlementId`                    Settlement confirmation
                                                              history

  GET                     `/:settlementId/history`            Settlement confirmation
                                                              history

  GET                     `/my`                               Current user's
                                                              confirmation records

  GET                     `/confirmation/:id`                 One confirmation record
  -----------------------------------------------------------------------------------

Pagination fields:

-   `page`
-   `limit`
-   `sortOrder` (`ASC` or `DESC`)

Write payloads:

-   `mark-paid`: optional `transactionReference`, optional `note`.
-   `confirm-received`: optional `note`.
-   `reject`: required `reason`.
-   `dispute`: required `reason`.

Actual backend authorization and lifecycle rules:

-   Only the actual payer can mark paid.
-   Only the actual payee can confirm receipt or reject the payment
    claim.
-   Either actual payer or payee can dispute.
-   Managers/admins may view history where backend authorization
    permits, but cannot impersonate payer/payee.
-   The backend locks the settlement row and performs the confirmation,
    settlement status change, and audit write in one transaction.
-   Notifications and tenant-user Socket.IO updates happen after commit.

Current lifecycle behavior:

-   Payer marks paid: `PENDING` → `AWAITING_CONFIRMATION`; action
    `MARKED_PAID`, confirmation status `PENDING`.
-   Payee confirms receipt: `AWAITING_CONFIRMATION` → `COMPLETED`;
    action `CONFIRMED_RECEIVED`, confirmation status `CONFIRMED`.
-   Payee rejects the payment claim: `AWAITING_CONFIRMATION` →
    `DISPUTED`; action `REJECTED`, confirmation status `REJECTED`.
-   Either party may dispute from supported states (`PENDING`, legacy
    `PAID`, or `AWAITING_CONFIRMATION`); settlement and confirmation
    status become `DISPUTED`.

The confirmation status enum includes `PENDING`, `CONFIRMED`,
`REJECTED`, and `DISPUTED`. The settlement status enum is defined by the
Settlement backend module; do not reuse the old client enum.

### Important backend API gap to document

The current Settlement list/detail routes use manager access. The
confirmation API provides `/my` for the current user's confirmation
records, but there is no confirmed member-facing endpoint that lists
every settlement where the current user is payer or payee, including
settlements with no confirmation yet.

Do not invent a new endpoint or assume a member can use manager-only
Settlement listing. Build the supported `/my` confirmation history and
link to settlement details only when the client has a valid accessible
record. Clearly report that a complete member "pending settlements to
action" inbox requires a backend endpoint or an existing verified
alternative.

### 4.3 Settlement API

Base path:

`/api/v1/settlements`

  ------------------------------------------------------------------------
  Method                  Endpoint                 Purpose
  ----------------------- ------------------------ -----------------------
  POST                    `/`                      Create settlement

  POST                    `/from-calculation`      Create settlement using
                                                   current monthly
                                                   calculation

  GET                     `/`                      Paginated, filtered
                                                   settlement list

  GET                     `/summary`               Aggregated settlement
                                                   summary

  GET                     `/:id`                   Settlement details

  PATCH                   `/:id`                   Edit allowed fields
                                                   while pending

  POST                    `/:id/cancel`            Cancel eligible pending
                                                   settlement

  POST                    `/:id/resolve-dispute`   Resolve a disputed
                                                   settlement

  DELETE                  `/:id`                   Retained for
                                                   compatibility but
                                                   rejected; do not
                                                   present a delete action
  ------------------------------------------------------------------------

List filters include:

-   `status`
-   `memberId`
-   `payerId`
-   `payeeId`
-   `paymentMethod`
-   `startDate`
-   `endDate`
-   `page`
-   `limit`
-   `search`
-   `sortBy` (`createdAt`, `amount`, `status`)
-   `sortOrder` (`ASC`, `DESC`)

Summary supports the relevant
status/member/payer/payee/payment-method/date filters.

Creation:

-   Prefer `/from-calculation` for the UI flow that creates from the
    canonical monthly calculation.
-   Required party fields: `memberId`, `payerId`, `payeeId`,
    `paymentMethod`.
-   Optional fields include `paymentMethodId`, `transactionReference`,
    `note`, and `idempotencyKey`.
-   The regular create endpoint may accept `amount`, but the backend
    derives the trusted amount from Monthly Calculation and rejects a
    mismatched supplied amount.
-   Do not calculate or trust a client-side balance.

Update:

-   Only `note` and `transactionReference` are editable.
-   Only while the settlement is pending.
-   Do not send `amount`, payment method, status, timestamps, actor IDs,
    calculation snapshot, balances, or other lifecycle fields.

Cancellation:

-   `POST /:id/cancel`
-   Requires `{ "reason": "..." }`.

Dispute resolution:

-   `POST /:id/resolve-dispute`
-   Requires
    `{ "outcome": "COMPLETED" | "CANCELLED", "reason": "..." }`.

Settlement status values in the backend:

-   `PENDING`
-   `PAID` (legacy compatibility)
-   `AWAITING_CONFIRMATION`
-   `COMPLETED`
-   `CANCELLED`
-   `DISPUTED`
-   `EXPIRED`

`EXPIRED` is in the backend enum, but no expiration workflow was
implemented because no expiration business rule exists. Do not build a
client expiration action.

Summary is database-aggregated. Use backend values; do not calculate
authoritative totals from the current page of list data.

------------------------------------------------------------------------

## 5. Critical Contract Mismatches in the Existing Client

The existing Settlement client is only a partial CRUD implementation and
does not currently match the completed backend contract. Resolve these
during the client implementation.

### A. BIGINT IDs

Backend Settlement and Confirmation IDs are serialized as strings. The
existing client declares settlement IDs as `number` and uses `number` in
API path functions and query keys.

Required:

-   Use `string` for Settlement IDs and Confirmation IDs.
-   Use string IDs in route params, API methods, query keys, table keys,
    and detail links.
-   Do not convert BIGINT identifiers to JavaScript numbers.
-   Ordinary user/member/tenant IDs remain numbers where the backend
    schema defines them as integer IDs.

### B. Monetary values

Backend Settlement `amount`, `balanceBefore`, and `balanceAfter` are
serialized as decimal strings.

Required:

-   Model decimal money values as strings in API response types.
-   Do not perform authoritative money arithmetic in the browser.
-   Reuse existing currency formatting utilities for display, converting
    only at the presentation boundary if the utility requires a number
    and the supported DECIMAL range is safe.
-   Never send a client-computed balance or snapshot.

### C. Settlement status enum

The current client status list is outdated (`RESOLVED` is not a backend
Settlement status, and several backend statuses are missing).

Replace it with the exact backend status contract, including
`AWAITING_CONFIRMATION`, `COMPLETED`, and `EXPIRED`, while retaining
`PAID` for legacy data.

### D. Settlement DTO and update form

The existing client create form requires an amount and the update form
sends amount/payment-method changes. The backend now derives the amount
from Monthly Calculation and only allows `note` and
`transactionReference` updates.

Required:

-   Update create DTOs and form behavior to match `/from-calculation`.
-   Remove amount editing and other unsupported update fields.
-   Keep the calculation result read-only and display the amount
    returned by the backend.
-   Use the dedicated cancel and resolve-dispute endpoints.
-   Do not show a working delete button; the backend rejects DELETE to
    preserve financial history.

### E. API methods and pagination

The current `settlementApi.getAll()` sends no filters and types the
response as a plain array. The backend returns paginated `data` and
`meta`.

Required:

-   Add typed list query support.
-   Pass query parameters through Axios.
-   Model the backend `ApiResponse<T>` and pagination metadata
    correctly.
-   Add summary and create-from-calculation API methods.
-   Add cancel and resolve-dispute methods.
-   Add detail query support using string IDs.

### F. Sensitive fields

The existing client Settlement type includes `accountLast4` and
`idempotencyKey`, but the current backend serializer omits them.

Required:

-   Remove fields that are not part of the backend response contract.
-   Do not expose payment credentials, encrypted account details, or
    internal idempotency data in UI.
-   Display only safe payment method information returned by the API.

------------------------------------------------------------------------

## 6. Required Feature Module Structure

Follow the existing feature conventions. Do not force every module to
have unnecessary files.

### A. Settlement

Existing module:

`client/src/modules/settlement/`

Inspect and update the existing files in place:

-   `api/settlement.api.ts`
-   `types/settlement.types.ts`
-   `hooks/`
-   `schemas/settlement.schema.ts`
-   `pages/SettlementPage.tsx`
-   `pages/SettlementListPage.tsx`
-   `components/`
-   `query/settlement.querykey.ts`
-   `query/settlement.invalidation.ts`
-   `routes/settlement.routes.tsx`

Implement the complete supported Settlement client experience:

1.  Summary cards for status/payment totals using `/summary`.
2.  Paginated settlement list.
3.  Search and filters.
4.  Stable sorting.
5.  Status badges for every backend status.
6.  Settlement detail view.
7.  Safe party and payment method details.
8.  Calculation snapshot display in a readable, safe format.
9.  Create-from-calculation flow.
10. Pending-only note/reference editing.
11. Cancellation with required reason and confirmation.
12. Dispute resolution with outcome and required reason.
13. Confirmation history integration.
14. Audit history integration for users allowed to view audit logs.
15. Loading, empty, error, retry, and mutation-pending states.
16. Responsive layout and accessible controls.

Use existing member/user query APIs or pickers if available. Inspect
them before adding new member selection UI. Do not create arbitrary
free-form user ID inputs if a reusable member selector already exists.

### B. Settlement Confirmation

Create a new module using the repository's kebab-case folder convention,
for example:

`client/src/modules/settlement-confirmation/`

Suggested structure:

``` text
settlement-confirmation/
├── api/
│   └── settlementConfirmation.api.ts
├── types/
│   └── settlementConfirmation.types.ts
├── hooks/
│   ├── useMySettlementConfirmations.ts
│   ├── useSettlementConfirmations.ts
│   ├── useMarkSettlementPaid.ts
│   ├── useConfirmSettlementReceived.ts
│   ├── useRejectSettlementConfirmation.ts
│   └── useDisputeSettlement.ts
├── schemas/
│   └── settlementConfirmation.schema.ts
├── pages/
│   └── MySettlementConfirmationsPage.tsx
├── components/
│   ├── SettlementConfirmationHistory.tsx
│   └── SettlementConfirmationActions.tsx
├── query/
│   ├── settlementConfirmation.querykey.ts
│   └── settlementConfirmation.invalidation.ts
└── routes/
    └── settlementConfirmation.routes.tsx
```

Implement:

-   Current user's confirmation history through `/my`.
-   Settlement confirmation history through `/:settlementId` or
    `/history`.
-   Confirmation detail through `/confirmation/:id` when useful.
-   Payer action UI for `mark-paid`.
-   Payee action UI for `confirm-received` and `reject`.
-   Dispute action UI for either actual settlement party.
-   Required reason validation for reject/dispute.
-   Optional note and transaction reference validation.
-   Confirmation status and action labels.
-   Clear state-transition feedback.
-   Duplicate/invalid-transition `409` error handling using existing API
    error toast patterns.
-   Safe action visibility based on the authenticated user and
    settlement party IDs when available.

Do not assume a user can perform an action just because the UI shows it.
Backend authorization is authoritative.

Do not create a fake member inbox for pending settlements that are not
represented by `/my`. Document the backend endpoint gap described
earlier.

### C. Audit Log

Create a new module:

`client/src/modules/audit-log/`

Suggested structure:

``` text
audit-log/
├── api/
│   └── auditLog.api.ts
├── types/
│   └── auditLog.types.ts
├── hooks/
│   ├── useAuditLogs.ts
│   ├── useAuditLog.ts
│   ├── useEntityAuditLogs.ts
│   └── useActorAuditLogs.ts
├── schemas/
│   └── auditLog.schema.ts
├── pages/
│   ├── AuditLogPage.tsx
│   └── AuditLogDetailsPage.tsx
├── components/
│   ├── AuditLogTable.tsx
│   ├── AuditLogFilters.tsx
│   └── AuditLogDetails.tsx
├── query/
│   └── auditLog.querykey.ts
└── routes/
    └── auditLog.routes.tsx
```

Implement:

-   Tenant-scoped audit log listing.
-   Filters for actor, action, entity type, entity ID, and date range.
-   Pagination and sort order.
-   Audit record detail.
-   Entity history view.
-   Actor history view.
-   Read-only UI.
-   Safe old/new value display with readable labels.
-   Redacted values must remain visibly redacted.
-   Do not render arbitrary raw JSON as trusted HTML.
-   Do not provide create, edit, or delete controls.

Audit Log is tenant-scoped, not meal-session-scoped. Enable its query
using tenant context only; do not block the page when no meal session is
selected.

Restrict the UI to the same admin/manager audience as the backend. Add a
frontend permission constant and role mapping only after checking the
existing role definitions and server access behavior. Do not give
members audit access.

------------------------------------------------------------------------

## 7. Global Integration Requirements

### A. API endpoint constants

Update `shared/constants/api.ts` with typed endpoint constants for:

-   Settlement
    list/create/create-from-calculation/detail/summary/update/cancel/resolve-dispute.
-   Settlement confirmation
    mark-paid/confirm-received/reject/dispute/list/history/my/detail.
-   Audit log list/detail/entity-history/actor-history.

Use string IDs for BIGINT resources. Keep ordinary integer IDs typed as
numbers.

### B. Routes and navigation

Inspect and update only the existing centralized files:

-   `shared/constants/routes.ts`
-   `app/router/dashboard.routes.tsx`
-   `shared/components/layout/sidebar/sidebar.config.ts`
-   `shared/constants/permissions.ts`
-   `shared/constants/rolePermissions.ts`

Requirements:

-   Register the Settlement module and preserve its existing route.
-   Register a Settlement Confirmation page for the current user's
    available confirmation history.
-   Register Audit Log routes for authorized admin/manager users.
-   Add navigation entries only where they fit the current sidebar
    design.
-   Use existing `RoleGuard` and `PermissionGuard` patterns.
-   Do not duplicate route registration.
-   Do not expose audit navigation to ordinary members.

Settlement Confirmation actions should also be integrated into
Settlement details rather than forcing users to navigate away for every
action.

### C. React Query keys and invalidation

Update `shared/constants/queryKeys.ts` using module-owned query-key
factories.

All query keys must include the relevant scope:

-   Settlement: tenant ID + meal-session ID.
-   Confirmation history: tenant ID + meal-session ID + settlement/user
    identity as appropriate.
-   Audit Log: tenant ID only.

Mutation success should invalidate the correct list, detail, summary,
and history queries.

Do not use global cache clearing for ordinary mutations.

Tenant switching must not leak cached records across tenants. Follow the
existing tenant-aware query-key and tenant-switch cache-reset patterns.

### D. Socket.IO and realtime cache updates

The backend emits the existing `SocketEvent.DATA_UPDATED` event with
`RealtimeResource.SETTLEMENT`, tenant ID, meal-session ID, and
settlement information.

The existing client `services/realtime/realtime-invalidation.ts`
currently has no Settlement case.

Required:

-   Inspect `realtime.types.ts`, backend `RealtimeResource`, and all
    existing event consumers.
-   Add Settlement invalidation using the existing settlement
    invalidation helper.
-   Invalidate relevant settlement summary/list/detail and confirmation
    history queries.
-   Keep tenant and meal-session matching checks in `SocketProvider`.
-   Do not invent new socket event names or payload fields.
-   Audit log may be refreshed through explicit query
    invalidation/refetch; do not assume a separate audit socket event
    exists.

### E. Global UX behavior

-   Reuse global mutation toasts.
-   Use the global confirmation modal/store for cancel and
    dispute-resolution confirmation where appropriate.
-   Show meaningful API error messages, especially `403`, `404`, and
    `409`.
-   Disable duplicate submissions while a mutation is pending.
-   Keep forms controlled and validated.
-   Use accessible labels, keyboard-operable controls, and responsive
    layouts.
-   Respect offline behavior already implemented by the app.

------------------------------------------------------------------------

## 8. Suggested Implementation Phases

Complete one phase at a time. Do not skip verification between phases.

### Phase 0 --- Client and Backend Contract Audit

-   Read the existing client Settlement module.
-   Read the three backend modules and route registrations.
-   Confirm exact response types, enums, payloads, and middleware
    access.
-   Identify all client/backend mismatches.
-   Confirm reusable member selectors, table, pagination, loading,
    empty, error, and confirmation components.
-   Produce a concise findings list before implementation.
-   Do not modify backend code.

### Phase 1 --- Shared Client Contract and Foundation

-   Correct Settlement/Confirmation BIGINT ID types.
-   Correct money response types and Settlement status enums.
-   Add API endpoint constants.
-   Add module query-key factories and central query-key exports.
-   Add required permission constants/role mappings based on verified
    backend authorization.
-   Add route constants.
-   Keep all changes client-only.

### Phase 2 --- Complete Settlement Client Module

-   Implement list, filters, search, pagination, sorting, and summary.
-   Implement details and safe calculation snapshot display.
-   Implement create-from-calculation.
-   Restrict update to note and transaction reference.
-   Implement cancel and resolve-dispute actions.
-   Integrate confirmation and audit history panels.
-   Ensure no unsupported delete or amount-edit workflow remains.

### Phase 3 --- Settlement Confirmation Client Module

-   Implement `/my` history.
-   Implement settlement history and detail API calls.
-   Implement payer/payee action forms.
-   Implement mark-paid, confirm-received, reject, and dispute
    mutations.
-   Add state-aware action visibility and clear transition feedback.
-   Document the missing member-facing pending-settlement inbox
    endpoint.

### Phase 4 --- Audit Log Client Module

-   Implement list, filters, pagination, detail, entity history, and
    actor history.
-   Add read-only audit timeline/details.
-   Add tenant-only query behavior.
-   Restrict access to authorized admin/manager roles.
-   Preserve redaction and safe rendering.

### Phase 5 --- Navigation, Realtime, and Cross-Module Integration

-   Register routes.
-   Update sidebar/navigation.
-   Integrate permissions.
-   Add settlement realtime invalidation.
-   Connect settlement details to confirmation and audit history.
-   Check query invalidation and tenant switching.
-   Verify deep links and browser refresh behavior.

### Phase 6 --- Production Verification and Final Review

-   Run client build and lint.
-   Fix all errors introduced by this implementation.
-   Review API contracts against server code.
-   Review RBAC and route access.
-   Review tenant/session query scoping.
-   Review BIGINT ID handling.
-   Review money handling.
-   Review mutation invalidation and realtime behavior.
-   Review loading/error/empty states and responsive behavior.
-   Review accessibility and sensitive data rendering.
-   Review all modified files and `git diff`.
-   Do not claim runtime/API tests passed unless they were actually
    executed.

------------------------------------------------------------------------

## 9. Required Verification

Run commands from the `client/` directory:

``` bash
npm run build
npm run lint
```

Inspect available scripts before running tests. Do not claim automated
tests passed if no test script/framework exists.

### Settlement checks

1.  Paginated list uses server pagination metadata.
2.  Filters and sorting are passed to the backend.
3.  Summary values come from `/summary`.
4.  Create uses `/from-calculation` where appropriate.
5.  No client-side financial calculation is trusted.
6.  Amount and balance values are represented as decimal strings in API
    types.
7.  Only note and transaction reference can be edited.
8.  Cancel requires a reason.
9.  Dispute resolution requires an outcome and reason.
10. No delete action is shown.
11. Every backend status renders correctly.
12. BIGINT IDs remain strings throughout the client.

### Confirmation checks

1.  `/my` uses tenant + meal-session query scope.
2.  History is scoped to the selected settlement and current
    tenant/session.
3.  Payer sees mark-paid only when the actual payer identity is known.
4.  Payee sees confirm/reject only when the actual payee identity is
    known.
5.  Either party sees dispute only when authorized by the
    settlement-party identity.
6.  Backend `403`/`409` responses are handled clearly.
7.  Duplicate submissions are prevented while pending.
8.  Confirmation IDs remain strings.
9.  The UI does not claim a pending-settlement inbox exists when no
    supported endpoint is available.

### Audit Log checks

1.  Audit list is enabled with tenant context even when there is no meal
    session.
2.  Audit requests do not depend on the meal-session query scope.
3.  Only authorized admin/manager users can access the module.
4.  Filters and pagination match backend query names.
5.  Detail/entity/actor history use string entity IDs where applicable.
6.  No create, update, or delete UI exists.
7.  Redacted values remain redacted.
8.  Sensitive values are not displayed or logged.

### Integration checks

1.  Tenant switching cannot show previous tenant data.
2.  Meal-session switching cannot show previous session
    settlement/confirmation data.
3.  Settlement realtime events invalidate the correct queries.
4.  Mutation success invalidates list, detail, summary, and history as
    appropriate.
5.  Browser refresh works on all new routes.
6.  Loading, error, empty, and retry states work.
7.  Responsive layout works on desktop and mobile.
8.  Existing client modules continue to build and lint.

------------------------------------------------------------------------

## 10. Final Report Required from Copilot

After implementation, provide:

1.  Files created.
2.  Files modified.
3.  Features implemented for each of the three modules.
4.  API endpoints and exact request/response types used.
5.  BIGINT ID and money type corrections.
6.  RBAC and navigation changes.
7.  Tenant and meal-session query-key strategy.
8.  Settlement confirmation action rules and UI behavior.
9.  Audit Log read-only behavior and access restrictions.
10. Socket.IO/realtime invalidation changes.
11. Reusable components, hooks, and utilities reused.
12. Client/backend API gaps that remain.
13. `npm run build` result.
14. `npm run lint` result.
15. Tests actually executed and their results.
16. Remaining limitations and recommended next steps.
17. Full list of modified files.

## STRICT FINAL RULES

-   Implement all three client modules as completely as the existing
    backend contract permits.
-   Client-only changes; do not edit `server/`.
-   Do not invent missing backend endpoints.
-   Do not bypass server authorization.
-   Do not trust client-side financial calculations.
-   Do not convert BIGINT identifiers to JavaScript numbers.
-   Do not add unsupported settlement statuses or transitions.
-   Do not show delete or unsupported edit controls.
-   Reuse the existing architecture and shared components.
-   Do not claim completion for features that are not implemented and
    verified.
-   Stop after Phase 6 and provide the final report. Do not start
    unrelated modules.
