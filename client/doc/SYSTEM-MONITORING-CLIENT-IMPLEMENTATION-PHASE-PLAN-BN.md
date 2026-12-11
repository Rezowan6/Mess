# System Monitoring — Client Integrated Implementation Phase Plan (বাংলা)

> **প্রকল্প:** Multi-Tenant SaaS Mess Management System  
> **Branch:** `module/monthly-settlement-payments`  
> **Scope:** System Owner Monitoring UI — প্রথম release-এ Background Job & Worker Monitoring  
> **Document type:** Server contract-based implementation plan (এটি implementation নয়)  
> **Server dependency:** `server/docs/SYSTEM_MONITORING_IMPLEMENTATION_PHASE_PLAN_BN.md`  
> **Core rule:** existing shared UI, hooks, API client, query cache ও RBAC reuse করতে হবে। নতুন monitoring page-এর জন্য duplicate design system / state infrastructure তৈরি করা যাবে না।

---

## 1. উদ্দেশ্য ও scope

Server-side monitoring foundation তৈরি হওয়ার পর System Owner যেন একটি global control center থেকে দেখতে পারেন:

- কোন worker online, stale বা offline।
- কোন background job pending, processing, completed, failed বা retry-wait অবস্থায় আছে।
- Job কতক্ষণ processing-এ আছে, lease expire হয়েছে কি না, retry/last error কী।
- Per-worker processing throughput ও execution duration।
- Meal Notification ও General Notification-এর pipeline health আলাদা করে।
- Alerts open/acknowledged/resolved অবস্থায়।
- Future monitoring domains একই UI pattern-এ যোগ করা যায়।

### Monitoring domains (future expansion)

1. Notification Health
2. Background Jobs & Workers — **প্রথম client release**
3. Payment & Subscription
4. Financial Integrity
5. Database & Infrastructure
6. Security & Authentication
7. Tenant Health
8. Realtime & API Health

প্রথম release-এ Background Job & Worker dashboard ছাড়া অন্য domain-এর page/API implement হবে না। তবে navigation, route, API ও feature-module structure এমন হবে যেন পরবর্তী domain-গুলো একই pattern-এ যোগ করা যায়।

### Non-goals

- Frontend থেকে job retry/cancel/force-run action নয়; server প্রথম release-এ read-only endpoint দেবে।
- Client-এ worker heartbeat তৈরি বা job status অনুমান নয়।
- Frontend-এ server-এর job/lease/retry business rules পুনরায় implement নয়।
- নতুন Zustand store, Axios instance, Socket.IO connection বা custom polling engine নয়।
- Notification pipeline-দুটি একত্রে দেখানো নয়।
- System Owner-এর global monitoring query-তে tenant/session context বাধ্যতামূলক করা নয়।

---

## 2. Existing client architecture analysis

### 2.1 Stack ও application structure

Client application-এ আছে:

- Vite + React 19 + TypeScript
- React Router 7
- TanStack Query 5
- Shared Axios instance
- Zustand stores
- React Hook Form + Zod
- Tailwind CSS 4 + DaisyUI
- Socket.IO client
- Recharts এবং Lucide React

Relevant existing architecture:

```text
client/src/
├── app/
│   ├── layouts/
│   ├── providers/
│   └── router/
├── modules/
│   ├── dashboard/
│   ├── audit-log/
│   ├── plan/
│   ├── feature/
│   ├── plan-feature/
│   └── ...feature modules
├── services/
│   ├── queryClient.ts
│   ├── socket.ts
│   ├── query/
│   └── realtime/
└── shared/
    ├── components/
    ├── constants/
    ├── data-display/
    ├── forms/
    ├── guards/
    ├── hooks/
    ├── lib/
    ├── types/
    └── utils/
```

Feature module convention:

```text
modules/<module>/
├── api/
├── components/
├── configs/
├── hooks/
├── pages/
├── query/       # যদি module-এর convention-এ প্রয়োজন হয়
├── routes/
├── types/
└── utils/       # প্রয়োজন হলে
```

সব folder অন্ধভাবে তৈরি করা যাবে না; feature যতটুকু প্রয়োজন ঠিক ততটুকু create করতে হবে।

### 2.2 System Owner authentication ও global route

বর্তমানে System Owner global platform role হিসেবে আলাদাভাবে support করা আছে:

- `shared/constants/roles.ts` — `ROLES.SYSTEM_OWNER`
- `shared/hooks/useRBAC.ts` — global role resolve করে; tenant membership বাধ্যতামূলক নয়।
- `shared/guards/role.guard.tsx` — নির্দিষ্ট role allow/deny করে।
- Existing System Owner routes:
  - `modules/plan/routes/plan.routes.tsx`
  - `modules/feature/routes/feature.routes.tsx`
  - `modules/plan-feature/routes/planFeature.routes.tsx`
  - `modules/module-access/routes/moduleAccess.routes.tsx`

**Decision:** নতুন route-ও এই existing pattern অনুসরণ করবে। Monitoring route হবে `RoleGuard allowedRoles={[ROLES.SYSTEM_OWNER]}` দিয়ে protected; শুধু frontend navigation hide করে security নিশ্চিত করা যাবে না।

`ProtectedRoute` authentication check করে, কিন্তু monitoring-এর role-specific security-এর জন্য আলাদা route-level RoleGuard দরকার।

### 2.3 System Owner-এর জন্য বিদ্যমান Dashboard shell

`src/app/layouts/Dashboard.layout.tsx`:

- Existing Header, Sidebar, MobileBottomNav ও ScrollToTopButton reuse করে।
- System Owner হলে `MealSessionInitializer` bypass করে; এটি global monitoring page-এর জন্য উপযুক্ত।
- `TenantName` component System Owner-এর ক্ষেত্রে “System Owner” দেখায়।
- `usePrefetchTenantMembers` hook tenantId না থাকলে disabled; global page-এ অপ্রয়োজনীয় tenant member request করা হয় না।

**Decision:** নতুন আলাদা Dashboard layout নয়। Existing shell ব্যবহার করতে হবে। তবে Sidebar-এর meal-session status hook tenant context ছাড়া কী behavior করে তা implementation-এ একবার smoke-test করতে হবে; অকারণে নতুন context/store তৈরি করা যাবে না।

### 2.4 Sidebar/navigation এবং permission

Existing files:

- `shared/components/layout/sidebar/sidebar.config.ts`
- `shared/components/layout/sidebar/SidebarMenu.tsx`
- `shared/components/layout/sidebar/DesktopMoreMenu.tsx`
- `shared/components/navigation/MobileBottomNav.tsx`
- `shared/components/navigation/MobileBottomNavBar.tsx`
- `shared/components/navigation/MobileMoreMenu.tsx`

Current sidebar config `getSidebarItems()` থেকে desktop/mobile menu নেয় এবং `useRBAC().can(permission)` দিয়ে filter করে।

Existing permission:
- `PERMISSIONS.SYSTEM_MANAGE`
- `ROLE_PERMISSIONS[ROLES.SYSTEM_OWNER]`-এ `SYSTEM_MANAGE` অন্তর্ভুক্ত।
- অন্য tenant roles-এর জন্য এই permission থাকা উচিত নয়; implementation-এর আগে role map verify করতে হবে।

**Decision:** নতুন permission string বানানো যাবে না। Sidebar item-এর permission হিসেবে existing `PERMISSIONS.SYSTEM_MANAGE` ব্যবহার করুন। এটি global System Owner menu item; tenant subscription বা meal-session visibility rule যুক্ত করবেন না।

### 2.5 API client ও server state

Existing shared files:

- `shared/lib/axios.ts` — `API`
- `shared/constants/api.ts` — `API_ENDPOINTS`
- `shared/constants/queryKeys.ts` — centralized query-key registry
- `services/queryClient.ts` — shared TanStack Query client

`API` interceptors:
- Auth access token attach করে।
- `withCredentials` ও refresh-cookie flow handle করে।
- Selected tenant এবং meal-session থাকলে context headers attach করে।
- Feature API-তে manually নতুন Axios instance বা সাধারণত manually context headers attach করা যাবে না।

**Global monitoring-এর critical point:**

- System Owner tenant select না করেও monitoring API ব্যবহার করতে পারবেন।
- Backend monitoring router-কে `systemOwnerAccess` দিয়ে global access দিতে হবে; tenant `contextMiddleware` বা subscription guard বাধ্যতামূলক করা যাবে না।
- Client request-এ interceptor incidental tenant header পাঠালেও global endpoint সেটিকে authorization source হিসেবে ব্যবহার করবে না।
- Query key-তে tenantId বা mealSessionId যোগ করা যাবে না, কারণ monitoring data global System Owner scope-এর।

### 2.6 Realtime architecture limitation

বর্তমান:

- `services/socket.ts` — একটি shared Socket.IO client।
- `app/providers/SocketProvider.tsx` — `useCurrentTenantContext()` থেকে tenantId না থাকলে socket connect করে না।
- `services/realtime/realtime.types.ts`-এর `IDataUpdatedPayload` tenantId এবং mealSessionId ভিত্তিক।
- `services/realtime/realtime-invalidation.ts` tenant-specific resource অনুযায়ী query invalidate করে।

**Decision for v1:** monitoring dashboard-এর live update TanStack Query polling দিয়ে হবে। Global System Owner monitoring event-কে tenant-specific `IDataUpdatedPayload`-এ জোর করে যোগ করবেন না; নতুন Socket.IO client/connection তৈরি করবেন না।

Future-এ server global System Owner channel/room-এর explicit authorization + event contract দিলে existing shared socket architecture review করে realtime যোগ করা যাবে। Polling fallback সবসময় থাকবে।

### 2.7 Existing reusable UI components

Monitoring UI তৈরির আগে নিচের component-গুলো reuse করতে হবে:

| Requirement | Existing reusable component |
|---|---|
| Page title, description, content layout | `shared/components/layout/pages/ManagementPage.tsx` |
| KPI/stat cards | `shared/components/ui/SummaryStat.tsx`, `AnimatedNumber.tsx` |
| Worker/Job/Alert table | `shared/components/ui/DataTableSection.tsx`, `Table.tsx`, `Pagination.tsx` |
| Search input | `shared/components/ui/SearchInput.tsx` |
| Status label | `shared/components/ui/Badge/Badge.tsx` |
| Online/offline marker | `shared/components/ui/StatusIndicator.tsx` |
| Event/run history | `shared/components/ui/Timeline.tsx` |
| Empty state | `shared/components/feedback/EmptyState.tsx` |
| API error + retry | `shared/components/feedback/ErrorState.tsx` |
| Loading placeholders | `shared/components/feedback/Skeleton.tsx`, `DataTableSkeleton.tsx`, অথবা উপযুক্ত বিদ্যমান table skeleton |
| Confirmation (future action দরকার হলে) | `shared/components/ui/ConfirmModal.tsx` |
| Tabs/filter navigation (প্রয়োজন হলে) | `shared/components/ui/Tabs.tsx` |

- Shared Table-এর `TableColumn<T>` দিয়ে typed columns তৈরি করতে হবে।
- DataTableSection already SearchInput, pagination, Table, SummaryStat ও fetching indicator compose করে; একই wrapper নতুন করে বানাবেন না।
- Status-to-variant mapping monitoring module-এর `configs/`-এ pure config হিসেবে রাখা যেতে পারে; repeated ternary/inline styling নয়।
- Chart কেবল server API historical time-series data দিলে Recharts ব্যবহার করবেন। শুধুমাত্র current counts থেকে fake trend chart বানানো যাবে না।
- Existing Tailwind/DaisyUI theme classes ও Lucide icon ব্যবহার করতে হবে; নতুন icon package বা design tokens নয়।

---

## 3. Server contract — client-এর data model

Client implementation server plan-এর endpoint, response shape ও permission contract-এর ওপর নির্ভরশীল। Server code/route বাস্তবে merge না হওয়া পর্যন্ত নিচের endpoint-গুলো **planned contract**, production-এ available endpoint হিসেবে ধরে নেওয়া যাবে না।

### 3.1 Planned API endpoints

`API_ENDPOINTS.SYSTEM_MONITORING` group-এ যুক্ত হবে:

| Method | Planned endpoint | UI usage |
|---|---|---|
| GET | `/system-monitoring/overview` | Dashboard summary |
| GET | `/system-monitoring/workers` | Worker list |
| GET | `/system-monitoring/jobs` | Filtered/paginated job list |
| GET | `/system-monitoring/jobs/:source/:jobId` | Job details |
| GET | `/system-monitoring/alerts` | Alert list/history |

Actual path prefix/baseURL এবং response envelope server implementation থেকে verify করে `API_ENDPOINTS`-এ বসাতে হবে। Client-এ raw endpoint string ছড়িয়ে দেওয়া যাবে না।

### 3.2 Overview response — expected UI fields

Server final contract অনুযায়ী exact types adjust হবে। UI-র জন্য প্রয়োজনীয় logical data:

- `generatedAt`
- `healthStatus` / overall status
- Worker count: online, stale, offline
- Job count: pending, processing, completed, failed
- Stuck jobs এবং expired leases
- Notification pipeline counts (Meal ও General Outbox আলাদা)
- Open alerts count এবং critical/high/medium summary

Response-এ raw SQL, worker secret, full error stack বা notification body থাকবে না।

### 3.3 Worker response

- `workerId`, `instanceId`, `workerName`
- `workerType`, `processRole`, `hostName`, `processId`
- `status`: starting / online / stopping / stopped / derived stale/offline
- `startedAt`, `lastHeartbeatAt`, `stoppedAt`
- `lastRunStartedAt`, `lastRunCompletedAt`, `lastRunStatus`, `lastDurationMs`
- `successCount`, `failureCount`, `processedCount`
- `lastErrorSummary`

Client offline/stale status নিজের মতো করে guess করবে না; backend-এ returned computed liveness status authoritative হবে।

### 3.4 Job response

Normalized read model:

- `source`, `jobId`, `jobType`, `tenantId`, nullable `mealSessionId`
- `status`: pending / processing / completed / failed / retry_wait / unknown
- `totalCount`, `processedCount`, `successCount`, `skippedCount`, `failedCount`, nullable `progressPercent`
- `attempts/retryCount`, nullable `maxAttempts`
- `workerId/lockedBy`, `lockedAt`, `leaseExpiresAt`, `lastHeartbeatAt`
- `createdAt`, nullable `startedAt`, `completedAt`, `durationMs`
- `lastErrorSummary`, `errorCategory`, `errorCode`, `diagnosticRef`
- `isStuck`, `isLeaseExpired`, `isHeartbeatStale`

**Rules:**
- BIGINT ID string হলে string-ই রাখুন; number coercion নয়।
- Decimal/financial values monitoring UI-তে এলে backend-provided representation বজায় রাখতে হবে।
- Null value-কে zero বা false ধরে নেওয়া যাবে না।
- `createdAt` দিয়ে start time বা duration অনুমান নয়।
- Parent job এবং item count double-count নয়।
- Frontend status/lease business logic compute করবে না।

### 3.5 Alert response

- `id`, `alertKey`, `type`, `severity`, `status`
- `source`, nullable `workerId`, nullable `jobId`, nullable `tenantId`
- `title`, sanitized `summary`
- `openedAt`, nullable `acknowledgedAt`, nullable `resolvedAt`
- `lastObservedAt`, nullable `resolvedReason`

First release-এ alerts read-only. Server explicit acknowledge/update endpoints না দিলে button/action দেখানো যাবে না।

### 3.6 Pagination/filter contract

Jobs/workers/alerts list server-side pagination ও validated filters ব্যবহার করবে। Client query params server schema-এর সঙ্গে exact match হতে হবে। UI pagination metadata actual response-এর `meta` contract অনুযায়ী typed হবে।

সম্ভাব্য filters:
- Job: source, jobType, status, tenantId, date range, stuckOnly।
- Worker: workerType, processRole, liveness status।
- Alert: status, severity, type।

Filter names final server validation schema দেখে ঠিক করতে হবে; client নিজের মতো API query keys বানাবে না।

---

## 4. Proposed client module structure

প্রস্তাবিত module:

```text
client/src/modules/system-monitoring/
├── api/
│   └── systemMonitoring.api.ts
├── components/
│   ├── MonitoringOverviewCards.tsx
│   ├── WorkerStatusTable.tsx
│   ├── JobMonitorTable.tsx
│   ├── JobMonitorFilters.tsx
│   ├── JobMonitorDetails.tsx
│   ├── MonitoringAlertTable.tsx
│   └── MonitoringLastUpdated.tsx
├── configs/
│   ├── monitoring-status.config.ts
│   ├── worker.columns.tsx
│   ├── job.columns.tsx
│   └── alert.columns.tsx
├── hooks/
│   ├── useMonitoringOverview.ts
│   ├── useMonitoringWorkers.ts
│   ├── useMonitoringJobs.ts
│   ├── useMonitoringJobDetails.ts
│   └── useMonitoringAlerts.ts
├── pages/
│   ├── SystemMonitoringPage.tsx
│   ├── MonitoringWorkersPage.tsx
│   ├── MonitoringJobsPage.tsx
│   └── MonitoringAlertsPage.tsx
├── routes/
│   └── systemMonitoring.routes.tsx
└── types/
    └── systemMonitoring.types.ts
```

এটি implementation target structure; actual page composition অনুযায়ী অপ্রয়োজনীয় component/page বাদ দিতে হবে। এক ফাইলে ছোট config যথেষ্ট হলে আলাদা folder/file বাড়াবেন না। Query keys project convention অনুযায়ী central `shared/constants/queryKeys.ts`-এ রাখবেন; একই সঙ্গে আরেকটি duplicate local query-key registry করবেন না।

---

## 5. Phase-based implementation

### Phase 0 — Server contract verification & client baseline

**উদ্দেশ্য:** Frontend যেন অনুমান করে API integration না করে।

যাচাই:
1. Server plan `server/docs/SYSTEM_MONITORING_IMPLEMENTATION_PHASE_PLAN_BN.md`।
2. Server-এর implemented route, permission policy, Zod validation ও response interfaces।
3. Overview, workers, jobs, job details, alerts endpoints available কি না।
4. Global System Owner access tenant/session context ছাড়া কাজ করে কি না।
5. BIGINT IDs, null fields, status mapping, pagination এবং alert severity shape।
6. Client `AGENTS.md`, `routes.ts`, `dashboard.routes.tsx`, `sidebar.config.ts`, `useRBAC.ts`, `rolePermissions.ts`।
7. Existing shared UI components এবং `queryClient.ts` defaults।

**Deliverable:** server response contract-এর সঙ্গে matching client TypeScript types ও exact endpoint map। এই phase-এ UI বানানোর আগে contract verify করতে হবে।

**Acceptance:** planned server endpoint এখনো implement না হলে placeholder/mock endpoint দিয়ে production API integration দাবি করা যাবে না।

### Phase 1 — Feature module foundation & API integration

**Files:**
- New: `modules/system-monitoring/types/systemMonitoring.types.ts`
- New: `modules/system-monitoring/api/systemMonitoring.api.ts`
- Update: `shared/constants/api.ts`
- Update: `shared/constants/queryKeys.ts`

**কাজ:**
1. Server response-এর matching TypeScript interfaces তৈরি।
2. Existing `ApiResponse<T>`, `IPaginationMeta`, pagination params types reuse; equivalent type আগে আছে কি না search করুন।
3. `API_ENDPOINTS.SYSTEM_MONITORING` group-এ সব path centralize।
4. API methods শুধু shared `API` instance ব্যবহার করবে।
5. `getOverview`, `getWorkers`, `getJobs`, `getJobDetails`, `getAlerts` typed methods হবে।
6. List API-তে TanStack Query signal `AbortSignal` pass করার ব্যবস্থা রাখুন।
7. Server-provided nullable fields ও string IDs preserve করুন।

**Query-key design:**

```text
queryKeys.systemMonitoring.all
queryKeys.systemMonitoring.overview
queryKeys.systemMonitoring.workers(filters)
queryKeys.systemMonitoring.jobs(filters)
queryKeys.systemMonitoring.jobDetails(source, jobId)
queryKeys.systemMonitoring.alerts(filters)
```

এগুলো নামের proposal; existing `queryKeys` object-এর naming style অনুসরণ করে স্থির করতে হবে। Query key global scope হবে—tenantId/mealSessionId যোগ নয়।

**Acceptance:**
- No new Axios instance।
- No duplicate API response/pagination type।
- API endpoint literals শুধু constants-এ।
- All request/response types server schema-এর সঙ্গে match করে।

### Phase 2 — System Owner route, permission & navigation

**Files:**
- New: `modules/system-monitoring/routes/systemMonitoring.routes.tsx`
- Update: `shared/constants/routes.ts`
- Update: `app/router/dashboard.routes.tsx`
- Update: `shared/components/layout/sidebar/sidebar.config.ts`

**কাজ:**
1. `ROUTES.SYSTEM_MONITORING` constant যোগ।
2. Route-এ `RoleGuard allowedRoles={[ROLES.SYSTEM_OWNER]}` ব্যবহার।
3. `dashboard.routes.tsx`-এ feature route register।
4. Sidebar config-এ System Monitoring item যোগ; permission `PERMISSIONS.SYSTEM_MANAGE`।
5. Desktop/mobile placement UX অনুযায়ী নির্ধারণ; একই config থেকে উভয় navigation render হবে।
6. Monitoring route-এ `ModuleSubscriptionGuard`, tenant role guard বা meal-session guard লাগবে না।
7. Global System Owner-এর জন্য existing DashboardLayout reuse।

**Security:**
- System Owner ছাড়া direct URL access করলে 403 route-এ redirect।
- UI guard backend security-এর বিকল্প নয়; server `systemOwnerAccess` অবশ্যই enforce করবে।
- Existing `SYSTEM_MANAGE` UI permission registry reuse; নতুন duplicate permission identifier নয়।

**Acceptance:**
- System Owner tenant না বেছে monitoring route খুলতে পারে।
- Tenant roles sidebar item দেখতে পায় না এবং direct route access পায় না।
- Existing System Owner plan/feature/module-access navigation অক্ষত।

### Phase 3 — Query hooks, polling & cache behavior

**Files:**
- New hooks under `modules/system-monitoring/hooks/`
- `queryKeys.systemMonitoring` from Phase 1।

**কাজ:**
1. প্রতিটি endpoint-এর জন্য focused `useQuery` hook।
2. Query hooks server state handle করবে; component-এ direct Axios call নয়।
3. TanStack Query-এর existing shared QueryClient reuse।
4. Monitoring hooks-এ polling interval explicit override; global default 5-minute staleTime-এর ওপর নির্ভর নয়।
5. Suggested initial polling:
   - Overview: 15–30 seconds
   - Workers: 10–15 seconds
   - Processing jobs: 10–15 seconds
   - Alerts: 20–30 seconds
   - Job details: 5–10 seconds only while a processing job detail is open
6. Actual interval server query cost/load এবং operational need অনুযায়ী tune করতে হবে; প্রতিটি panel অতিরিক্ত অপ্রয়োজনীয় request করবে না।
7. `refetchIntervalInBackground: false` এবং page unmount/disabled state দিয়ে background tab polling বন্ধ রাখা।
8. `refetchOnWindowFocus` behavior hook-level-এ নির্ধারণ; global QueryClient config অকারণে পরিবর্তন নয়।
9. Pagination/filter change-এ query key update; previous page data placeholder দেখালে filter mismatch/old data clearly handle।
10. API failure হলে shared error handling + ErrorState; repeated toast/poll error noise এড়াতে query-level retry behavior carefully set (default retry=1)।

**Realtime decision:** v1 polling-only। SocketProvider tenantId ছাড়া connect করে না এবং existing realtime payload tenantId-required; নতুন socket client বা global event fake করা যাবে না। Future server global event contract এলে আলাদা phase হবে।

**Acceptance:**
- Tenant ID ছাড়া query enabled থাকে।
- Polling page unmount বা browser background-এ অপ্রয়োজনীয়ভাবে চলবে না।
- Filter/pagination সঠিক cache entry তৈরি করে।
- API unavailable হলে screen usable error state দেখায়, app-wide auth/session state clear করে না।

### Phase 4 — Monitoring overview page

**Files:**
- New: `pages/SystemMonitoringPage.tsx`
- New: `components/MonitoringOverviewCards.tsx`
- Reuse: `ManagementPage`, `SummaryStat`, `Badge`, `StatusIndicator`, `ErrorState`, `Skeleton`।

**UI sections:**

1. Header: “System Monitoring”, short description, generated/last updated timestamp।
2. Overall health: Healthy / Degraded / Critical — server status authoritative।
3. Worker summary: Online / Stale / Offline।
4. Job summary: Pending / Processing / Failed / Completed।
5. Stuck jobs / expired leases।
6. Notification pipeline summary:
   - Meal Notification: persistence/realtime/push stages আলাদা।
   - General Notification: fanout/persistence/realtime/push stages আলাদা।
7. Open alerts summary এবং severity counts।
8. Links to Workers, Jobs এবং Alerts pages।

**Rules:**
- `SummaryStat` reuse করে KPI cards compose; নতুন KPI card framework নয়।
- Status label-এর জন্য shared `Badge` ও `StatusIndicator`; consistent config map।
- GeneratedAt timestamp visible; stale data হলে old snapshot বোঝা যায়।
- API loading/error/empty state reuse।
- Server data unavailable হলে static sample numbers/false-green “Healthy” status দেখাবেন না।

**Acceptance:** Overview শুধুই server summary render করে; client-side fabricated metrics নেই।

### Phase 5 — Worker monitoring page

**Files:**
- New: `pages/MonitoringWorkersPage.tsx`
- New: `components/WorkerStatusTable.tsx`
- New: `configs/worker.columns.tsx`

**Table columns (server contract অনুযায়ী):**
- Worker name / type
- Process role
- Host / process ID (safe metadata only)
- Status: online / stale / offline
- Last heartbeat
- Last run status
- Last run duration
- Success / failure / processed count

**UI behavior:**
- `DataTableSection` + `Table` reuse।
- Server pagination/filter থাকলে server-side filter; শুধু বর্তমান page-এর client-side search-কে global search বলে দেখাবেন না।
- Online/Offline indicator shared `StatusIndicator`; Badge variant centralized config।
- Worker details চাইলে row expand/detail panel reuse existing Accordion/Modal only if needed; standalone detail endpoint না থাকলে নতুন API invent নয়।
- Stale/offline reason backend status / safe summary থেকে দেখাতে হবে।

**Acceptance:** একই process-এর worker rows ও different worker runtime-গুলো server identity অনুযায়ী unique থাকে; UI duplicate worker বানায় না।

### Phase 6 — Background Jobs list ও job details

**Files:**
- New: `pages/MonitoringJobsPage.tsx`
- New: `components/JobMonitorTable.tsx`
- New: `components/JobMonitorFilters.tsx`
- New: `components/JobMonitorDetails.tsx`
- New: `configs/job.columns.tsx`

**List columns:**
- Job ID + source
- Job type
- Tenant ID / Meal Session ID
- Status
- Progress (server-provided percent/counters)
- Attempts / retry count
- Worker / lockedBy
- Started / created time
- Duration / processing age
- Lease expiry / stuck indicator
- Last error summary

**Filter controls:**
- Source: Generation / Approval / Current Bill Bulk / Meal Notification Outbox / General Notification Outbox
- Status, job type
- Tenant ID
- Stuck/expired lease only
- Date range

**Details panel:**
- Normalized job metadata
- Progress counters
- Started/completed/duration timestamps
- Worker ownership and lease
- Retry/next retry metadata
- Sanitized error/category/code/diagnostic reference
- Source-specific extra fields read-only হিসেবে; source semantics বদলানো নয়।

**Important separation:**
- Generation job, Approval job, Current Bill bulk job আলাদা source হিসেবে দেখাতে হবে।
- Meal Notification Outbox এবং General Notification Outbox আলাদা pipeline/stage।
- Approval parent job summary এবং item rows double-count নয়।
- Current Bill main job success মানেই তার notification transfer completed—এমন UI assumption নয়।

**Acceptance:**
- Sorting/filter/pagination server contract অনুযায়ী।
- Long ID string হিসেবে render।
- Null timestamps/error safe placeholder (যেমন “—”); ভুল করে 0/1970 দেখানো নয়।
- No retry/cancel action v1।

### Phase 7 — Alerts UI & status history

**Files:**
- New: `pages/MonitoringAlertsPage.tsx`
- New: `components/MonitoringAlertTable.tsx`
- New: `configs/alert.columns.tsx`

**Display:**
- Severity
- Alert type
- Status
- Source / worker / job reference
- Opened at / last observed
- Acknowledged / resolved time (যদি থাকে)
- Server-provided summary

**UI rules:**
- Existing Badge, Table, DataTableSection, Timeline use।
- Critical/high/medium severity mapping config-based।
- `Timeline` শুধু actual event history API দিলে ব্যবহার; fabricated alert timeline নয়।
- Alert acknowledge/resolve actions server endpoints ও permission যোগ না হওয়া পর্যন্ত hidden/not implemented।
- Alert counts overview ও alerts page-এর filters মিলিয়ে হবে।

**Acceptance:** repeated server polling একই alert row duplicate করে না; stable `alertKey/id` দিয়ে rendering key।

### Phase 8 — Responsive UX, accessibility & operational polish

- Desktop table ও mobile screen width পরীক্ষা।
- Mobile-এ columns hide/stack করার জন্য existing `TableColumn.hideOnMobile` ব্যবহার।
- Long IDs, diagnostic references ও timestamps readable / copy support প্রয়োজন হলে existing copy utility reuse।
- Loading, background refetch, empty, stale-data, error এবং offline state আলাদা করে handle।
- Last successful fetch time visible; request pending হলে existing data অকারণে blank করবেন না।
- Accessible table headers, meaningful labels, keyboard navigation, focus state।
- ErrorState retry shared API refetch করবে; page reload বা logout নয়।
- Theme support existing theme tokens থেকে।

### Phase 9 — Verification & rollout

**Client verification:**

```bash
cd client
npm run lint
npm run build
```

বর্তমান `client/package.json`-এ configured test script নেই। Existing test tooling পাওয়া না গেলে নতুন test stack/dependency শুধু monitoring page-এর জন্য যুক্ত করবেন না। Type checking/build, lint এবং manual smoke test বাধ্যতামূলক; repository-তে test tooling থাকলে relevant unit/component test যোগ করা যাবে।

**Manual smoke test:**

1. System Owner fresh login — tenant select না করেও monitoring page open।
2. System Owner direct URL refresh — route works।
3. Admin, Manager, Member এবং other tenant roles — sidebar item hidden + direct URL blocked।
4. API 401/403, 500, network offline — correct error state।
5. Overview polling ও browser background/foreground behavior।
6. Worker status change এবং stale heartbeat reflection।
7. Job pending → processing → completed/failed status change reflection।
8. Long BIGINT IDs, null timestamps, null error, empty list।
9. Job filters, pagination, search এবং detail endpoint।
10. Meal Notification ও General Notification counts/rows পৃথক।
11. Current Bill bulk job ও outbox event একে অন্যের completion হিসেবে ভুল দেখায় না।
12. Existing dashboard/plan/feature/module access routes unaffected।

**Rollout dependency:**
1. Server migration এবং server monitoring API staging-এ complete।
2. Sample response/TypeScript contract verify।
3. Client API + route integration deploy।
4. System Owner-এ initial smoke test।
5. Polling interval ও API load review।
6. Worker/Job/Alerts screens enable।
7. Monitoring domains incrementally add; existing global API client/query keys/shared UI pattern reuse।

---

## 6. Reuse checklist — duplicate code নিষেধ

Implementation-এর আগে ও চলাকালে reuse confirm করুন:

| Existing file/pattern | Use |
|---|---|
| `shared/constants/roles.ts` | `ROLES.SYSTEM_OWNER` |
| `shared/constants/permissions.ts` | `PERMISSIONS.SYSTEM_MANAGE` |
| `shared/constants/rolePermissions.ts` | Existing System Owner permission mapping; unnecessary duplicate permission নয় |
| `shared/hooks/useRBAC.ts` | Global role resolution ও UI visibility |
| `shared/guards/role.guard.tsx` | System Owner-only route |
| `shared/lib/axios.ts` | Existing `API` instance, auth/refresh handling |
| `shared/constants/api.ts` | Central endpoint registry |
| `shared/constants/queryKeys.ts` | Central monitoring query keys |
| `services/queryClient.ts` | Existing QueryClient ও global error behavior |
| `ManagementPage.tsx` | Page shell |
| `DataTableSection.tsx`, `Table.tsx`, `Pagination.tsx`, `SearchInput.tsx` | Filtered list UI |
| `SummaryStat.tsx`, `AnimatedNumber.tsx` | Overview metric cards |
| `Badge`, `StatusIndicator` | Status/severity |
| `Timeline.tsx` | Actual server event history |
| `EmptyState`, `ErrorState`, existing skeletons | Feedback states |
| `services/socket.ts` | Future authorized global realtime only after server contract; new client নয় |
| `shared/utils/date.utils.ts`, `format.utils.ts`, `getErrorMessage.ts` | Date/error/text formatting |

### নিষিদ্ধ duplication

- Monitoring-এর জন্য নতুন Axios client বা custom auth refresh logic।
- Server data duplicate করে Zustand store।
- আলাদা generic table/search/pagination component যদি shared component যথেষ্ট হয়।
- Local status label mapping একই জিনিস বহু component-এ copy।
- Client-side lease/stuck/failure threshold logic।
- Tenant-scoped socket payload-এর মধ্যে global monitoring event inject।
- Existing server endpoint confirm না করে route/payload বানিয়ে নেওয়া।
- System Owner-এর জন্য fake tenant/session নির্বাচন বা hidden tenant dependency।

---

## 7. Final acceptance checklist

- [ ] Server contract verified and implemented before enabling UI.
- [ ] System Owner-only route using existing `RoleGuard`।
- [ ] Sidebar item existing `SYSTEM_MANAGE` permission দিয়ে gated।
- [ ] System Owner-এর tenant না থাকলেও monitoring data fetch হয়।
- [ ] Existing `API`, `API_ENDPOINTS`, `queryKeys`, `queryClient` reuse।
- [ ] Overview page server-provided metrics দেখায়।
- [ ] Worker page online/stale/offline, heartbeat ও last run দেখায়।
- [ ] Job page source/status/progress/retry/lease/error/duration দেখায়।
- [ ] Meal এবং General Notification Outbox পৃথকভাবে দেখানো হয়।
- [ ] Alert page server alert state render করে।
- [ ] Polling bounded, page-aware এবং background tab-এ বন্ধ।
- [ ] v1 read-only — কোনো unsupported job action নয়।
- [ ] Shared ManagementPage/Table/Badge/StatusIndicator/Stat/feedback components reuse।
- [ ] Mobile/responsive/accessibility verified।
- [ ] `npm run lint` এবং `npm run build` pass।
- [ ] Existing feature routes, tenant context এবং dashboard behavior unchanged।

**Implementation order:** Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 4 → Phase 5 → Phase 6 → Phase 7 → Phase 8 → Phase 9।

**এটি client plan-এর প্রথম release।** Server-এর Background Job & Worker Monitoring API stable হওয়ার পরে এই plan অনুসারে client integrate করতে হবে। পরবর্তী ৭টি monitoring domain নতুন duplicate infrastructure ছাড়া একই module pattern, API client, query cache, RBAC ও shared UI reuse করে যুক্ত হবে।
