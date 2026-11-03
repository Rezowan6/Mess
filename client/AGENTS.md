# Client Engineering Rules (AGENTS.md)

These instructions apply to the entire `client/` directory. Read and follow them before changing or generating frontend code.

## 1. Repository-first workflow

- Work on the currently checked-out branch: `module/monthly-settlement-payments`. Do not switch branches unless explicitly requested.
- Treat the checked-out repository as the source of truth. Inspect the relevant module, its routes, API calls, hooks, types, schemas, components, shared utilities, and callers before making changes.
- Search for an existing component, hook, API helper, query pattern, store, type, constant, or utility before creating another one.
- Make the smallest additive change that solves the task. Preserve existing behavior and public contracts unless a change is required and explained.
- Do not rewrite entire files, refactor unrelated modules, rename existing paths, or add dependencies without a clear reason.
- Do not invent backend endpoints, response shapes, permission names, query keys, socket event names, or business rules. Verify them from the server implementation or existing client contracts.
- If repository evidence is incomplete or inconsistent, report the gap instead of silently guessing.
- Keep changes inside `client/` unless the task explicitly authorizes server changes.

## 2. Client architecture and conventions

The client is a Vite + React + TypeScript application. It uses React Router, TanStack Query, Axios, Zustand, React Hook Form, Zod, Tailwind CSS, DaisyUI, and Lucide React.

The existing architecture is feature/module-oriented:

```text
client/src/
├── app/
│   ├── layouts/          # Application layouts
│   ├── providers/        # App-level providers
│   └── router/           # Root and dashboard route composition
├── modules/              # Feature modules; keep feature code together
├── pages/                # Global pages such as errors
├── services/             # Shared services (query client, socket/realtime)
├── shared/
│   ├── components/       # Shared UI, layout, navigation and feedback
│   ├── config/           # Client environment configuration
│   ├── constants/        # API endpoints, routes, permissions, headers, etc.
│   ├── guards/           # Route/component permission guards
│   ├── hooks/            # Shared hooks
│   ├── lib/              # Shared libraries, including Axios
│   ├── store/            # Shared Zustand stores
│   ├── types/            # Shared API and pagination types
│   └── utils/            # Shared utilities
├── assets/
└── main.tsx
```

Follow the exact casing and naming convention of the neighboring files in the target module. The repository currently contains a mixture of naming styles; do not rename existing files as part of an unrelated task.

A typical feature module should follow the closest existing module's structure, commonly:

```text
modules/<feature>/
├── api/
├── components/
├── hooks/
├── pages/
├── routes/
├── schemas/
├── types/
└── store/                 # Only when feature state genuinely belongs here
```

Do not create every folder by default. Add only what the feature needs and mirror a comparable existing module.

## 3. TypeScript and React

- Keep TypeScript types explicit at API and domain boundaries. Avoid `any`; use `unknown` and narrow it safely when necessary.
- Reuse shared types such as `ApiResponse<T>`, `IPaginationMeta`, and `IPaginationParams` where their contracts match.
- Use function components and existing React patterns from neighboring modules.
- Keep components focused. Put API calls in module API files, server-state orchestration in hooks, validation in schemas, and presentation in components/pages.
- Do not duplicate server state in Zustand when TanStack Query is the established fit.
- Use Zustand for genuine client/global state, following existing stores.
- Keep forms consistent with the existing React Hook Form + Zod approach. Reuse existing form controls and validation patterns.
- Follow the repository's import aliases (`@/`) and existing import sorting/lint conventions.
- Do not introduce a new state-management, form, routing, styling, or data-fetching library.

## 4. API and authentication

- Use the shared Axios instance exported as `API` from `@/shared/lib/axios`. Do not create another Axios instance for ordinary application requests.
- Use `API_ENDPOINTS` from `@/shared/constants/api` for endpoint paths. Add endpoint constants there only after verifying the corresponding backend route.
- Follow the established API module pattern and return correctly typed API response data.
- The shared Axios instance already handles the access-token header, refresh-token cookie flow, credentials, and offline protection. Do not duplicate these concerns in feature modules.
- Do not read, store, or expose refresh tokens in browser JavaScript. Preserve the existing token-storage and refresh-interceptor design.
- Do not hardcode API base URLs or secrets. Use the existing environment configuration.
- Do not log access tokens, cookies, payment credentials, personal data, or other secrets.
- Treat all client input and API responses as untrusted; validate form input and safely handle missing or unexpected response data.

## 5. Tenant and meal-session context

- The shared Axios request interceptor injects the active tenant header and, when present, the active meal-session header from the existing Zustand stores.
- Do not manually add tenant or meal-session headers in individual API functions unless a verified exceptional endpoint requires it.
- Never trust a tenant ID supplied by a form or arbitrary URL as proof of access. Backend authorization and tenant isolation remain authoritative.
- Respect the distinction between tenant-scoped features and meal-session-scoped features. Do not force a meal-session requirement onto endpoints that are tenant-level.
- When tenant or meal-session context changes, follow the existing store and query-cache invalidation patterns. Do not build a parallel context mechanism.
- Ensure query keys include the relevant tenant/session scope when the existing feature pattern requires it, so data from one tenant or session cannot appear in another.
- Do not persist sensitive tenant/session data unnecessarily.

## 6. Server state, query keys, and mutations

- Use the installed TanStack Query v5 patterns already used by neighboring modules.
- Reuse the shared `queryClient` from `@/services/queryClient`.
- Keep query keys centralized where the project already centralizes them; inspect the actual implementation before adding or changing keys.
- Use stable, parameter-aware query keys. Include tenant/session identifiers or filters when required by the data scope.
- Invalidate or update only the relevant queries after mutations. Avoid broad cache resets unless the existing tenant/session switch flow requires them.
- Handle loading, empty, error, success, and mutation-pending states in the UI.
- The shared QueryClient has global mutation success/error toast handling. Avoid duplicate toasts unless a feature has a deliberate reason and follows existing conventions.
- Do not optimistically update financial or other sensitive records unless the rollback and consistency behavior is clearly implemented and appropriate.

## 7. RBAC and route protection

- Reuse `useRBAC`, `PermissionGuard`, and the existing permission constants/mappings.
- Before adding a permission, inspect `shared/constants/permissions.ts`, `rolePermissions.ts`, and the corresponding backend authorization rules.
- Do not invent permission strings or infer backend authorization from the visibility of a UI control.
- Use permission-aware shared controls/guards where appropriate, following neighboring modules.
- Register feature routes through the existing dashboard route composition and use the established route constants/patterns.
- Update sidebar/navigation configuration only when the feature should be navigable, and follow its existing permission-aware configuration.
- Frontend guards improve UX only; they never replace server-side authorization.

## 8. Shared UI and design consistency

Before creating a new component, inspect and reuse existing components under `shared/components`, especially:
- UI controls such as `Button`, `Input`, modal, table, tabs, badges, and action components.
- Layout, sidebar, header, and navigation components.
- Feedback components such as loaders, empty states, and error states.
- Existing form controls and modal/form patterns.
- Existing toast helpers and global confirmation flow.

Additional rules:
- Match the current application's visual language, responsive behavior, spacing, and Tailwind/DaisyUI conventions.
- Prefer Lucide React icons already installed in the project.
- Do not add one-off styling systems or duplicate shared primitives.
- Make tables, dialogs, forms, and actions usable on mobile and keyboard-accessible.
- Provide accessible labels, focus behavior, and clear disabled/loading states.
- Use the existing date, currency, and formatting utilities where appropriate. Do not duplicate formatting logic without need.

## 9. Socket.IO and realtime behavior

- Reuse the existing socket connection and realtime service/hooks. Do not create a second socket client.
- Inspect the actual server socket event constants, payloads, room scoping, and existing client subscriptions before adding realtime behavior.
- Do not invent event names or payload properties.
- Respect tenant/session boundaries when subscribing to events and updating query caches.
- Prefer targeted TanStack Query invalidation or cache updates using the existing realtime pattern.
- Clean up event listeners on unmount and when the relevant context changes.
- Realtime updates are supplementary; the UI must still work through normal API fetching and refetching.

## 10. Financial and business-critical features

For settlements, payments, deposits, expenses, monthly calculations, and other financial workflows:

- Treat backend responses as authoritative for amounts, balances, statuses, and allowed transitions.
- Preserve decimal money values as strings when the backend returns decimal strings. Do not use floating-point arithmetic for authoritative financial calculations.
- Match backend identifier types. If the server returns BIGINT identifiers as strings, use strings in client types and route parameters; do not coerce them to JavaScript numbers.
- Model status values and allowed actions from verified backend contracts. Do not retain stale enums or display actions the server rejects.
- Do not offer edit/delete actions merely because a generic UI component supports them. Verify the actual backend lifecycle and permissions.
- Show confirmation and clear explanations for irreversible or disputed financial actions.
- Do not claim that a payment or settlement is complete until the backend confirms it.
- Never fabricate a missing member-facing endpoint or derive private records from another user's response.

## 11. Error handling and user experience

- Reuse the existing API error parser and toast helpers.
- Avoid swallowing errors or displaying raw server stack traces.
- Keep error messages understandable and avoid exposing internal implementation details.
- Every data-driven page should handle loading, empty, error, and success states.
- Disable duplicate submissions while mutations are pending.
- Preserve form values when appropriate after recoverable errors.
- Use the global confirmation store/modal for destructive or high-impact actions when that is the established pattern.
- Avoid showing duplicate success/error notifications from both local and global handlers.

## 12. Routing and navigation

- Follow the existing `app/router` structure and dashboard route aggregation.
- Use centralized route constants where they exist.
- Keep public and protected routes consistent with the existing guards.
- Do not bypass the authenticated dashboard layout or its providers/initializers.
- Keep navigation labels, icons, and visibility rules consistent with the current sidebar configuration.

## 13. Dependencies, configuration, and build

- Do not add or upgrade packages unless the task requires it and the reason is documented.
- Do not commit `.env` values, credentials, tokens, generated secrets, or local machine configuration.
- Use the existing Vite environment configuration and its established typing/validation.
- Keep code compatible with the versions in `client/package.json`; do not assume APIs from other major versions.
- Preserve the current ESLint and TypeScript configuration.

## 14. Required verification

After implementation, run the available client checks from the `client/` directory:

```bash
npm run lint
npm run build
```

- Fix errors introduced by the change.
- If a check fails because of an unrelated pre-existing issue, report the exact command and relevant error; do not hide it or make unrelated changes.
- If tests exist for the affected feature, run them. Do not claim tests passed if no test suite or test command exists.
- Review the final diff for accidental changes, duplicated code, unused imports, unsafe casts, and unrelated formatting.
- Confirm that tenant/session isolation, permissions, loading/error/empty states, responsive behavior, and API contract alignment were considered.

## 15. Final implementation report

When finishing a task, provide a concise report containing:

1. What was implemented.
2. Files created and modified.
3. API endpoints and permission rules used (only verified ones).
4. Shared components, hooks, stores, and utilities reused.
5. Tenant/session and realtime behavior, if applicable.
6. Commands executed and their actual results.
7. Known limitations, backend gaps, and follow-up work.

Do not claim that a feature is production-ready solely because it compiles. Clearly distinguish implemented behavior from unverified assumptions or remaining work.
