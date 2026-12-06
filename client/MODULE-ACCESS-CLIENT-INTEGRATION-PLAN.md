# Module Access — Client Integration & Implementation Roadmap

> **Scope:** Complete the client-side integration of every existing `moduleAccess` server route on the `module/monthly-settlement-payments` branch.
>
> **Mode:** Planning only. Do not implement any phase until explicitly requested.
>
> **Analysis baseline:** `Rezowan6/Mess` — branch `module/monthly-settlement-payments`  
> **Inspected tree SHA:** `6f246cc9d8e2fd0db13467aa437928108a881961`

---

## 1. Goal

Build a System Owner-facing Module Access configuration area in the client application and integrate all three server endpoints:

1. Retrieve all active module access configurations.
2. Retrieve one active module configuration by `moduleKey`.
3. Change a module's access mode between `FREE` and `PAID`, subject to the server's `alwaysFree` rule.

The implementation must follow the existing client module architecture and reuse its API client, TanStack Query patterns, route composition, role guards, sidebar configuration, shared page/table/modal/feedback components, and confirmation flow.

**Do not rewrite the existing subscription-access snapshot implementation.** It serves a different purpose and is already consumed by the module subscription guard.

---

## 2. Repository Analysis — Verified Current State

### 2.1 Server module and route registration

Existing server module:

```text
server/src/modules/moduleAccess/
├── moduleAccess.controller.ts
├── moduleAccess.interface.ts
├── moduleAccess.model.ts
├── moduleAccess.repository.ts
├── moduleAccess.route.ts
├── moduleAccess.service.ts
└── moduleAccess.validation.ts
```

The router is mounted in `server/src/app.ts` at:

```text
/api/v1/module-access
```

The route contract is:

| HTTP method | Full endpoint                      | Access middleware   | Request                              |
| ----------- | ---------------------------------- | ------------------- | ------------------------------------ |
| GET         | `/api/v1/module-access`            | `allAccess`         | No body or route parameter           |
| GET         | `/api/v1/module-access/:moduleKey` | `allAccess`         | `moduleKey` route parameter          |
| PATCH       | `/api/v1/module-access/:moduleKey` | `systemOwnerAccess` | `{ "accessMode": "FREE" \| "PAID" }` |

All three routes return the standard server response envelope with HTTP `200` on success.

### 2.2 Server authorization and request-context constraint

Verified middleware behavior:

- `allAccess` includes the `systemOwner` role.
- `allAccess` uses the standard `access()` defaults: authentication, tenant context, meal-session context, and role validation.
- Therefore, both GET endpoints require the client request to carry valid tenant and meal-session context through the existing shared Axios interceptor.
- `PATCH` uses `systemOwnerAccess`, which checks authentication and `req.user.role === "systemOwner"`. It does not add the tenant or meal-session middleware.

**Client requirement:** Do not manually fabricate tenant/session headers or bypass the shared Axios interceptor. The list/detail queries must handle missing tenant or meal-session context and server authorization errors explicitly. Do not silently display stale cached data as a successful fresh request.

### 2.3 Server configuration model

The server model exposes these configuration attributes:

| Field            | Type / meaning                                   |
| ---------------- | ------------------------------------------------ |
| `id`             | Numeric configuration ID                         |
| `moduleKey`      | Unique module identifier                         |
| `displayName`    | Human-readable module name                       |
| `accessMode`     | `FREE` or `PAID`                                 |
| `entitlementKey` | Nullable entitlement/plan-feature lookup key     |
| `alwaysFree`     | Prevents the module from being changed to `PAID` |
| `isActive`       | Whether the configuration is active              |
| `createdAt`      | Creation timestamp                               |
| `updatedAt`      | Last update timestamp                            |

Server retrieval behavior:

- `GET /module-access` returns active configurations only.
- The server sorts the list by `displayName` ascending.
- `GET /module-access/:moduleKey` returns an active configuration only.
- Inactive configurations are not exposed by these current routes.

### 2.4 Server update behavior

`PATCH /module-access/:moduleKey`:

- Accepts only `FREE` or `PAID`.
- Updates only `accessMode`.
- Rejects changing an `alwaysFree` module to `PAID` with HTTP `400`.
- Returns the existing configuration without writing an update when the requested mode is already active.
- Persists an actual change inside a database transaction.
- Creates the audit record in the same transaction:
  - action: `MODULE_ACCESS_MODE_UPDATED`
  - entity type: `MODULE_ACCESS_CONFIG`
  - tenant ID: `null`
  - old and new values are recorded.
- Returns the updated configuration.

**Client requirement:** Treat this as a global configuration change, not a tenant-specific preference. Clearly communicate the global impact before confirming a mode change. Do not create a second audit log from the client.

### 2.5 How module access affects subscriptions

The server's `subscriptionAccess.service.ts` confirms:

- A `FREE` module is accessible without a subscription entitlement.
- A `PAID` module requires a current subscription and a matching plan feature.
- The entitlement lookup key is `entitlementKey ?? moduleKey`.
- The tenant subscription snapshot is returned by the separate endpoint `/subscriptions/access`.

This means the configuration management screen must not confuse a global module configuration with the current tenant's effective access result.

---

## 3. Existing Client Analysis — What Must Be Preserved

### 3.1 Existing subscription snapshot integration

These files already implement the tenant's effective module-access snapshot:

```text
client/src/modules/subscription/
├── api/subscription.api.ts
├── hooks/useModuleAccess.ts
└── types/moduleAccess.types.ts

client/src/shared/guards/
└── moduleSubscription.guard.tsx
```

Current behavior:

- `subscriptionApi.getAccessSnapshot()` calls `API_ENDPOINTS.SUBSCRIPTION.ACCESS`.
- `API_ENDPOINTS.SUBSCRIPTION.ACCESS` maps to `/subscriptions/access`.
- `useModuleAccess()` uses `queryKeys.subscriptions.access(tenantId)`.
- `ModuleSubscriptionGuard` reads `snapshot.data.modules` and checks `hasAccess`.

The existing `IModuleAccessItem` and `IModuleAccessSnapshot` types describe the **tenant subscription snapshot**, not the full server `ModuleAccessConfig` model.

**Non-negotiable:** Keep this hook, endpoint, query-key behavior, snapshot types, and guard behavior intact. Do not repurpose `useModuleAccess()` to call `/module-access`.

The new configuration integration must use separate names, for example:

- `moduleAccessApi`
- `IModuleAccessConfig`
- `useModuleAccessConfigs`
- `useModuleAccessConfig`
- `useUpdateModuleAccessMode`

### 3.2 Existing client architecture to follow

Verified client conventions:

- Feature-oriented modules live under `client/src/modules/`.
- API calls use the shared `API` Axios instance from `@/shared/lib/axios`.
- Endpoint paths are centralized in `client/src/shared/constants/api.ts`.
- Response types use `ApiResponse<T>`.
- TanStack Query hooks use the shared `queryKeys` from `@/shared/constants/queryKeys.ts`.
- Query mutations invalidate the affected list/detail queries through `useQueryClient()`.
- Dashboard feature routes are aggregated in `client/src/app/router/dashboard.routes.tsx`.
- Route constants are centralized in `client/src/shared/constants/routes.ts`.
- System Owner-only feature modules such as Feature and Plan Feature use `RoleGuard`.
- Sidebar and mobile navigation are generated from `client/src/shared/components/layout/sidebar/sidebar.config.ts`.
- Sidebar items are filtered through `useRBAC()`.
- Management pages use shared components such as `ManagementPage`, `Table`, `Button`, and shared feedback components.
- Destructive or high-impact actions use `useConfirmStore`.

Relevant existing reference files:

```text
client/AGENTS.md

client/src/modules/feature/
├── api/feature.api.ts
├── hooks/useFeatures.ts
├── hooks/useUpdateFeature.ts
├── components/FeatureTable.tsx
├── components/FeatureRowActions.tsx
├── pages/FeaturePage.tsx
└── routes/feature.routes.tsx

client/src/modules/plan-feature/
├── api/planFeature.api.ts
├── hooks/usePlanFeatures.ts
├── pages/PlanFeaturePage.tsx
└── routes/planFeature.routes.tsx

client/src/shared/constants/
├── api.ts
├── queryKeys.ts
├── permissions.ts
├── rolePermissions.ts
├── roles.ts
└── routes.ts

client/src/app/router/
└── dashboard.routes.tsx

client/src/shared/components/layout/sidebar/
├── sidebar.config.ts
├── SidebarMenu.tsx
└── DesktopMoreMenu.tsx

client/src/shared/components/navigation/
└── MobileBottomNav.tsx

client/src/shared/guards/
├── role.guard.tsx
├── permission.guard.tsx
└── moduleSubscription.guard.tsx
```

### 3.3 Existing System Owner navigation detail

- `PERMISSIONS.SYSTEM_MANAGE` already exists in `permissions.ts`.
- It is not currently granted in the `ROLES.SYSTEM_OWNER` entry of `ROLE_PERMISSIONS`.
- Sidebar items are filtered by their configured permission.
- `RoleGuard` already supports an explicit `allowedRoles={[ROLES.SYSTEM_OWNER]}` restriction.

Use the existing `SYSTEM_MANAGE` permission for client-side navigation visibility only after adding it to the System Owner permission mapping. Keep `RoleGuard` as the route-level role restriction. The server's `systemOwnerAccess` middleware remains the final authority for PATCH requests; do not invent or claim a new backend permission.

---

## 4. Proposed Client Module Structure

Create a separate feature module because global module configuration is distinct from tenant subscription management.

Proposed structure:

```text
client/src/modules/module-access/
├── api/
│   └── moduleAccess.api.ts
├── components/
│   ├── ModuleAccessTable.tsx
│   ├── ModuleAccessModeBadge.tsx
│   ├── ModuleAccessRowActions.tsx
│   └── ModuleAccessDetailsModal.tsx
├── hooks/
│   ├── useModuleAccessConfigs.ts
│   ├── useModuleAccessConfig.ts
│   └── useUpdateModuleAccessMode.ts
├── pages/
│   └── ModuleAccessPage.tsx
├── routes/
│   └── moduleAccess.routes.tsx
└── types/
    └── moduleAccess.types.ts
```

Only create a component or folder when it is actually needed. Reuse existing shared table, modal, badge, button, skeleton, empty-state, error-state, and confirmation components wherever the current code supports the required behavior.

Do not create a duplicate global Axios client, query client, permission system, modal framework, or table implementation.

---

# 5. Phase-Based Implementation Plan

## Phase 0 — Pre-Implementation Contract Lock

**Goal:** Reconfirm the target branch and exact API/client contracts immediately before coding.

### Inspect

- `client/AGENTS.md`
- All seven files under `server/src/modules/moduleAccess/`
- `server/src/routes/index.ts`
- `server/src/app.ts`
- `server/src/helpers/permission.ts`
- `server/src/middlewares/access.middleware.ts`
- `server/src/middlewares/systemOwner.middleware.ts`
- `server/src/modules/subscription/subscriptionAccess.service.ts`
- Existing subscription snapshot API, hook, types, and guard
- Feature and Plan Feature client modules
- Existing route, permission, sidebar, query-key, and shared UI patterns

### Rules

- Work against the user-requested `module/monthly-settlement-payments` baseline.
- Do not switch branches.
- Do not modify server files.
- Do not rename or refactor the existing subscription snapshot implementation.
- If the local implementation branch differs from the requested branch, stop and report the mismatch rather than switching automatically.

### Completion criteria

- Exact endpoint paths, payload, response envelope, field types, and authorization rules are confirmed.
- Existing client integration boundaries are understood.
- No code changes are made in this phase.

---

## Phase 1 — Client Types, Endpoint Constants, and API Layer

**Goal:** Add a typed API integration for all three `moduleAccess` routes.

### Files to create

- `client/src/modules/module-access/types/moduleAccess.types.ts`
- `client/src/modules/module-access/api/moduleAccess.api.ts`

### Files to modify

- `client/src/shared/constants/api.ts`

### Required type contract

Create a configuration type representing the server model. It should include:

- `id`
- `moduleKey`
- `displayName`
- `accessMode: "FREE" | "PAID"`
- `entitlementKey: string | null`
- `alwaysFree`
- `isActive`
- `createdAt`
- `updatedAt`

Create a dedicated update payload type:

```ts
{
  accessMode: "FREE" | "PAID";
}
```

Use the exact nullable/serialized response contract verified from the server. Avoid `any` and avoid reusing the tenant snapshot interface as the configuration interface.

### Required endpoint constants

Add a separate `MODULE_ACCESS` group to `API_ENDPOINTS`:

| Constant                        | Path                                              |
| ------------------------------- | ------------------------------------------------- |
| `LIST`                          | `/module-access`                                  |
| `BY_MODULE_KEY(moduleKey)`      | `/module-access/${encodeURIComponent(moduleKey)}` |
| `UPDATE_ACCESS_MODE(moduleKey)` | `/module-access/${encodeURIComponent(moduleKey)}` |

Use the exact names consistently throughout the new module.

### Required API methods

Implement only the verified methods:

| API method         | HTTP call                                           | Return type                          |
| ------------------ | --------------------------------------------------- | ------------------------------------ |
| `getAll`           | `GET MODULE_ACCESS.LIST`                            | `ApiResponse<IModuleAccessConfig[]>` |
| `getByModuleKey`   | `GET MODULE_ACCESS.BY_MODULE_KEY(moduleKey)`        | `ApiResponse<IModuleAccessConfig>`   |
| `updateAccessMode` | `PATCH MODULE_ACCESS.UPDATE_ACCESS_MODE(moduleKey)` | `ApiResponse<IModuleAccessConfig>`   |

### Rules

- Use `API` from `@/shared/lib/axios`.
- Use `ApiResponse<T>` from the existing shared API types.
- Do not hardcode an API base URL.
- Do not modify `subscriptionApi.getAccessSnapshot()`.
- Do not add endpoints for create, delete, deactivate, entitlement-key editing, or arbitrary module metadata updates; the server does not expose them.

### Completion criteria

- All three server endpoints have typed client API methods.
- Request paths and PATCH body exactly match the backend.
- Existing subscription snapshot calls remain unchanged.

---

## Phase 2 — Query Keys, Hooks, Mutations, and Cache Consistency

**Goal:** Integrate the API through the existing TanStack Query v5 architecture.

### Files to create

- `client/src/modules/module-access/hooks/useModuleAccessConfigs.ts`
- `client/src/modules/module-access/hooks/useModuleAccessConfig.ts`
- `client/src/modules/module-access/hooks/useUpdateModuleAccessMode.ts`

### Files to modify

- `client/src/shared/constants/queryKeys.ts`

### Required query behavior

**List query**

- Call `moduleAccessApi.getAll`.
- Use a stable query key under a new `moduleAccess` namespace.
- Respect the tenant and meal-session context required by the server's `allAccess` middleware.
- Enable the query only when the required context exists.
- Reuse existing tenant/session context hooks or stores; do not introduce a parallel context implementation.

**Detail query**

- Call `moduleAccessApi.getByModuleKey(moduleKey)`.
- Include `moduleKey` and the request context in its query identity.
- Enable only when the module key and required request context are available.
- Do not fetch a detail record for an empty or undefined key.

**Update mutation**

- Call `moduleAccessApi.updateAccessMode(moduleKey, payload)`.
- Prevent duplicate submissions through the existing mutation-pending state.
- Invalidate the module-access list and relevant detail queries after a successful update.
- Do not fabricate or optimistically calculate the server's resulting configuration.

### Important cross-feature cache rule

The server's module configuration is global, but changing it affects the effective access snapshot returned by `/subscriptions/access` for every tenant.

After a successful mode update:

1. Invalidate all module-access configuration queries.
2. Invalidate cached subscription module-access snapshot queries matching the existing `subscriptions` query-key structure, not unrelated subscription history/current-subscription data.
3. Let `ModuleSubscriptionGuard` refetch the authoritative snapshot through the existing `subscriptionApi.getAccessSnapshot()` implementation.

Use a targeted query-key predicate or equivalent pattern that matches the actual query-key structure. Do not broadly clear the entire QueryClient.

### Completion criteria

- List, detail, and update hooks work through the shared API module.
- Query keys do not mix tenant/session request contexts.
- Updating a global mode refreshes the effective subscription snapshots.
- Existing subscription query behavior is preserved.

---

## Phase 3 — System Owner Module Access Management UI

**Goal:** Provide a usable screen to inspect and change module access configurations.

### Files to create

- `client/src/modules/module-access/pages/ModuleAccessPage.tsx`
- `client/src/modules/module-access/components/ModuleAccessTable.tsx`
- `client/src/modules/module-access/components/ModuleAccessModeBadge.tsx`
- `client/src/modules/module-access/components/ModuleAccessRowActions.tsx`
- `client/src/modules/module-access/components/ModuleAccessDetailsModal.tsx`

### List screen requirements

Display verified configuration data:

- Module display name
- Module key
- Current access mode
- Entitlement key
- Always-free status
- Active status
- Available action

Use server ordering as returned by `getAll`; do not apply an unnecessary client-side reorder.

### Detail requirements

Use the `GET /module-access/:moduleKey` API when the user opens a module's details.

Show the selected configuration using the detail hook. Do not treat the list row as the final detail API response.

### Access-mode update requirements

- Allow the System Owner to request `FREE` or `PAID`.
- Clearly display the current mode.
- Prevent selecting `PAID` when `alwaysFree === true`.
- Explain why a permanently free module cannot be made paid.
- Use the existing confirmation store/modal before a global access-mode change.
- Explain that changing this configuration affects module access across tenants.
- Disable controls while the mutation is pending.
- Show the server-confirmed mode after success.
- Handle server validation errors, especially HTTP `400` for an invalid `alwaysFree` change and HTTP `403` for a non-System Owner.
- Do not provide controls for `isActive`, `displayName`, `moduleKey`, or `entitlementKey`; no matching update route exists.

### UI state requirements

Use the existing shared patterns for:

- Loading skeleton
- Empty state
- Error state with retry
- Table state
- Detail modal loading/error state
- Mutation pending state
- Confirmation flow
- Responsive/mobile layout

Do not add a new table, modal, toast, or feedback framework.

### Completion criteria

- System Owner can inspect the active module configuration list.
- System Owner can open one module's detail view.
- System Owner can change a permitted module mode after confirmation.
- `alwaysFree` restrictions are clear and cannot be bypassed through the UI.
- API errors are visible and understandable.

---

## Phase 4 — Route Registration, RBAC, and Navigation

**Goal:** Expose the new management page using existing application route and navigation conventions.

### Files to create

- `client/src/modules/module-access/routes/moduleAccess.routes.tsx`

### Files to modify

- `client/src/shared/constants/routes.ts`
- `client/src/app/router/dashboard.routes.tsx`
- `client/src/shared/constants/rolePermissions.ts`
- `client/src/shared/components/layout/sidebar/sidebar.config.ts`

### Route requirements

Add a centralized route constant:

```text
MODULE_ACCESS: "/module-access"
```

Register the new feature route through `dashboardRoutes`.

Use the existing `RoleGuard` with:

```text
allowedRoles={[ROLES.SYSTEM_OWNER]}
```

Follow the existing Feature / Plan Feature route pattern. Do not place this configuration screen inside the tenant subscription history or checkout route.

### Navigation requirements

- Add a `Module Access` sidebar item.
- Use an existing Lucide icon and the existing mobile/desktop `more` menu convention.
- Use the existing `PERMISSIONS.SYSTEM_MANAGE` value for client navigation visibility.
- Add `PERMISSIONS.SYSTEM_MANAGE` to the System Owner role mapping only; verify that no tenant role receives it.
- Keep the route's explicit System Owner `RoleGuard`.

`SYSTEM_MANAGE` is a client-side RBAC/navigation permission in this integration. It does not replace or alter the server's `systemOwnerAccess` middleware.

### Completion criteria

- Module Access appears in System Owner navigation.
- It does not appear in other tenant roles' navigation.
- Direct navigation by a non-System Owner is rejected by `RoleGuard`.
- Desktop and mobile More menus both behave consistently.
- Existing dashboard routes remain unchanged apart from registering the new route.

---

## Phase 5 — Integration Testing, Regression Checks, and Final Review

**Goal:** Verify all server route integrations and ensure existing subscription behavior has not regressed.

### API contract checks

Verify:

- `GET /module-access` returns the active configuration list.
- `GET /module-access/:moduleKey` returns the requested active configuration.
- `PATCH /module-access/:moduleKey` sends exactly `{ accessMode: "FREE" | "PAID" }`.
- Invalid module keys and server errors are handled.
- A System Owner can perform the update.
- A non-System Owner cannot perform the update, even if they manually invoke the endpoint.
- `alwaysFree` modules cannot be changed to `PAID`.
- Request context is supplied through the existing Axios interceptor for GET routes.

### UI and cache checks

Verify:

- List loading, empty, error, and retry states.
- Detail modal loading and error states.
- Mode change confirmation and pending state.
- A successful update refreshes list and detail data.
- Subscription access snapshots are invalidated after the global configuration changes.
- `ModuleSubscriptionGuard` continues to read `/subscriptions/access`.
- A tenant with the required plan entitlement sees the correct effective access after refetch.
- A tenant without the required entitlement does not receive a false client-side access result.
- Tenant/session context changes do not display stale configuration-query results as newly fetched data.
- System Owner navigation and direct-route protection work on desktop and mobile.

### Existing behavior regression checks

Confirm that these remain untouched:

- `subscriptionApi.getAccessSnapshot()`
- `useModuleAccess()`
- `IModuleAccessItem`
- `IModuleAccessSnapshot`
- `ModuleSubscriptionGuard`
- Existing subscription routes and pages
- Existing Feature / Plan Feature routes and navigation

### Required repository checks

Run from `client/`:

```bash
npm run lint
npm run build
```

Run relevant existing tests if the repository provides them. Fix only errors introduced by this implementation. Report unrelated pre-existing failures exactly rather than changing unrelated modules.

### Completion criteria

- All three server routes are integrated and tested.
- No duplicate subscription snapshot implementation exists.
- Lint/build outcomes are reported accurately.
- Final diff contains only the files required for Module Access integration and necessary route/navigation registration.

---

## 6. Important Constraints and Decisions

1. **No backend changes in this task.** The server module and routes already exist on the analyzed branch.
2. **No replacement of the subscription snapshot.** `/subscriptions/access` and `/module-access` are separate contracts.
3. **No invented CRUD.** The server exposes only GET list, GET by key, and PATCH access mode.
4. **Global impact.** A mode change affects how the server evaluates the module for all tenants.
5. **`alwaysFree` is server-enforced.** The UI should reflect it, but the server remains authoritative.
6. **Entitlement mapping is not editable here.** The server resolves `entitlementKey ?? moduleKey`; changing that mapping requires a separate backend contract.
7. **Inactive modules are not manageable through these routes.** Both GET handlers use active-only repository methods.
8. **GET context is required.** The current server `allAccess` middleware requires tenant and meal-session context for list/detail requests. Do not hide this dependency or fake the headers.
9. **PATCH is System Owner-only.** The UI guard improves UX; the server middleware enforces the real authorization.
10. **No unrelated refactoring.** Preserve existing module architecture, file naming, route behavior, query patterns, and shared UI components.
11. **Phase isolation.** Implement only the phase explicitly requested. Do not silently move on to later phases.

---

## 7. Recommended Implementation Order

| Order | Phase            | Deliverable                                                |
| ----: | ---------------- | ---------------------------------------------------------- |
|     0 | Contract Lock    | Verified implementation baseline; no code changes          |
|     1 | Types and API    | Typed integration for all three server routes              |
|     2 | Query and Hooks  | Context-aware queries, update mutation, cache invalidation |
|     3 | Management UI    | System Owner module configuration screen and detail modal  |
|     4 | Routing and RBAC | Protected route and System Owner navigation                |
|     5 | Verification     | API, cache, RBAC, regression, lint, and build checks       |

**Start condition:** Wait for an explicit request such as `Phase 1 start`. Do not begin implementation merely because this roadmap has been created.
