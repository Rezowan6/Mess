# Notification Monitoring — Client Implementation Phase Plan (বাংলা)

> **Project:** Smart Mess Management System — Multi-Tenant SaaS  
> **Target Branch:** notification-monitoring  
> **Scope:** System Owner-এর জন্য Notification Monitoring Client UI  
> **Server module:** server/src/modules/notificationMonitoring/  
> **Server API base:** /api/v1/system-owner/notification-monitoring  
> **Document type:** বর্তমান Server implementation এবং Client architecture বিশ্লেষণভিত্তিক phase-wise implementation plan। এই document commit-এ application source code পরিবর্তন করা হচ্ছে না।

---

## 1. Implementation-এর লক্ষ্য

Server-side Notification Monitoring API ইতিমধ্যে branch-এ আছে। এখন Client-এ System Owner-এর জন্য পূর্ণাঙ্গ Notification Monitoring Control Center তৈরি করতে হবে, যেখান থেকে তিনি:

- General Notification এবং Meal Notification pipeline আলাদাভাবে ও একসঙ্গে পর্যবেক্ষণ করতে পারবেন।
- কোন notification কোন stage-এ pending, processing, completed, failed, skipped বা stuck তা বুঝতে পারবেন।
- Tenant, member, notification type, source, aggregate status, stage এবং date range দিয়ে filter করতে পারবেন।
- Attempts, last error, lease, timestamps এবং retry eligibility দেখতে পারবেন।
- Server অনুমতি দিলে নির্দিষ্ট stage retry করতে পারবেন।
- সর্বোচ্চ ২০টি selected stage একবারে batch retry করতে পারবেন।
- Tenant-wise notification volume এবং Member-wise history দেখতে পারবেন।
- Loading, empty, filtered-empty, error, offline, stale-data এবং mutation-pending state বুঝতে পারবেন।

**মূলনীতি:** Client-এ Notification delivery logic, retry eligibility business rule, outbox transition বা worker processing logic implement করা যাবে না। এগুলোর source of truth Server। Client শুধু Server-এর দেওয়া data এবং action permission ব্যবহার করবে।

---

## 2. Server-side Analysis — বর্তমান বাস্তব Implementation

এই branch-এর actual route/controller/service/repository/interface/validation code যাচাই করা হয়েছে। Server planning document-এর proposed route নয়, actual code-ই Client-এর contract।

### 2.1 Server module ও integration files

বর্তমান module:

- server/src/modules/notificationMonitoring/notificationMonitoring.route.ts
- server/src/modules/notificationMonitoring/notificationMonitoring.controller.ts
- server/src/modules/notificationMonitoring/notificationMonitoring.service.ts
- server/src/modules/notificationMonitoring/notificationMonitoring.repository.ts
- server/src/modules/notificationMonitoring/notificationMonitoring.interface.ts
- server/src/modules/notificationMonitoring/notificationMonitoring.logic.ts
- server/src/modules/notificationMonitoring/notificationMonitoring.validation.ts

Integration:

- server/src/routes/index.ts
- server/src/app.ts
- server/src/helpers/permission.ts
- server/src/modules/auditLog/
- server/src/database/migrations/20261212080000-add-notification-monitoring-audit-values.js

### 2.2 API access ও security

Server route mount:

**/api/v1/system-owner/notification-monitoring**

Router-এর শুরুতে existing systemOwnerAccess middleware আছে।

অর্থাৎ:

- শুধু authenticated SYSTEM_OWNER global monitoring API ব্যবহার করতে পারবেন।
- Tenant Admin, Manager বা Member এই global API ব্যবহার করতে পারবেন না।
- Global endpoint-এর জন্য tenant membership বা active meal session দরকার হওয়ার কথা নয়।
- Client-এ নতুন role, permission বা auth handling বানানো যাবে না।
- Client থেকে actorId পাঠানো যাবে না; actor authenticated req.user থেকে Server নেয়।
- Client নিজে X-Tenant-ID বা X-Meal-Session-ID manually attach করবে না।
- Existing shared Axios interceptor পরিবর্তন করা যাবে না।

Client route protection-এ existing RoleGuard এবং ROLES.SYSTEM_OWNER reuse করতে হবে। Backend-এর systemOwnerAccess-ই final security boundary।

### 2.3 General এবং Meal pipeline আলাদা থাকবে

Server normalized DTO দেয়, কিন্তু মূল pipeline এবং state machine আলাদা।

| বিষয় | General Notification | Meal Notification |
|---|---|---|
| Source | general | meal |
| Source table | notification_outbox | meal_request_notification_outbox |
| Fanout | আছে | নেই |
| Persistence | আছে | আছে |
| Realtime | আছে | আছে |
| Push | আছে | আছে |

Client rules:

1. General ও Meal এক list-এ দেখানো যাবে, কিন্তু source identity কখনো বাদ দেওয়া যাবে না।
2. General row-তে fanout stage থাকবে; Meal row-তে fanout stage থাকবে না।
3. Meal persistence-এর raw notification_created status Server processing হিসেবে normalize করতে পারে; rawStatus থাকলে detail-এ সেটিও দেখাতে হবে।
4. একই numeric outbox ID দুই source-এ থাকতে পারে। তাই শুধু ID দিয়ে row/detail/cache identify করা যাবে না।
5. Unique identity হবে source + sourceEventId।
6. General fan-out parent/child row ও persisted notification count-কে এক counting unit হিসেবে দেখানো যাবে না।
7. General stage retry কখনো Meal source-এ পাঠানো যাবে না এবং উল্টোটিও নয়।

### 2.4 Server status contract

Source:

- all
- general
- meal

General stages:

- fanout
- persistence
- realtime
- push

Meal stages:

- persistence
- realtime
- push

Aggregate statuses:

- processing
- pending
- partially_failed
- failed
- completed
- completed_with_delivery_issue

Stage statuses:

- pending
- processing
- completed
- failed
- skipped
- not_applicable
- unknown

Client exact API enum value ব্যবহার করবে। শুধু display label format করা যাবে; request পাঠানোর সময় value পরিবর্তন করা যাবে না। Unknown status-কে failed ধরে নেওয়া যাবে না।

### 2.5 Actual Server endpoints

Base path-এর পরে বর্তমান route list:

| Method | Endpoint | কাজ |
|---|---|---|
| GET | /overview | General + Meal global summary |
| GET | /notifications | Unified monitoring list |
| GET | /notifications/:source/:sourceEventId | Source-aware detail |
| GET | /tenants | Tenant-wise General/Meal event count |
| GET | /tenants/:tenantId | নির্দিষ্ট Tenant-এর notification list |
| GET | /members/:userId | Member notification history |
| POST | /notifications/:source/:sourceEventId/stages/:stage/retry | Single stage retry |
| POST | /retry-batch | Batch retry |

পুরোনো planning document-এ single retry-এর অন্য route example থাকলে সেটি ব্যবহার করা যাবে না। Actual route file-এ থাকা endpoint-ই final Client contract।

### 2.6 List query parameters

বর্তমান strict Zod schema অনুযায়ী:

| Query | Type |
|---|---|
| source | all / general / meal |
| tenantId | positive number |
| userId | positive number |
| notificationType | string |
| aggregateStatus | aggregate enum |
| stage | stage name |
| stageStatus | stage status enum |
| startDate | ISO datetime with timezone offset |
| endDate | ISO datetime with timezone offset |
| page | positive integer |
| limit | 1–100 |
| sortOrder | ASC / DESC |

Validation গুরুত্বপূর্ণ:

- Unknown query key reject হয়; unsupported search/q পাঠানো যাবে না।
- startDate/endDate valid datetime with timezone offset হতে হবে।
- startDate endDate-এর পরে হতে পারবে না।
- source=meal হলে stage=fanout reject হয়।
- Detail এবং retry operation-এ concrete source বাধ্যতামূলক।
- Page/limit bounded monitoring window-এর মধ্যে থাকতে হবে।

### 2.7 Overview response — Client-এ যা দেখানো যাবে

Overview response-এ আছে:

- countingUnits.sourceEvents = outbox rows
- countingUnits.persistedNotifications = distinct notificationId values
- totals.sourceEvents
- totals.persistedNotifications
- totals.stuck
- bySource.general
- bySource.meal

প্রতি source-এ বর্তমানে পাওয়া count:

- sourceEvents
- persistedNotifications
- statuses.completed
- realtime.completed / realtime.failed
- push.completed / push.failed
- stuck
- General-এর জন্য fanout.pending / fanout.failed

গুরুত্বপূর্ণ:

- Overview বর্তমানে প্রতিটি stage-এর সব status count দেয় না।
- Client list fetch করে নিজে global pending/processing/failed count বানাবে না।
- Server যেসব metric দেয় না সেগুলোর fake card বা assumed zero দেখানো যাবে না।
- Meal-এর fanout field নেই; তাকে 0 বা failed দেখানো যাবে না।

### 2.8 List এবং detail DTO

List response-এর data-এর ভিতরে:

- rows
- pagination.page
- pagination.limit
- pagination.total
- pagination.totalPages

প্রতি row-তে সাধারণত থাকে:

- source
- sourceEventId
- eventKey
- tenantId
- userId
- notificationId
- notificationType
- title
- message
- createdAt
- updatedAt
- aggregateStatus
- stages

General-specific fields: audience, parentEventId, mealSessionId।

Meal-specific fields: mealRequestId, mealSessionId, eventType।

Detail stage object-এ:

- status
- rawStatus (থাকলে)
- attempts
- lastError
- availableAt
- leaseExpiresAt
- completedAt
- stuck
- stuckReason

Detail endpoint stage অনুযায়ী retryEligibility দেয়। এর মধ্যে eligible, reason, diagnostic category, retryable, suggestedAction, requiresConfigurationChange এবং requiresDataRepair থাকতে পারে।

**Retry UI rule:** Retry button enable করার জন্য শুধু retryEligibility.eligible === true অনুসরণ করতে হবে। Client attempts, lease, lastError বা diagnostic.retryable দেখে নিজে retry eligibility calculate করবে না।

### 2.9 Single retry ও batch retry contract

**Single retry**

POST:

/notifications/:source/:sourceEventId/stages/:stage/retry

Body প্রয়োজন নেই।

Success data:

- accepted
- source
- sourceEventId
- stage
- status: pending
- attempts
- auditReference

এই action stage-কে existing worker-এর জন্য pending করে। API success মানে delivery completed নয়।

**Batch retry**

POST:

/retry-batch

Body-তে শুধু items array থাকবে। প্রতিটি item:

- source
- sourceEventId
- stage

Validation:

- minimum 1 item, maximum 20।
- duplicate source + sourceEventId + stage reject হয়।
- Meal + fanout reject হয়।
- extra request key reject হয়।
- response-এ accepted, rejected, alreadyQueued এবং item-wise result থাকে।

বর্তমান contract-এ:

- Retry body-তে reason field নেই।
- actorId বা tenantId পাঠানোর প্রয়োজন নেই।
- Full audit history ফেরত দেওয়ার আলাদা GET endpoint নেই।
- accepted response-এর auditReference বর্তমান action reference; এটিকে full audit timeline বলা যাবে না।

---

## 3. Server Contract Review — Client-এর আগে যাচাই করার বিষয়

এই বিষয়গুলো বর্তমান Server code থেকে দেখা গেছে। Client-side workaround দিয়ে ঢেকে রাখা যাবে না।

### 3.1 Filtered pagination/count caveat

বর্তমান getNotifications flow:

1. Repository source অনুযায়ী bounded candidate rows fetch করে।
2. Service aggregateStatus match করে।
3. Merge করে requested page তৈরি করে।
4. Pagination total countGeneral/countMeal source count থেকে নেয়।

বর্তমান count query-তে date/tenant/user/type filter থাকলেও aggregateStatus এবং stageStatus সব ক্ষেত্রে total count-এ reflect হয় না। Candidate fetch-ও bounded page window-এর মধ্যে সীমাবদ্ধ।

তাই aggregateStatus/stageStatus filter ব্যবহার করলে pagination.total এবং matching row count সবসময় মিলে নাও যেতে পারে; filter-এর পরে page-এ কম row আসতে পারে।

**Client instruction:**

- Phase 0-তে seeded test data দিয়ে filter + page + totalPages যাচাই করতে হবে।
- Server metadata-কে local array filter করে override করা যাবে না।
- সব record fetch করে browser-এ sort/filter করে bug ঢাকতে যাওয়া যাবে না।
- Server pagination contract ভুল প্রমাণিত হলে backend correction/confirmation ছাড়া filtered pagination complete ঘোষণা করা যাবে না।

### 3.2 Tenant summary-এর সীমা

GET /tenants বর্তমানে tenantId, general এবং meal source-event count দেয়।

এটি Tenant name, Member name বা per-tenant stage status breakdown দেয় না। তাই numeric Tenant ID এবং source event count-ই দেখাতে হবে; API না দেওয়া property invent করা যাবে না।

### 3.3 Tenant/Member details

GET /tenants/:tenantId এবং GET /members/:userId notification list response ফেরত দেয়; expanded Tenant/Member profile নয়।

প্রতিটি row-তে tenantId/userId দেখাতে হবে। API response-এ না থাকলে Tenant name, Member name বা email অনুমান করা যাবে না।

### 3.4 Retry audit history

Detail API historical AuditLog list ফেরত দেয় না। Retry response শুধু auditReference দেয়।

- Existing tenant-scoped AuditLog endpoint-কে global history API ধরে নেওয়া যাবে না।
- Client-এ audit history API invent করা যাবে না।
- Current operation-এর auditReference দেখানো যাবে।
- Full audit timeline দরকার হলে Server-এ আলাদা GET contract প্রয়োজন হবে।
- Retry reason input বর্তমান strict schema-তে নেই; body-তে reason পাঠানো যাবে না।

---

## 4. Existing Client Architecture — কী কী reuse হবে

### 4.1 Existing Client stack

- React 19 + TypeScript + Vite
- React Router 7
- TanStack Query 5
- shared Axios: client/src/shared/lib/axios.ts
- QueryClient: client/src/services/queryClient.ts
- Feature modules: client/src/modules/
- Shared UI/hooks/utils: client/src/shared/

client/AGENTS.md অনুযায়ী API → hooks → components/pages architecture, explicit types, existing shared components, TanStack Query server state এবং minimal changes অনুসরণ করতে হবে।

### 4.2 Existing Notification module আলাদা থাকবে

client/src/modules/notification/ হলো Member-এর normal notification inbox:

- NotificationBell
- NotificationItem
- NotificationPage
- Mark-as-read/delete hooks
- Unread count
- Push subscription settings
- Tenant/meal-session scoped query

এটি System Owner Outbox Monitoring নয়।

তাই existing Notification module-এর API, NotificationItem, NotificationBell, unread count, delete queue, push hooks বা page logic replace/modify করা যাবে না। Monitoring-এর জন্য আলাদা module/API/types/query keys লাগবে।

### 4.3 Existing System Monitoring navigation

বর্তমানে আছে:

- client/src/modules/system-monitoring/
- client/src/modules/system-monitoring/routes/systemMonitoring.routes.tsx
- client/src/modules/system-monitoring/pages/SystemMonitoringPage.tsx
- ROUTES.SYSTEM_MONITORING
- sidebar.config.ts-এ Monitoring item
- dashboard.routes.tsx-এ systemMonitoringRoutes registration

**Route decision:**

- Existing Monitoring sidebar item থাকবে।
- Existing System Monitoring route-এর child route হিসেবে Notification Monitoring page যোগ হবে।
- New page URL: /system-monitoring/notifications
- Parent RoleGuard এবং ROLES.SYSTEM_OWNER বজায় থাকবে।
- Root SystemMonitoringPage থেকে Notification page-এ যাওয়ার tab/link থাকবে।
- নতুন top-level sidebar item, duplicate dashboard route বা নতুন permission তৈরি করা যাবে না।
- Existing Workers/Jobs/Alerts page বা future route replace করা যাবে না।

### 4.4 Reusable UI components

| প্রয়োজন | Reuse existing |
|---|---|
| Page shell | ManagementPage |
| Table + search + pagination | DataTableSection |
| Table | Table |
| Pagination | Pagination |
| Search input | SearchInput |
| Summary | SummaryStat |
| Status | Badge, StatusIndicator |
| Timeline | Timeline / TimelineItem |
| Detail presentation | DetailRow, DetailSection |
| Retry confirmation | ConfirmModal, Modal |
| Loading | TableLoadingState, TableSkeleton, Skeleton |
| Empty | EmptyState |
| Error | ErrorState |
| Copy ID | CopyBadge |
| Date formatting | shared/utils/date.utils.ts |
| Status label | shared/utils/status.utils.ts |
| Error handling | shared/utils/getErrorMessage.ts |
| Page/filter URL state | useTableSearchParams — compatible হলে |
| Network status | useOnlineStatus |

DataTableSection-এর ভিতরের Table default rowKey হিসেবে id ব্যবহার করে। Server record-এ id নেই, আর General/Meal IDs overlap করতে পারে। তাই mapper-এ API DTO না বদলে UI-only id তৈরি করতে হবে:

**id = source + ":" + sourceEventId**

এতে Table-এর default row identity stable হবে।

### 4.5 QueryClient behavior

বর্তমান shared QueryClient-এ mutation retry default 1 এবং global success/error toast আছে।

Single/batch retry POST-এর ক্ষেত্রে hook-level retry:false ব্যবহার করতে হবে, যাতে network timeout-এ client নিজে থেকে একই operation আবার না পাঠায়। Global toast reuse করতে হবে; duplicate toast নয়।

---

## 5. Proposed Client Module Structure

নতুন feature module হবে:

    client/src/modules/notification-monitoring/
      api/
        notificationMonitoring.api.ts
      components/
        NotificationMonitoringOverview.tsx
        NotificationSourceBreakdown.tsx
        NotificationMonitoringFilters.tsx
        NotificationMonitoringTable.tsx
        NotificationMonitoringDetails.tsx
        NotificationStageCard.tsx
        NotificationStageTimeline.tsx
        NotificationRetryEligibility.tsx
        NotificationRetryConfirmModal.tsx
        NotificationBatchRetryBar.tsx
        NotificationBatchRetryResult.tsx
        TenantNotificationSummaryTable.tsx
        MemberNotificationHistory.tsx
      configs/
        notificationMonitoring.config.ts
        notificationMonitoring.messages.ts
      hooks/
        useNotificationMonitoringOverview.ts
        useNotificationMonitoringList.ts
        useNotificationMonitoringDetails.ts
        useNotificationTenantSummaries.ts
        useNotificationTenantSummary.ts
        useNotificationMemberHistory.ts
        useRetryNotificationStage.ts
        useRetryNotificationBatch.ts
      pages/
        NotificationMonitoringPage.tsx
        NotificationMonitoringTenantPage.tsx
        NotificationMonitoringMemberPage.tsx
      query/
        notificationMonitoring.querykey.ts
        notificationMonitoring.invalidation.ts
      routes/
        notificationMonitoring.routes.tsx
      types/
        notificationMonitoring.types.ts
      utils/
        notificationMonitoring.mapper.ts

সব folder/file বাধ্যতামূলক নয়। Existing module naming, page complexity এবং reusable component দেখে প্রয়োজনীয় file-ই তৈরি করতে হবে। একই responsibility-এর duplicate component তৈরি করা যাবে না।

---

## 6. API, Types এবং Query Key Design

### 6.1 API endpoint constants

client/src/shared/constants/api.ts-এ নতুন NOTIFICATION_MONITORING group যোগ করতে হবে।

Base:

/system-owner/notification-monitoring

তার মধ্যে actual Server routes অনুযায়ী:

- OVERVIEW
- NOTIFICATIONS
- NOTIFICATION(source, sourceEventId)
- TENANTS
- TENANT(tenantId)
- MEMBER(userId)
- RETRY_STAGE(source, sourceEventId, stage)
- RETRY_BATCH

Dynamic path segment encode করতে হবে। API call existing shared API instance দিয়ে হবে।

### 6.2 API service methods

notificationMonitoring.api.ts:

- getOverview(params, signal)
- getNotifications(params, signal)
- getNotification(source, sourceEventId, signal)
- getTenantSummaries(params, signal)
- getTenantSummary(tenantId, params, signal)
- getMemberHistory(userId, params, signal)
- retryStage(source, sourceEventId, stage)
- retryBatch(items)

API file-এ hook, toast, component state বা retry eligibility business logic থাকবে না।

### 6.3 TypeScript types

notificationMonitoring.types.ts-এ exact server contract অনুযায়ী types:

- NotificationMonitoringSource
- NotificationMonitoringSourceFilter
- NotificationMonitoringStage
- GeneralNotificationMonitoringStage
- MealNotificationMonitoringStage
- NotificationMonitoringAggregateStatus
- NotificationMonitoringStageStatus
- NotificationMonitoringQuery
- NotificationMonitoringStageDto
- NotificationMonitoringRetryEligibility
- NotificationMonitoringDiagnostic
- NotificationMonitoringRecord
- NotificationMonitoringOverview
- NotificationMonitoringSourceCounts
- NotificationMonitoringListResponse
- NotificationMonitoringTenantSummary
- NotificationMonitoringRetryStageResponse
- NotificationMonitoringRetryBatchResponse
- NotificationMonitoringRetryBatchItemResult

Type rules:

1. sourceEventId string থাকবে; Number conversion নয়।
2. tenantId/userId positive safe integer number।
3. Date response ISO string হিসেবে type হবে।
4. nullable fields null সহ handle করতে হবে।
5. General/Meal source-specific fields optional হবে।
6. Meal record-এ fanout stage বাধ্যতামূলক নয়।
7. Detail retryEligibility এবং list DTO আলাদা type-এ থাকবে।
8. UI-only id mapper-এ তৈরি হবে; API DTO-তে fake id যোগ করা হবে না।
9. any ব্যবহার করা যাবে না; unknown value narrow করতে হবে।

### 6.4 Deposit module-এর মতো module-local queryKey

Deposit module pattern অনুসরণ করতে হবে:

- Deposit-এর local deposit.querykey.ts আছে।
- সেটি shared/constants/queryKeys.ts-এ import হয়ে queryKeys.deposits দেয়।
- Deposit-specific invalidation আলাদা file-এ আছে।

Notification Monitoring-এও:

1. notificationMonitoring/query/notificationMonitoring.querykey.ts-এ local key factory।
2. shared/constants/queryKeys.ts-এ import।
3. Central queryKeys object-এ notificationMonitoring property।
4. notificationMonitoring/query/notificationMonitoring.invalidation.ts-এ feature-specific invalidation helper।

Key hierarchy:

- all()
- overview(params)
- notifications(params)
- notification(source, sourceEventId)
- tenants(params)
- tenant(tenantId, params)
- member(userId, params)

List key-তে সব normalized filters, page, limit, sortOrder থাকতে হবে। Detail key-তে source এবং sourceEventId দুটোই থাকতে হবে।

Existing queryKeys.notifications normal member inbox-এর জন্য থাকবে। Monitoring data সেখানে রাখা যাবে না।

---

## 7. Phase-wise Client Implementation Plan

## Phase 0 — Server Contract Freeze এবং Client Baseline

**লক্ষ্য:** Client implementation শুরুর আগে Server contract ও existing Client architecture নিশ্চিত করা।

### কাজ

1. client/AGENTS.md এবং actual Server notificationMonitoring module আবার মিলিয়ে দেখা।
2. Endpoint, HTTP method, query/body, response envelope exact verify করা।
3. General/Meal stage matrix এবং status enum map করা।
4. Single retry এবং batch retry response contract confirm করা।
5. Seed/test data দিয়ে filtered list pagination/count যাচাই করা।
6. Tenant summary শুধু tenantId/general/meal count দেয়—এটি UI scope-এ রাখা।
7. Detail response-এ retryEligibility আছে; list response-এ তা অনুমান করা যাবে না।
8. Audit history endpoint এবং retry reason body নেই—unsupported UI promise করা যাবে না।
9. Existing system-monitoring route, page, sidebar এবং RoleGuard baseline রাখা।
10. Existing notification module-এর page/hooks/types/query keys untouched রাখার boundary লিখে রাখা।
11. Shared components ও Deposit query-key pattern-এর reuse mapping তৈরি।
12. Pagination/filter mismatch থাকলে Server correction প্রয়োজন বলে note করুন; Client-side fetch-all workaround নয়।

### Acceptance

- Server contract এবং Client types-এর mapping নির্ধারিত।
- Existing Notification inbox এবং System Monitoring route অক্ষত।
- Filtered pagination issue জানা আছে।
- Duplicate API/query/UI infrastructure তৈরি হচ্ছে না।

---

## Phase 1 — Module Foundation এবং Route Integration

**লক্ষ্য:** Existing Monitoring navigation-এর ভিতরে নতুন Notification Monitoring page যোগ করা।

### কাজ

1. client/src/modules/notification-monitoring/ module তৈরি করুন।
2. প্রয়োজনীয় folders/files only তৈরি করুন।
3. NotificationMonitoringPage-এ ManagementPage reuse করুন।
4. Existing systemMonitoringRoutes-এর child route হিসেবে notifications route register করুন।
5. URL হবে /system-monitoring/notifications।
6. Parent RoleGuard-এর ROLES.SYSTEM_OWNER restriction বজায় রাখুন।
7. Existing Monitoring sidebar item ব্যবহার করুন।
8. Root SystemMonitoringPage থেকে Notification Monitoring page-এ tab/link যোগ করুন।
9. নতুন top-level sidebar item, duplicate SYSTEM_MANAGE permission বা duplicate dashboard route নয়।
10. Existing Workers/Jobs/Alerts root behavior অক্ষত রাখুন।

### Acceptance

- System Owner page খুলতে পারেন।
- Tenant Admin/Manager Forbidden behavior বজায় থাকে।
- Existing Monitoring sidebar item কাজ করে।
- Existing route/index page replace হয় না।
- Existing Notification inbox route অক্ষত থাকে।

---

## Phase 2 — API Endpoints, DTO Types এবং API Service

**লক্ষ্য:** Server contract অনুযায়ী typed API layer তৈরি করা।

### কাজ

1. API_ENDPOINTS.NOTIFICATION_MONITORING group যোগ করুন।
2. notificationMonitoring.types.ts-এ exact server response types define করুন।
3. API service methods create করুন।
4. Existing shared API instance ব্যবহার করুন।
5. GET methods-এ params এবং AbortSignal support দিন।
6. Response wrapper এবং pagination nesting ঠিক রাখুন।
7. Detail source-specific optional fields support করুন।
8. Single retry POST-এ body পাঠাবেন না।
9. Batch retry body-তে শুধু items পাঠান।
10. Actor ID, retry reason, extra key বা unsupported parameter পাঠাবেন না।
11. Dynamic path parameter encode করুন।
12. API layer-এ UI transform/eligibility logic রাখবেন না।

### Acceptance

- সব API endpoint actual route-এর সঙ্গে মেলে।
- Strict TypeScript; no any।
- sourceEventId string।
- Shared Axios/auth flow unchanged।
- Strict server validation reject করবে এমন property পাঠানো হয় না।

---

## Phase 3 — Query Keys এবং Invalidation

**লক্ষ্য:** Deposit pattern-এর মতো module-specific query cache তৈরি করা।

### কাজ

1. notificationMonitoring.querykey.ts তৈরি করুন।
2. Overview, list, detail, tenant list, tenant detail, member history আলাদা key রাখুন।
3. List key-তে সব filter/page/sort parameter রাখুন।
4. Detail key source + sourceEventId দিয়ে তৈরি করুন।
5. shared/constants/queryKeys.ts-এ notificationMonitoring import/export করুন।
6. notificationMonitoring.invalidation.ts তৈরি করুন।
7. Retry single/batch শেষে relevant query invalidate করুন।
8. Existing queryKeys.notifications এবং queryKeys.systemMonitoring-এ monitoring list data মিশিয়ে ফেলবেন না।

### Acceptance

- General/Meal same numeric ID cache collide করে না।
- Filter/page change আলাদা query cache তৈরি করে।
- Retry-এর পরে overview/list/detail/tenant/member data refresh হয়।
- Existing Deposit/Notification query behavior অক্ষত।

---

## Phase 4 — React Query Hooks, Polling এবং Mutation Handling

**লক্ষ্য:** TanStack Query দিয়ে server state এবং actions পরিচালনা করা।

### Query hooks

- useNotificationMonitoringOverview
- useNotificationMonitoringList
- useNotificationMonitoringDetails
- useNotificationTenantSummaries
- useNotificationTenantSummary
- useNotificationMemberHistory

### Mutation hooks

- useRetryNotificationStage
- useRetryNotificationBatch

### কাজ

1. Query hooks শুধু API method call করবে।
2. Query key factory ব্যবহার করবে।
3. Filter change হলে previous filter data নতুন filter হিসেবে দেখাবে না।
4. Query AbortSignal pass করবে।
5. প্রয়োজনীয় overview/detail page-এ bounded polling থাকবে।
6. refetchIntervalInBackground false।
7. Existing monitoring polling config reuse/extend করার সুযোগ আগে যাচাই করুন।
8. Duplicate setInterval/polling engine বানাবেন না।
9. Read query staleTime এবং refetch policy নির্ধারণ করুন।
10. Mutation hook-এ retry:false রাখুন; shared QueryClient mutation retry default 1।
11. Global success/error toast reuse করুন।
12. Mutation accepted হলে সংশ্লিষ্ট query invalidate/refetch করুন।
13. Mutation error হলেও stale data মুছে ফেলবেন না।

### Acceptance

- Background tab-এ polling বন্ধ।
- Network request cancel করা যায়।
- Retry POST client auto-repeat করে না।
- Mutation-এর পরে stale status থাকে না।
- Global toast duplicate হয় না।

---

## Phase 5 — Global Overview Dashboard

**লক্ষ্য:** System Owner General ও Meal pipeline health এক নজরে বুঝতে পারবেন।

### কাজ

1. Overview section তৈরি করুন।
2. totals.sourceEvents, persistedNotifications এবং stuck দেখান।
3. General ও Meal breakdown আলাদা রাখুন।
4. Realtime completed/failed এবং Push completed/failed API response অনুযায়ী দেখান।
5. Fanout metrics শুধু General section-এ দেখান।
6. Counting unit পরিষ্কার label করুন।
7. Overview card click করলে supported filter সহ list view খুলুন।
8. Server দেয় না এমন status count নিজে calculate করবেন না।
9. First load skeleton, background updating, error এবং zero state handle করুন।

### Reuse

- SummaryStat
- Badge / StatusIndicator
- ManagementPage
- Section
- Skeleton
- ErrorState

### Acceptance

- General/Meal source count আলাদা।
- Source events এবং persisted notification একই count হিসেবে দেখানো হয় না।
- Missing metrics fake zero নয়।
- Overview error retry করা যায়।

---

## Phase 6 — Notification List, Filters এবং Pagination

**লক্ষ্য:** System Owner global list থেকে event খুঁজে বের করতে পারবেন।

### কাজ

1. GET /notifications ব্যবহার করে General + Meal unified list।
2. Source filter: all/general/meal।
3. Aggregate status filter।
4. Stage এবং stageStatus filter।
5. Tenant ID filter।
6. User ID filter।
7. Notification type filter।
8. Date range filter।
9. ASC/DESC sorting।
10. Server page/limit/totalPages অনুযায়ী Pagination।
11. Filter change হলে page 1।
12. Search-param utility use করা যায় কি না যাচাই; server schema-তে search/q field নেই।
13. SearchInput ব্যবহার করলে তা notificationType filter-এর সঙ্গে map করুন; arbitrary title/message search নয়।
14. General row-তে fanout দেখান; Meal row-তে fanout নয়।
15. UI-only row ID হবে source + ":" + sourceEventId।
16. Long eventKey/ID-এর জন্য CopyBadge।
17. Filtered-empty এবং genuinely empty state আলাদা।
18. Background refetch চলাকালীন previous data রাখুন।
19. Server pagination ভুল হলে local count দিয়ে workaround নয়।

### Reuse

- DataTableSection
- Table
- Pagination
- SearchInput
- Select
- Input
- Badge
- CopyBadge
- TableLoadingState
- EmptyState
- ErrorState

### Acceptance

- Source ID collision হয় না।
- Filter query key এবং request params synchronized।
- Server metadata source of truth।
- Unsupported search key পাঠানো হয় না।
- সব filter state-এ loading/empty/error কাজ করে।

---

## Phase 7 — Notification Details এবং Stage Diagnostics

**লক্ষ্য:** কোন stage কেন fail/stuck তা বোঝা।

### কাজ

1. Source-aware detail view।
2. source + sourceEventId দিয়ে detail fetch।
3. General: fanout, persistence, realtime, push।
4. Meal: persistence, realtime, push।
5. status, attempts, availableAt, leaseExpiresAt, completedAt, stuck, stuckReason দেখান।
6. lastError sanitized message হিসেবে দেখান।
7. rawStatus থাকলে diagnostic detail-এ দেখান।
8. eventKey, notificationType, title/message, tenant/user/notification ID দেখান।
9. Meal-specific event fields এবং General-specific audience/parent fields দেখান।
10. retryEligibility-এর eligible/reason/category/suggestedAction/config/data-repair flags দেখান।
11. Null/optional field-এ N/A; fake 0 বা empty string নয়।
12. Stage timeline source-specific order মেনে render করুন।
13. Direct URL/refresh-এ detail পুনরায় fetch হবে।

### Reuse

- DetailSection / DetailRow
- Timeline / TimelineItem
- Badge
- StatusIndicator
- CopyBadge
- formatDate
- formatStatusLabel
- module-local status mapping if shared mapping is incomplete
- EmptyState / ErrorState / Skeleton

### Acceptance

- Detail source-aware।
- Meal fanout নেই।
- Client retry eligibility calculate করে না।
- Sanitized error দেখায়।
- Detail query retry করা যায়।

---

## Phase 8 — Single-stage Retry Workflow

**লক্ষ্য:** Server অনুমতি দিলে শুধু selected stage retry করা।

### কাজ

1. Detail stage retryEligibility.eligible true হলে Retry button enable।
2. eligible false হলে server reason/suggestedAction দেখান।
3. Fanout retry শুধু General-এর জন্য।
4. Existing ConfirmModal ব্যবহার করুন।
5. Confirmation text-এ source/event/stage উল্লেখ করুন।
6. Current server schema-তে reason body নেই; reason পাঠাবেন না।
7. Exact POST path call করুন; request body পাঠাবেন না।
8. Mutation pending অবস্থায় ওই stage button disable/loading।
9. accepted response হলে queued/pending label দিন; delivered/completed বলবেন না।
10. auditReference থাকলে reference হিসেবে দেখান।
11. Success-এর পরে detail/list/overview/tenant/member query invalidate করুন।
12. 409 হলে detail refetch করে নতুন eligibility দেখান।
13. 404 হলে record unavailable message দিয়ে list refetch।
14. 429 rate limit হলে স্পষ্ট message।
15. 403/401 existing auth/Forbidden flow অনুযায়ী।
16. Mutation fail হলে existing data preserve করুন।

### Acceptance

- eligible=true ছাড়া action নেই।
- Server revalidation final।
- Double click duplicate call করে না।
- Accepted মানে delivery completed নয়।
- Retry rejection-এর পরে updated detail আসে।

---

## Phase 9 — Batch Retry এবং Per-item Result

**লক্ষ্য:** সর্বোচ্চ ২০টি selected stage controlled batch-এ retry করা।

### কাজ

1. Table/detail থেকে selected stage নির্বাচন।
2. Item identity source + sourceEventId + stage।
3. Duplicate selection prevent।
4. Batch item count 1–20।
5. 20-এর বেশি হলে action disable।
6. Meal + fanout reject।
7. Confirmation modal-এ selected item count/stage list দেখান।
8. Body-তে শুধু items array পাঠান।
9. Extra key পাঠাবেন না।
10. Pending অবস্থায় batch button disable।
11. accepted/rejected/alreadyQueued counts আলাদা দেখান।
12. প্রতিটি item result source/event/stage অনুযায়ী দেখান।
13. Rejected item-এর Server reason display করুন।
14. auditReference থাকলে item-level reference দেখান।
15. Partial success-কে একক success/failure status-এ collapse করবেন না।
16. Batch শেষে grouped invalidation করুন; প্রতিটি item-এ full refetch নয়।

### Reuse

- ConfirmModal
- Checkbox/table selection pattern
- Button loading/disabled
- Badge
- Modal

### Acceptance

- Maximum 20 items।
- Duplicate item prevent।
- Partial batch result clear।
- Accepted/rejected/alreadyQueued পৃথক।
- Existing notification worker flow untouched।

---

## Phase 10 — Tenant Summary এবং Member History

**লক্ষ্য:** Tenant ও Member অনুযায়ী notification records দেখা।

### Tenant summary

GET /tenants response:

- tenantId
- general
- meal
- pagination

কাজ:

1. Tenant ID এবং General/Meal count table-এ দেখান।
2. Tenant row click করলে GET /tenants/:tenantId detail list open করুন।
3. Existing notification table/detail component reuse করুন।
4. API-তে না থাকলে Tenant name বানাবেন না।
5. Count-কে persisted notification count নয়, source-event count হিসেবে label করুন।

### Member history

GET /members/:userId response:

1. User ID দিয়ে member history load।
2. প্রতিটি row-তে tenantId দেখান; history একাধিক tenant থেকে আসতে পারে।
3. Source/status/date/stage filters reuse করুন।
4. Existing notification table/detail component reuse করুন।
5. User name/email API-তে না থাকলে ID display করুন।
6. Tenant store বা active meal-session context switch করবেন না।

### Acceptance

- Tenant summary response fields অনুযায়ী।
- Tenant detail source-aware।
- Member history tenant context দেখায়।
- Missing profile details invent করা হয় না।

---

## Phase 11 — Loading, Empty, Error, Offline ও Retry States

**লক্ষ্য:** প্রতিটি operational state handle করা।

### Loading

- Overview first load: summary skeleton।
- List first load: DataTableSection/TableLoadingState।
- Detail first load: detail skeleton।
- Background refetch: existing data রেখে updating indicator।
- Single retry: stage-level loading।
- Batch retry: batch pending state।

### Empty

আলাদা state:

- কোনো notification নেই।
- selected source-এ record নেই।
- selected tenant/member-এ record নেই।
- filter match নেই।
- stage source-এর জন্য applicable নয়।

Clear/reset filter action থাকলে existing Button/EmptyState reuse করুন।

### Error

- Overview/list/detail/tenant/member query failure।
- Detail 404।
- Retry 409/429/5xx।
- Batch validation/rate-limit error।
- Offline/network timeout।
- Permission failure।

Rules:

1. First-load error হলে ErrorState + Retry।
2. Stale data থাকলে error-এর কারণে page blank নয়।
3. Query retry = refetch; stage retry আলাদা action।
4. 409 হলে detail re-fetch।
5. 404 হলে selected detail বন্ধ করে list refresh।
6. 429 rate-limit message।
7. Raw stack/secret expose নয়।
8. getErrorMessage এবং global toast reuse।

### Offline/polling

- নতুন Socket.IO client নয়।
- Global notification monitoring-specific server socket event contract বর্তমানে নেই।
- TanStack Query polling ব্যবহার করুন।
- refetchIntervalInBackground false।
- Offline অবস্থায় repeated rapid request নয়।
- Custom setInterval/recursive timeout নয়।

### Acceptance

- Loading/empty/error/pending state সব page-এ।
- Stale data unnecessaryভাবে হারায় না।
- Query retry ও notification stage retry আলাদা।
- Offline state-এ page crash করে না।
- Duplicate polling/socket infrastructure নেই।

---

## Phase 12 — Responsive UI, Accessibility এবং Verification

### Responsive

- Desktop: overview cards, filters, table, detail panel।
- Tablet: wrapped filters এবং horizontal table scroll।
- Mobile: stacked cards, filter drawer/accordion, detail card।
- Retry confirmation/batch result mobile scrollable।
- Long IDs copyable এবং truncate।
- Status label শুধু color দিয়ে বোঝানো যাবে না।

### Accessibility

- Keyboard-accessible filter/action।
- Modal focus management।
- Loading/pending state-এ accessible busy state।
- Error এবং validation message visible।
- Meaningful table headers এবং mobile data labels।

### Tests

**API**
- Endpoint/method exact।
- Query strict schema অনুযায়ী।
- Single retry body নেই।
- Batch body শুধু items।
- AbortSignal pass।
- Error handling safe।

**Types/mapping**
- General/Meal stage আলাদা।
- Meal fanout নেই।
- Same ID source-aware।
- sourceEventId string।
- Nullable/rawStatus safe।
- UI row key composite।

**Query/cache**
- Query key-তে সব filter।
- Detail key source-aware।
- Retry-এর পরে correct invalidation।
- Background polling বন্ধ।

**Retry**
- eligible=false হলে retry disabled।
- eligible=true হলে exact stage endpoint।
- Double click prevent।
- 409/404/429 correctly handled।
- Batch 1–20।
- Duplicate batch selection নেই।
- Partial result correct।
- Mutation retry:false।

**Routing**
- SYSTEM_OWNER access।
- Non-System Owner forbidden।
- Existing Monitoring/sidebar route regression নেই।
- Existing Notification inbox regression নেই।
- Global page tenant/session selection দাবি করে না।

Client folder থেকে project scripts অনুযায়ী:

- npm run lint
- npm run build

Relevant test script থাকলে notification-monitoring API/hooks/components tests চালাতে হবে। চালানো হয়নি এমন check pass বলা যাবে না।

### Acceptance

- Lint/build/relevant tests pass।
- Desktop/mobile UI usable।
- Existing Notification inbox, push settings এবং Worker Monitoring intact।
- No duplicate Axios, QueryClient, Zustand server store, Socket.IO client বা polling engine।
- Server contract এবং retry safety বজায় আছে।

---

## 8. Reuse vs New Code — Duplicate প্রতিরোধ

| Concern | Reuse | নতুন করে তৈরি করা যাবে না |
|---|---|---|
| HTTP client | shared/lib/axios.ts-এর API | New Axios instance |
| Server state | TanStack Query/shared QueryClient | New Zustand API data store |
| Query key | Deposit-এর মতো module-local key + central export | Parallel key registry |
| API response | shared ApiResponse যেখানে shape মেলে | Existing Notification DTO replace |
| Page shell | ManagementPage | New shared page shell |
| Table | DataTableSection/Table/Pagination | New table library |
| Loading | TableLoadingState/Skeleton | Duplicate skeleton framework |
| Empty/error | EmptyState/ErrorState | Duplicate generic state component |
| Status | Badge/StatusIndicator/formatStatusLabel | Repeated inline status mapping |
| Date | date.utils.ts | New date library/helper |
| Error | getErrorMessage/global toast | Duplicate toast infrastructure |
| Confirmation | ConfirmModal/Modal/confirm store | New confirmation store |
| Auth | RoleGuard/shared Axios auth | New token/header system |
| Navigation | Existing System Monitoring route/sidebar | Second Monitoring sidebar item |
| Realtime | Existing supported infrastructure only | New Socket.IO client/invented events |
| User inbox | Existing notification module | Replace inbox logic with monitoring logic |

নতুন feature component/API/type/config কেবল Notification Monitoring-এর specific responsibilities-এর জন্য তৈরি হবে। Existing reusable component দিয়ে কাজ হলে duplicate তৈরি করা যাবে না।

---

## 9. Strict Preservation Rules

1. client/src/modules/notification/ files delete/rename/replace করা যাবে না।
2. NotificationBell, NotificationItem, unread count, delete queue এবং push settings-এর behavior বদলানো যাবে না।
3. General এবং Meal stage state machine এক করা যাবে না।
4. Existing System Monitoring route/page/sidebar permission remove করা যাবে না।
5. Existing Workers/Jobs/Alerts hooks/API/query keys remove করা যাবে না।
6. queryKeys.notifications-এ Monitoring data রাখা যাবে না।
7. নতুন local query key আলাদা namespace-এ থাকবে।
8. Shared Axios interceptor বা tenant/session store modify করা যাবে না, যদি না actual API contract থেকে বাধ্যতামূলক প্রমাণ হয়।
9. Server retry eligibility Client-এ copy করা যাবে না।
10. Client outbox data edit/delete করবে না।
11. General/Meal source ID collision prevent করতে source identity সর্বত্র রাখতে হবে।
12. Strict Zod schema-তে নেই এমন endpoint/query/body invent করা যাবে না।
13. Shared component change লাগলে backward-compatible optional prop/default behavior বজায় রাখতে হবে।
14. Unrelated module refactor বা mass formatting change নয়।
15. প্রতিটি phase-এর শেষে diff review এবং relevant tests চালাতে হবে।

---

## 10. Final Definition of Done

- [ ] System Owner-only Notification Monitoring page আছে।
- [ ] Existing Monitoring navigation থেকে page open হয়।
- [ ] General এবং Meal source আলাদা ও combined list-এ দেখা যায়।
- [ ] Overview শুধু Server-provided metric দেখায়; count unit স্পষ্ট।
- [ ] Notification list-এ source/tenant/user/type/status/stage/date filters আছে।
- [ ] Server pagination অনুসরণ করা হয়।
- [ ] General/Meal numeric ID collision নেই।
- [ ] Detail view-এ source-specific stages, attempts, lease, error ও diagnostics আছে।
- [ ] Retry action শুধু Server eligible=true হলে available।
- [ ] Single retry exact route ব্যবহার করে।
- [ ] Batch retry সর্বোচ্চ ২০টি item।
- [ ] Batch accepted/rejected/alreadyQueued per-item result দেখা যায়।
- [ ] Retry accepted-কে delivery completed বলা হয় না।
- [ ] Tenant summary এবং Member history actual response অনুযায়ী।
- [ ] Loading, empty, filtered-empty, error, offline এবং pending state handle হয়।
- [ ] Module-local query key Deposit pattern অনুযায়ী central queryKeys-এ expose করা হয়েছে।
- [ ] Retry mutation retry:false এবং correct cache invalidation আছে।
- [ ] Existing reusable UI/components/utils reuse হয়েছে।
- [ ] Existing Notification inbox, push logic এবং System Monitoring route অক্ষত।
- [ ] Duplicate Axios, QueryClient, Zustand server store, Socket.IO client বা polling engine নেই।
- [ ] Lint, build এবং relevant tests verified।

**Final success criterion:** System Owner Existing Monitoring navigation থেকেই General এবং Meal Notification-এর delivery health বুঝতে পারবেন, নির্দিষ্ট stage-এর failure diagnose করতে পারবেন এবং Server যে stage retry করার অনুমতি দিয়েছে শুধু সেটিই safe single/batch action দিয়ে retry করতে পারবেন—কোনো existing notification creation/delivery logic বা Client module নষ্ট না করে।
