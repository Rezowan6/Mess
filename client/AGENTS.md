# Client AGENTS.md

These rules apply to the entire `client/` application. Read this file and inspect the relevant existing code before making changes.

## 1. Project architecture

The client is a Vite + React 19 + TypeScript application using React Router 7, TanStack Query 5, Axios, Zustand, React Hook Form, Zod, Tailwind CSS 4, DaisyUI, and Socket.IO.

```text
client/
├── public/                  # Static assets
├── src/
│   ├── app/
│   │   ├── layouts/          # Landing and authenticated dashboard layouts
│   │   ├── providers/        # Application-level providers
│   │   └── router/           # Public, protected and dashboard route composition
│   ├── modules/              # Feature-oriented application modules
│   ├── pages/                # Global pages (e.g. errors)
│   ├── services/
│   │   ├── queryClient.ts    # Shared TanStack Query client
│   │   ├── socket.ts         # Shared Socket.IO client
│   │   ├── query/            # Shared query invalidation
│   │   └── realtime/         # Realtime event handling/cache invalidation
│   ├── shared/
│   │   ├── components/       # Shared UI, layout, navigation and feedback
│   │   ├── config/           # Environment configuration
│   │   ├── constants/        # API endpoints, routes, permissions, headers, query keys
│   │   ├── data-display/     # Shared data presentation
│   │   ├── forms/            # Shared form controls/patterns
│   │   ├── guards/           # Route and permission guards
│   │   ├── hooks/            # Shared hooks
│   │   ├── lib/              # Shared libraries (including Axios)
│   │   ├── store/            # Shared Zustand stores
│   │   ├── types/            # Shared API/domain types
│   │   └── utils/            # Formatting, errors and other utilities
│   ├── store/                # Existing app-level stores; inspect before adding stores
│   ├── types/                # Existing app-level types
│   ├── assets/
│   ├── App.tsx
│   ├── main.tsx
│   ├── index.css
│   └── theme.css
├── package.json
├── vite.config.ts
└── tsconfig*.json
```

### Feature modules

Current module inventory (follow the exact existing folder/file casing):

`audit-log`, `auth`, `current-bill`, `dashboard`, `deposit`, `egg`, `egg-rate`, `expense`, `feature`, `home`, `invite`, `khala-bill`, `landing`, `meal-entry`, `meal-planning`, `meal-preference`, `meal-request`, `meal-session`, `meal-setting`, `monthly-calculation`, `monthly-charge`, `my-profile`, `notice`, `notification`, `party-expense`, `payment`, `payment-method`, `plan`, `plan-feature`, `rice`, `rice-payment`, `settings`, `settlement`, `settlement-confirmation`, `sold-product`, `subscription`, `tenant`, and `user-management`.

A typical feature module may follow this structure (create only the folders the feature actually needs):

```text
modules/<module>/
├── api/          # Feature API methods; use the shared Axios instance and verified endpoints
├── components/   # Reusable UI components used only by this feature
├── configs/      # Feature-specific table columns, page settings, labels and UI configuration
├── hooks/        # Feature hooks; TanStack Query queries, mutations and composed UI logic
├── pages/        # Route-level pages/screens; compose feature components and hooks
├── query/        # Feature query keys and invalidation helpers, when not centralized elsewhere
├── routes/       # Feature route objects, if routes are module-owned
├── schemas/      # Zod request/form/query validation schemas
├── store/        # Feature-specific Zustand state, only when local component state is insufficient
├── types/        # Feature API, request, response and domain TypeScript types
├── utils/        # Pure feature-specific helpers and transformations
└── index.ts      # Deliberate public exports, if the module needs a public entry point
```

### Folder responsibilities and boundaries

- `api/`: Keep HTTP request functions here. Do not put React hooks or UI logic in this folder.
- `components/`: Keep feature-specific presentational and composite components here. Move a component to `shared/` only when it is genuinely reusable across unrelated modules.
- `configs/`: Keep static feature configuration here (for example table columns, filters, page actions or status display maps); do not put business rules here.
- `hooks/`: Put React Query hooks and feature-level orchestration here. Keep query/mutation keys consistent with the project's existing convention.
- `pages/`: Keep screen composition here. Avoid putting large API implementations or reusable form/table logic directly in page files.
- `query/`: Keep query-key factories or feature invalidation helpers here only if that matches nearby modules; do not create competing query-key systems.
- `routes/`: Keep route definitions here when the current router architecture expects module-owned routes. Register them through the existing route aggregator.
- `schemas/`: Keep Zod schemas here and align them with actual server validation contracts; client validation does not replace server validation.
- `store/`: Use only for genuine client-side state. Server data belongs in TanStack Query, not duplicated in Zustand.
- `types/`: Define explicit types from verified API contracts. Avoid duplicating shared types that already exist.
- `utils/`: Keep pure, reusable-within-the-module helpers here; shared/general helpers belong in `shared/utils/`.
- `index.ts`: Export only the module's intended public API. Avoid broad barrel exports that create circular dependencies.

**Do not blindly create every folder.** First inspect the closest existing feature module and follow its actual naming, file placement and export conventions. Existing modules may use a slightly different structure; preserve it unless the requested change requires a focused improvement. Keep dependencies flowing in one direction: pages compose components/hooks; hooks call API methods; API methods use shared infrastructure. Avoid importing another module's internal files directly—use an existing public export or shared abstraction where appropriate.

## 2. Routing and application composition

- `src/app/router/index.tsx` composes public routes, protected routes, layouts and global error routes.
- `src/app/router/dashboard.routes.tsx` aggregates feature-module routes.
- Use the existing route constants in `shared/constants/routes.ts`.
- Use existing public/protected route guards and dashboard layout/provider setup. Do not bypass them.
- Add a sidebar item only when the feature should be navigable; follow `shared/components/layout/sidebar/sidebar.config.ts` and its permission/session visibility rules.
- Inspect a neighboring route module before adding or changing route nesting.

## 3. API and authentication

- Use the shared Axios instance `API` from `@/shared/lib/axios`; do not create another ordinary application Axios instance.
- Define verified paths in `shared/constants/api.ts` and call them from the feature's `api/` module.
- Reuse shared `ApiResponse<T>` and pagination types when their contracts match.
- The Axios interceptors already handle access-token attachment, refresh-cookie flow, credentials, offline handling, and active tenant/meal-session headers. Do not duplicate these in feature APIs.
- Never expose refresh tokens, hardcode API URLs/secrets, or log credentials/private data.
- Treat API data as untrusted and handle nullable/optional fields according to the actual server contract.
- Server routes, validation, authorization, response types and business rules are the source of truth. Never invent endpoints or payloads.

## 4. Tenant and meal-session context

- Tenant and meal-session context is managed by the existing Zustand stores and shared Axios interceptors.
- Do not manually attach `X-Tenant-ID` or `X-Meal-Session-ID` unless a verified exceptional endpoint requires it.
- Distinguish tenant-scoped APIs from meal-session-scoped APIs.
- Include tenant/session identifiers in query keys where the data scope requires them.
- On tenant/session changes, follow the existing store and query-cache reset/invalidation behavior. Never introduce a parallel context system.
- Frontend visibility/guards are not security boundaries; backend tenant isolation and authorization remain mandatory.

## 5. Server state and client state

- Use TanStack Query 5 for server state; reuse the shared `queryClient` from `@/services/queryClient`.
- Follow existing centralized query-key patterns (`shared/constants/queryKeys.ts` and/or the module's `query/` files). Inspect the actual feature before adding keys.
- Use parameter-aware keys and invalidate only affected queries after mutations.
- The shared mutation cache already provides global success/error toast behavior. Avoid duplicate notifications.
- Use Zustand only for genuine client/global state; do not mirror query data in a store without a clear reason.
- Handle loading, empty, error, pending and success states.

## 6. Forms, validation and TypeScript

- Use React Hook Form + Zod and the existing shared form controls/patterns.
- Keep API/domain boundaries explicitly typed. Avoid `any`; use `unknown` and narrow safely.
- Reuse shared API, pagination, date, currency and formatting types/utilities.
- Keep components focused: API calls in `api/`, server-state orchestration in hooks, validation in schemas, and UI in components/pages.
- Follow the existing `@/` import alias, naming, casing and lint/import-sort conventions.
- Do not add dependencies or introduce another state, form, routing or data-fetching library without explicit need.

## 7. RBAC and navigation

- Reuse `useRBAC`, `PermissionGuard`, `RoleGuard`, shared permission constants and role-permission mappings.
- Before changing access rules, inspect `shared/constants/permissions.ts`, `rolePermissions.ts`, `roles.ts`, the relevant guards, and server middleware/routes.
- Never invent permission identifiers or assume a hidden button means an API is protected.
- Use permission-aware shared controls and preserve sidebar/mobile/desktop navigation behavior.
- Backend authorization is authoritative.

## 8. Shared UI, responsive design and accessibility

Before creating UI, search `shared/components/`, `shared/forms/` and `shared/data-display/` for existing controls and patterns (Button, Input, Select, Modal, Table, pagination, feedback, layout, confirmation, badges, etc.).

- Reuse shared components, stores, toast/error utilities and formatting helpers.
- Match the existing Tailwind/DaisyUI theme, responsive layout and interaction patterns.
- Use installed Lucide React icons.
- Support mobile layouts, keyboard interaction, accessible labels, focus behavior, and clear disabled/loading states.
- Use the established global confirmation flow for destructive or high-impact actions.

## 9. Realtime

- Reuse `services/socket.ts` and `services/realtime/`; never create a second Socket.IO client.
- Verify server event names, payloads, room/tenant/session scope and existing client listeners before implementation.
- Use existing realtime query invalidation/cache-update patterns.
- Clean up listeners on unmount/context change. Normal API fetching must continue to work if realtime is unavailable.

## 10. Financial and business-critical workflows

For payments, subscriptions, deposits, expenses, bills, calculations and settlements:

- Treat backend amounts, balances, statuses and allowed transitions as authoritative.
- Preserve decimal amounts as strings when returned as decimal strings; do not use floating-point arithmetic for authoritative calculations.
- Preserve server identifier types (including string BIGINT IDs); do not coerce them without verified reason.
- Show only actions permitted by the verified backend lifecycle and authorization.
- Confirm irreversible/disputed actions and never show completion before server confirmation.
- Do not derive private data from another user's endpoint or fabricate missing APIs.

## 11. Required workflow and verification

1. Work on the user's current branch; do not switch branches unless explicitly asked. If branch context is unclear, report it rather than assuming.
2. Inspect the target module end-to-end: API, hooks, types, schemas, components, pages, routes, callers, query keys, shared utilities and relevant server contract.
3. Search for reusable implementations before creating files.
4. Make the smallest targeted change. Preserve existing behavior and avoid unrelated refactors/file rewrites.
5. Keep changes inside `client/` unless server changes are explicitly requested.
6. Do not add packages or change shared architecture without a demonstrated requirement.
7. Review the diff for accidental changes, duplicate logic, unused imports, unsafe casts and contract mismatches.

Run from `client/`:

```bash
npm run lint
npm run build
```

Run relevant tests if a test script/suite exists. Fix issues introduced by the change. Report unrelated pre-existing failures accurately; do not hide them or expand scope to fix them.

## 12. Completion report

At the end, briefly report:

- What changed and why.
- Files created/modified.
- Verified API contracts and permissions used.
- Shared components/hooks/stores/utilities reused.
- Lint/build/tests actually run and their results.
- Remaining gaps or assumptions.

Do not claim production readiness based only on a successful build.
