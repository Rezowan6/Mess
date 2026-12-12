# Payment & Subscription Monitoring — Client Implementation Phase Plan (বাংলা)

> **Project:** Smart Mess Management System — Multi-Tenant SaaS  
> **Branch:** module/monthly-settlement-payments  
> **Priority:** 1 — Payment & Subscription Monitoring  
> **Scope:** System Owner Billing Control Center — bKash Payment, Subscription, Module Access, Reconciliation ও Recovery UI  
> **Document type:** বর্তমান Client + Server architecture বিশ্লেষণভিত্তিক implementation plan। এই commit-এ application source code পরিবর্তন করা হচ্ছে না।  
> **Server contract:** server/docs/PAYMENT_SUBSCRIPTION_MONITORING_IMPLEMENTATION_PHASE_PLAN_BN.md  
> **Existing monitoring plan:** client/doc/SYSTEM-MONITORING-CLIENT-IMPLEMENTATION-PHASE-PLAN-BN.md

---

## 1. এই Client Monitoring System-এর লক্ষ্য

System Owner যেন Monitoring page থেকেই সব Tenant-এর Payment ও Subscription সমস্যার পূর্ণ operational view পান এবং backend-এর নিরাপদ action ব্যবহার করে সমস্যার সমাধান করতে পারেন।

এই UI শুধু read-only dashboard হবে না।

System Owner পারবেন:

- কোন Tenant-এর payment PENDING/PROCESSING-এ আটকে আছে তা খুঁজে বের করতে।
- Payment gateway হিসেবে bKash এবং transaction/payment ID দিয়ে search করতে।
- Payment details, gateway event, verification history ও reconciliation history দেখতে।
- bKash gateway-তে আবার status query/verification চালাতে।
- Failed callback processing বা eligible reconciliation job retry করতে।
- Payment SUCCESS কিন্তু Subscription PENDING হলে verified evidence থাকলে subscription activation retry করতে।
- Subscription diagnostics-এ renewal/upgrade/downgrade relation দেখতে।
- Tenant-এর effective Module Access, missing Plan Feature এবং access denial reason জানতে।
- Source configuration/plan feature issue থাকলে existing Plan Feature বা Module Access screen-এ গিয়ে সংশোধন করতে।
- Recheck Module Access চালিয়ে নতুন effective access snapshot দেখতে।
- প্রতিটি manual action-এর কারণ দিতে, status refresh করতে, এবং কে কখন কী করেছে তার history দেখতে।
- Automated recovery ব্যর্থ হলে incident acknowledge করে manual review workflow-এ রাখতে।

Tenant-এর Admin/Manager নিজের Tenant-এর existing Subscription/Payment page থেকেই নিজের payment verification ও subscription status দেখতে পারবেন। Global System Owner recovery UI শুধুমাত্র System Owner-এর জন্য।

---

## 2. Existing Client architecture analysis

### 2.1 Application stack ও convention

Client application:

- Vite + React 19 + TypeScript।
- React Router 7।
- TanStack Query 5।
- Shared Axios instance: client/src/shared/lib/axios।
- QueryClient: client/src/services/queryClient.ts।
- Shared route constants: client/src/shared/constants/routes.ts।
- API endpoint registry: client/src/shared/constants/api.ts।
- Central query key registry: client/src/shared/constants/queryKeys.ts।
- RBAC: useRBAC, RoleGuard, PermissionGuard।
- Shared UI components: ManagementPage, DataTableSection, Table, Pagination, SearchInput, Badge, StatusIndicator, SummaryStat, Timeline, Modal, ConfirmModal, ErrorState, EmptyState, Skeleton ইত্যাদি।

নতুন Axios instance, নতুন QueryClient, parallel polling library, নতুন Socket.IO connection বা আলাদা client-side global store তৈরি করা যাবে না।

### 2.2 Existing System Monitoring module

এই branch-এ monitoring feature আগেই তৈরি হয়েছে:

client/src/modules/system-monitoring/

বর্তমান structure:

- api/systemMonitoring.api.ts
- configs/monitoringQuery.config.ts
- hooks/useMonitoringAlerts.ts
- hooks/useMonitoringJobDetails.ts
- hooks/useMonitoringJobs.ts
- hooks/useMonitoringOverview.ts
- hooks/useMonitoringWorkers.ts
- pages/SystemMonitoringPage.tsx
- query/systemMonitoring.querykey.ts
- routes/systemMonitoring.routes.tsx
- types/systemMonitoring.types.ts

**Decision:** Payment & Subscription Monitoring এই existing module-এর sub-domain হিসেবে যুক্ত হবে। আলাদা payment-monitoring বা subscription-monitoring top-level module তৈরি করা হবে না।

### 2.3 Existing route ও System Owner access

বর্তমানে:

- client/src/modules/system-monitoring/routes/systemMonitoring.routes.tsx-এ RoleGuard দিয়ে ROLES.SYSTEM_OWNER check করা হয়।
- client/src/app/router/dashboard.routes.tsx-এ monitoring route register করা আছে।
- client/src/shared/constants/routes.ts-এ ROUTES.SYSTEM_MONITORING আছে।
- client/src/shared/components/layout/sidebar/sidebar.config.ts-এ Monitoring navigation এবং PERMISSIONS.SYSTEM_MANAGE আছে।
- client/src/shared/constants/rolePermissions.ts-এ SYSTEM_OWNER role-এর জন্য SYSTEM_MANAGE permission আছে।

**Decision:** একই Monitoring sidebar item ও top-level route ব্যবহার হবে। Billing-এর জন্য দ্বিতীয় sidebar item বা duplicate permission বানানো হবে না। Billing sub-route/section existing Monitoring route-এর ভিতরে থাকবে।

### 2.4 Existing shared API, query এবং monitoring polling

- API call existing API instance দিয়ে করতে হবে।
- Endpoint API_ENDPOINTS.SYSTEM_MONITORING group-এ extend হবে।
- Query key queryKeys.systemMonitoring এবং modules/system-monitoring/query/systemMonitoring.querykey.ts-এ extend হবে।
- Existing MONITORING_POLL_MS এবং monitoringRefetchInterval() reuse হবে।
- Polling background tab-এ বন্ধ থাকবে; user page থেকে বের হলে inactive queries স্বাভাবিকভাবে stale হবে।
- refetchIntervalInBackground: false, abort signal এবং bounded retry policy বজায় রাখতে হবে।

**Important:** System Owner global API; এখানে Tenant selector/filter path/query parameter-এর অংশ হতে পারে, কিন্তু Axios-এর current tenant header-এর ওপর server authorization নির্ভর করতে পারবে না।

### 2.5 Existing Billing feature modules — duplicate UI নয়

| Existing module | Existing files/components | নতুন Monitoring UI-তে reuse |
|---|---|---|
| Payment | modules/payment/api/payment.api.ts, PaymentStatusBadge.tsx, payment types, PaymentDetailsPage.tsx, PaymentHistoryTable.tsx | Status vocabulary, currency/ID formatting এবং relevant visual pattern; Global Owner API আলাদা monitoring API-তে থাকবে। |
| Subscription | modules/subscription/api/subscription.api.ts, SubscriptionStatusBadge.tsx, SubscriptionTimeline.tsx, SubscriptionDetailsPage.tsx, SubscriptionSummaryCards.tsx | Subscription status ও lifecycle presentation, timeline pattern। |
| Module Access | modules/module-access/api/moduleAccess.api.ts, ModuleAccessModeBadge.tsx, ModuleAccessDetailsModal.tsx | Config display, access mode vocabulary এবং existing route navigation। |
| Plan Feature | modules/plan-feature/ | Plan entitlement source ঠিক করার জন্য existing screen-এ navigation। |
| Audit Log | modules/audit-log/ | Existing audit records দেখার/নেভিগেট করার pattern; billing history endpoint আলাদা হলে সেটি source of truth। |
| System Monitoring | modules/system-monitoring/api, hooks, query, types | Overview, polling, alert list, shared monitoring layout ও existing job monitoring-এর সঙ্গে integration। |

Cross-module component import করার আগে public export/available structure যাচাই করতে হবে। কোনো existing component private/internal হলে প্রয়োজনীয় ছোট presentation component Monitoring module-এ তৈরি করা যায়; business logic copy করা যাবে না।

---

## 3. Client-এ কী কী screen/section থাকবে

Existing SystemMonitoringPage-এর ভিতরে Billing section যোগ হবে। Page যেন বড় এক ফাইলে সব table, modal ও hook না রাখে।

### 3.1 Billing Overview

Global summary cards:

- Total Tenants with billing records।
- PENDING payments।
- PROCESSING payments।
- SUCCESS payments।
- FAILED/CANCELLED payments।
- Gateway verification failures।
- Failed webhook events।
- Payment–Subscription mismatches।
- Activation pending/failed।
- Expired subscriptions।
- Module entitlement mismatches।
- Reconciliation jobs pending/failed।

Summary count server থেকে আসবে। Client local list count করে global number বানাবে না।

### 3.2 Payment Operations

Payment list/filter:

- Tenant ID / Tenant name।
- Payment ID।
- Gateway: BKASH এবং server-supported gateways।
- Status।
- Amount (BDT)।
- Gateway Payment ID।
- Transaction ID।
- Created/Paid timestamp।
- Stale/Needs Attention indicator (server-provided derived monitoring state)।

Filters:

- Tenant search।
- Payment status।
- Gateway।
- Date range।
- Needs attention।
- Pagination।

Payment Details drawer/page:

1. Internal payment summary।
2. Subscription reference।
3. Gateway safe verification summary।
4. Callback event history।
5. Reconciliation attempts।
6. Status transition chronology।
7. Current incident/alert।
8. Available safe actions।

### 3.3 Subscription Operations

Subscription list:

- Tenant।
- Subscription ID।
- Plan।
- Amount।
- Status।
- Start/end date।
- Change type: INITIAL/RENEWAL/UPGRADE/DOWNGRADE।
- Replaces subscription relation।
- Linked payment status।
- Access health / Needs attention।

Subscription Diagnostics:

- Tenant ও subscription summary।
- Linked payment(s)।
- Payment SUCCESS evidence verified কি না।
- Subscription lifecycle status।
- Previous/replacement subscription chain।
- Plan active কি না।
- Required Plan Features।
- Module access snapshot।
- Exact denial/mismatch reason।
- Recovery actions server থেকে অনুমোদিত কি না।

### 3.4 Module Access Health

Tenant module-access diagnostic table:

| Module | Config mode | Entitlement | Subscription | Effective access | Reason |
|---|---|---|---|---|---|
| currentBill | PAID/FREE | currentBill | ACTIVE/none | Allowed/Blocked | Server reason |
| expenses | PAID/FREE | expenses | ACTIVE/none | Allowed/Blocked | Server reason |

এটি শুধু example structure। বাস্তব module key ও access data server response থেকেই আসবে।

Actions:

- Recheck effective access।
- Module Access configuration screen-এ যাও।
- Plan Feature screen-এ যাও।
- Subscription details-এ যাও।

Client সরাসরি access status edit করবে না। Configuration change existing Module Access/Plan Feature workflows দিয়েই হবে।

### 3.5 Reconciliation Jobs & Gateway Events

Job list:

- Operation type।
- Payment/Subscription/Tenant reference।
- Status।
- Attempts / max attempts।
- Next retry time।
- Lease/processing indicator।
- Last safe error।
- Requested by (System Owner / Automated)।
- Request reason।
- Started/completed timestamps।

Job details:

- Processing history।
- Gateway evidence summary।
- Retry attempts।
- Latest result।
- Retry eligibility।
- Manual review requirement।
- Related incident।
- Retry action (server বলে eligible হলে)।

### 3.6 Billing Alerts / Incidents

নতুন billing alert-গুলো existing MonitoringAlert UI-এর alert presentation pattern-এর সঙ্গে থাকবে।

প্রস্তাবিত alert type:

- payment_pending_stuck
- payment_processing_stuck
- gateway_verification_failed
- gateway_callback_processing_failed
- payment_subscription_mismatch
- subscription_activation_failed
- subscription_expiry_not_processed
- module_entitlement_mismatch
- payment_transaction_mismatch

Incident information:

- Severity।
- Tenant।
- Related entity।
- Opened / last seen।
- Alert state।
- Safe message।
- Acknowledge action।
- Resolve state শুধু server-এর reconciliation/condition cleared result অনুযায়ী।

**Acknowledge ≠ Resolve.** Acknowledge করলে সমস্যাটি সমাধান হয়েছে এমন success badge দেখানো যাবে না।

---

## 4. Proposed Client folder/file structure

নিচের structure existing system-monitoring module-এ extend হবে। আগে থাকা file পুনরায় তৈরি করা যাবে না।

client/src/modules/system-monitoring/

    api/
      systemMonitoring.api.ts
    configs/
      monitoringQuery.config.ts
      billingMonitoring.config.ts
    components/
      billing/
        BillingOverviewCards.tsx
        BillingHealthBreakdown.tsx
        PaymentOperationsTable.tsx
        PaymentDetailsPanel.tsx
        PaymentGatewayEventTimeline.tsx
        SubscriptionOperationsTable.tsx
        SubscriptionDiagnosticsPanel.tsx
        ModuleAccessHealthTable.tsx
        ReconciliationJobsTable.tsx
        ReconciliationJobDetailsPanel.tsx
        BillingIncidentList.tsx
        BillingActionBar.tsx
        BillingActionConfirmModal.tsx
        BillingReasonForm.tsx
      shared/
        BillingEntityLink.tsx
        BillingStatusBadge.tsx
        BillingAmount.tsx
        BillingDetailRow.tsx
    hooks/
      useBillingOverview.ts
      useBillingPayments.ts
      useBillingPaymentDetails.ts
      useBillingSubscriptions.ts
      useBillingSubscriptionDiagnostics.ts
      useTenantModuleAccessHealth.ts
      useBillingReconciliationJobs.ts
      useBillingReconciliationJobDetails.ts
      useBillingIncidents.ts
      useReconcilePayment.ts
      useRetrySubscriptionActivation.ts
      useRecheckModuleAccess.ts
      useRetryBillingJob.ts
      useReprocessGatewayEvent.ts
    pages/
      SystemMonitoringPage.tsx
      billing/
        BillingMonitoringPage.tsx
        BillingPaymentDetailsPage.tsx
        BillingSubscriptionDetailsPage.tsx
    query/
      systemMonitoring.querykey.ts
    routes/
      systemMonitoring.routes.tsx
    types/
      systemMonitoring.types.ts
      billingMonitoring.types.ts

সব folder/file আবশ্যক নয়। Existing component composition, modal pattern এবং current page size দেখে প্রয়োজনীয় ফাইলই তৈরি করতে হবে। একই কাজের hook বা component অন্য module-এ থাকলে reuse করতে হবে।

---

## 5. Server API contract — Client implementation dependency

Client-এ endpoint invent করা যাবে না। Server plan-এ অনুমোদিত final contract-এর সঙ্গে endpoint, payload, response type মিলিয়ে নিতে হবে।

Proposed global endpoints:

| Method | Endpoint | Client API method |
|---|---|---|
| GET | /system-monitoring/billing/overview | getBillingOverview |
| GET | /system-monitoring/billing/payments | getBillingPayments |
| GET | /system-monitoring/billing/payments/:paymentId | getBillingPaymentDetails |
| POST | /system-monitoring/billing/payments/:paymentId/reconcile | reconcilePayment |
| GET | /system-monitoring/billing/subscriptions | getBillingSubscriptions |
| GET | /system-monitoring/billing/subscriptions/:subscriptionId/diagnostics | getSubscriptionDiagnostics |
| POST | /system-monitoring/billing/subscriptions/:subscriptionId/retry-activation | retrySubscriptionActivation |
| GET | /system-monitoring/billing/tenants/:tenantId/module-access | getTenantModuleAccess |
| POST | /system-monitoring/billing/tenants/:tenantId/module-access/recheck | recheckTenantModuleAccess |
| GET | /system-monitoring/billing/reconciliation-jobs | getReconciliationJobs |
| GET | /system-monitoring/billing/reconciliation-jobs/:jobId | getReconciliationJobDetails |
| POST | /system-monitoring/billing/reconciliation-jobs/:jobId/retry | retryReconciliationJob |

Gateway Event reprocess আলাদা API হবে কি না Server final design-এ ঠিক হবে। যদি retry job endpoint-ই event process করে, duplicate endpoint তৈরি করা যাবে না।

### 5.1 Action payload-এর ন্যূনতম contract

যে action-এ operator intervention লাগে সেখানে server validation অনুযায়ী:

- reason: required, user-readable, bounded length।
- idempotencyKey: unique per operation।
- confirmation: high-impact operation হলে explicit confirmation।
- tenant/payment/subscription/job ID: route params থেকে; body-তে duplicate identity পাঠানো নয়।
- Client কখনো gateway SUCCESS status, amount, transactionID বা subscription ACTIVE নিজে লিখে পাঠাবে না।

### 5.2 Long-running operation handling

Reconcile/activation/retry endpoint asynchronous হলে server থেকে 202 এবং reconciliationJobId ফেরত আসবে।

Client flow:

1. User action button চাপবে।
2. Reason/confirmation validate হবে।
3. Mutation call হবে।
4. Server accepted job ID ফেরত দিলে mutation successful হবে।
5. ঐ job details query observe/poll হবে।
6. Job COMPLETED/FAILED হলে payment/subscription/overview/alerts queries invalidate/refetch হবে।
7. Server completed result না দেওয়া পর্যন্ত UI নিজে থেকে SUCCESS দেখাবে না।

---

## 6. TypeScript types ও normalization rules

নতুন billingMonitoring.types.ts-এ server response অনুযায়ী explicit types define করতে হবে।

প্রয়োজনীয় group:

- BillingOverview
- BillingPayment
- BillingPaymentDetails
- GatewayEventSummary
- GatewayVerificationSummary
- BillingSubscription
- SubscriptionDiagnostics
- TenantModuleAccessHealth
- ModuleEntitlementDiagnostic
- BillingReconciliationJob
- BillingIncident
- BillingActionRequest
- BillingActionAccepted
- BillingActionResult
- BillingListParams
- BillingPaginationMeta

### গুরুত্বপূর্ণ typing rule

1. Payment status: server-এর exact uppercase enum; display helper lowercase/label করতে পারে, কিন্তু unknown status-কে forced cast দিয়ে চুপচাপ normalize করা যাবে না।
2. Subscription status: FREE, ACTIVE, PENDING, EXPIRED, CANCELLED server enum-এর সঙ্গে মিলবে।
3. Gateway: BKASH, NAGAD, ROCKET, STRIPE, FAKE শুধু server-supported enum; availability/capability আলাদা field।
4. Amount decimal string হিসেবে preserve করতে হবে। Floating-point দিয়ে authoritative arithmetic নয়।
5. BIGINT/string ID থাকলে string হিসেবেই রাখতে হবে; Number() দিয়ে precision loss নয়।
6. Optional/nullable gatewayPaymentId, transactionId, paidAt, retryAt, leaseExpiresAt এবং error fields safe ভাবে handle করতে হবে।
7. Raw gatewayResponse type/API response-এ নেওয়া যাবে না; শুধু sanitized gatewayEvidence summary।
8. Server থেকে allowedActions, retryable, requiresManualReview, canRetryAt এলে সেটাই UI-এর action visibility/disabled state-এর source।
9. UI নিজে payment status থেকে retry eligibility অনুমান করবে না।
10. Unknown enum/status এ generic fallback label দেখাবে; app crash বা unsafe action নয়।

---

## 7. Phase-wise Client Implementation Plan

## Phase 0 — Server Contract Freeze ও Existing UI Reuse Review

**লক্ষ্য:** Client implementation-এর আগে server API contract, authorization, existing billing UI ও shared component reuse নিশ্চিত করা।

### কাজ

1. Server-এর Payment & Subscription Monitoring plan এবং final routes/payload/response পড়ে নিন।
2. Existing system-monitoring module-এর API, hooks, types, routes, query key ও page composition পর্যালোচনা।
3. Existing payment/subscription pages-এর status label, timeline, amount display ও IDs formatting reuse plan করুন।
4. Existing Module Access এবং Plan Feature routes/path constants চিহ্নিত করুন।
5. SYSTEM_OWNER RoleGuard এবং SYSTEM_MANAGE visibility ঠিক আছে কি না যাচাই করুন।
6. Sidebar-এ Monitoring item আগে থেকেই আছে; নতুন Billing sidebar item যোগ করবেন না।
7. Existing selected tenant context billing monitoring endpoint-এর requirement নয়—এটি verify করুন।
8. Server response shape finalize না হওয়া পর্যন্ত mock property/endpoint বানাবেন না।
9. Shared UI components এবং existing ConfirmModal/Form controls-এর reuse mapping লিখুন।

### সংশ্লিষ্ট ফাইল

- client/src/modules/system-monitoring/
- client/src/modules/payment/
- client/src/modules/subscription/
- client/src/modules/module-access/
- client/src/modules/plan-feature/
- client/src/shared/constants/api.ts
- client/src/shared/constants/queryKeys.ts
- client/src/shared/constants/routes.ts
- client/src/shared/constants/permissions.ts
- client/src/shared/constants/rolePermissions.ts
- client/src/app/router/dashboard.routes.tsx

### Acceptance

- Server contract ও client type mapping নির্ধারিত।
- Monitoring-এর existing route/side navigation পুনর্ব্যবহারের সিদ্ধান্ত।
- Duplicate Axios/query/store/role permission তৈরি হবে না।
- Tenant header ছাড়া global endpoint server গ্রহণ করবে—যাচাই করা।
- Existing tenant checkout/payment flow অক্ষত থাকবে।

---

## Phase 1 — Billing Types, API Endpoints ও Query Keys

**লক্ষ্য:** Type-safe billing monitoring API layer তৈরি করা।

### কাজ

1. billingMonitoring.types.ts তৈরি করুন।
2. API_ENDPOINTS.SYSTEM_MONITORING.BILLING namespace যোগ করুন।
3. Existing systemMonitoring.api.ts-এ billing read/action methods যোগ করুন অথবা domain-specific API helper একই existing API module boundary-তে রাখুন।
4. API call existing shared API instance ব্যবহার করবে।
5. List API-তে typed filters, pagination, AbortSignal support।
6. Action API-তে reason + idempotency key typed payload।
7. Server response wrapper ApiResponse<T> ও existing pagination metadata-এর সঙ্গে align করুন।
8. systemMonitoring.querykey.ts-এ billing overview, payments, payment detail, subscriptions, diagnostics, module access, jobs এবং incidents keys যোগ করুন।
9. Central queryKeys.systemMonitoring-এ billing keys expose করুন; nested key pattern বজায় রাখুন।
10. API endpoint-এ manual tenant/session header inject করবেন না; global scope contract অনুসরণ করুন।
11. gatewayResponse বা secret response type define করবেন না।

### সম্ভাব্য সংশ্লিষ্ট ফাইল

- client/src/modules/system-monitoring/types/billingMonitoring.types.ts
- client/src/modules/system-monitoring/api/systemMonitoring.api.ts
- client/src/modules/system-monitoring/query/systemMonitoring.querykey.ts
- client/src/shared/constants/api.ts
- client/src/shared/constants/queryKeys.ts
- client/src/shared/types/api.types.ts (শুধু contract প্রয়োজন হলে)

### Acceptance

- সব endpoint exact Server route-এর সঙ্গে মেলে।
- TypeScript-এ any ব্যবহার নেই।
- Amount ও string IDs preserve হয়।
- Query key-এর মধ্যে filters/tenant/entity ID আছে যেখানে দরকার।
- API module-এর বাইরে raw axios call নেই।

---

## Phase 2 — Billing Hooks, Polling ও Cache Invalidation

**লক্ষ্য:** Read ও mutation state TanStack Query-এর মাধ্যমে পরিচালনা করা।

### Query hooks

- useBillingOverview
- useBillingPayments
- useBillingPaymentDetails
- useBillingSubscriptions
- useBillingSubscriptionDiagnostics
- useTenantModuleAccessHealth
- useBillingReconciliationJobs
- useBillingReconciliationJobDetails
- useBillingIncidents

### Mutation hooks

- useReconcilePayment
- useRetrySubscriptionActivation
- useRecheckModuleAccess
- useRetryBillingJob
- useReprocessGatewayEvent — শুধু server আলাদা action দিলে।

### কাজ

1. Existing useMonitoringOverview, useMonitoringJobs, useMonitoringAlerts pattern reuse।
2. Existing monitoringRefetchInterval() reuse করে visible page-এ bounded polling চালান।
3. Overview/payment details/job details-এর polling rate আলাদা রাখা যায়; অপ্রয়োজনীয় ঘন polling নয়।
4. Filter অনুযায়ী placeholderData ব্যবহার; filter বদলালে ভুল Tenant/payment details আগের data হিসেবে দেখাবেন না।
5. Query function-এ TanStack Query-এর signal API-তে pass করুন।
6. Mutation success-এ শুধু related billing keys invalidate করুন।
7. Payment reconcile-এর পরে payment detail/list, linked subscription diagnostics, billing overview, jobs ও alerts invalidate করুন।
8. Activation retry-এর পরে linked subscription/payment/tenant module access/overview/jobs/alerts invalidate করুন।
9. Module access recheck-এর পরে tenant module-access diagnostics এবং related subscription diagnostics invalidate করুন।
10. Job retry-এর পরে job details/list/overview/alerts invalidate করুন।
11. Shared mutation cache toast ব্যবস্থাই ব্যবহার করুন; একই success/error-এ duplicate toast নয়।
12. Mutation hook-এ API success return হওয়া মানে job complete নয়—accepted job ID আর final job status আলাদা রাখুন।

### Acceptance

- Background tab-এ polling বন্ধ।
- Request cancellation কাজ করে।
- Mutation-এর পরে stale data দেখা যায় না।
- Tenant/filter/entity পরিবর্তন হলে cache contamination হয় না।
- Duplicate invalidate বা global refetch spam হয় না।

---

## Phase 3 — System Monitoring Page-এ Billing Navigation ও Overview

**লক্ষ্য:** Existing System Monitoring page-এর মধ্যে billing dashboard যোগ করা।

### কাজ

1. Existing SystemMonitoringPage-কে orchestration/layout component হিসেবে রাখুন।
2. Billing Monitoring page/component আলাদা করে compose করুন।
3. Existing Workers/Jobs/Alerts section যেন অক্ষত থাকে।
4. একই Monitoring route-এর মধ্যে tab/section/nested route pattern বেছে নিন—project-এর existing navigation style অনুযায়ী।
5. Overview cards server-এর BillingOverview response থেকে তৈরি করুন।
6. Open critical incidents এবং top mismatch/stuck items সংক্ষেপে দেখান।
7. Summary stat click করলে সংশ্লিষ্ট payment/subscription filtered table view খুলবে।
8. Loading/error/empty states shared component দিয়ে দেখান।
9. Existing monitoring overview polling/config reuse করুন।
10. Page refresh বা deep link করলে route state ও filters restore করা যায় কি না যাচাই করুন।

### Reuse

- ManagementPage
- SummaryStat
- Badge / StatusIndicator
- Timeline
- EmptyState
- ErrorState
- Existing skeleton components
- Existing monitoring polling config

### Acceptance

- System Owner Monitoring page-এ Workers/Jobs/Alerts এবং Billing section দুটোই দেখা যায়।
- Tenant Admin/Manager route access পায় না।
- Dashboard cards server summary-এর exact value দেখায়।
- Summary click relevant filter apply করে।

---

## Phase 4 — Payment Operations List ও Payment Details

**লক্ষ্য:** Tenant-ভিত্তিক Payment সমস্যা খুঁজে বের করা এবং Gateway/Callback/Reconciliation evidence দেখা।

### কাজ

1. Paginated Payment Operations table।
2. Tenant search/filter।
3. Payment status, gateway, date range ও needs-attention filters।
4. Amount, Payment ID, gatewayPaymentId, transactionId ও timestamps দেখানো।
5. PENDING/PROCESSING duration বা stale status server থেকে এলে display করুন।
6. Payment detail drawer/page-এ linked Subscription দেখান।
7. Gateway verification summary এবং safe response fields দেখান।
8. Webhook/callback event timeline দেখান।
9. Previous reconciliation job/actions list দেখান।
10. Failure reason/diagnostics short safe summary হিসেবে দেখান।
11. Raw JSON, credentials, gateway token বা internal stack UI-তে render নয়।
12. Payment ও Subscription detail navigation internal Monitoring sub-route/entity context-এ হবে।

### Action visibility

- Recheck Gateway: server allowedActions/retryable true বললে।
- Reconcile Payment: server action allow করলে।
- Reprocess Callback: server explicitly eligible operation দিলে।
- সব action-এ reason modal এবং pending/loading/success/error state।

### Acceptance

- 500+ Tenant/Payment records pagination ও server filter-এ কাজ করে।
- Search/filter-এর পর ভুল data flash হয় না।
- Payment history ও gateway events chronological।
- Unsafe action UI-তে প্রদর্শিত হয় না।
- Successful action-এর পর updated payment state refetch হয়।

---

## Phase 5 — Subscription Operations ও Diagnostics

**লক্ষ্য:** Subscription activation, lifecycle এবং payment linkage mismatch খুঁজে বের করা।

### কাজ

1. Tenant/plan/status/changeType/date filter সহ subscription table।
2. Payment status/health এবং access health relation দেখান।
3. Subscription details-এ timeline, start/end date, amount, plan ও renewal relation।
4. Diagnostics panel-এ linked payments ও তাদের gateway verification status দেখান।
5. ACTIVE/PENDING/EXPIRED/CANCELLED status server status-এর সঙ্গে match করুন।
6. Payment SUCCESS + Subscription PENDING mismatch আলাদা warning হিসেবে দেখান।
7. Subscription activation failed reason এবং related reconciliation job দেখান।
8. replacesSubscriptionId relation থাকলে old/new subscription chain দেখান।
9. Server allowedActions true হলে Retry Subscription Activation button দেখান।
10. Invalid state/incomplete evidence হলে action-এর বদলে Manual Review message দেখান।
11. Subscription retry modal-এ reason, operation summary ও confirmation দেখান।
12. Completed হওয়ার আগে client Subscription ACTIVE ধরে নেবে না।

### Acceptance

- Payment এবং Subscription state এক screen-এ compare করা যায়।
- Renewal/Upgrade/Downgrade chain বুঝতে সমস্যা হয় না।
- Activation retry শুধু valid state-এ দেখায়।
- Server conflict/409 response user-readable explanation দেয়।
- Retry-এর পর subscription এবং module access data refresh হয়।

---

## Phase 6 — Tenant Module Access Health ও Repair Navigation

**লক্ষ্য:** Tenant payment/subscription ঠিক থাকা সত্ত্বেও paid module access না পেলে কারণ শনাক্ত করতে সাহায্য করা।

### কাজ

1. Tenant ID দিয়ে Module Access diagnostics search/open।
2. Server response-এর প্রতিটি module row দেখান:
   - moduleKey/displayName
   - accessMode
   - entitlementKey
   - alwaysFree/isActive
   - current subscription status
   - plan feature matched?
   - hasAccess
   - denialReason/diagnostic code
3. Effective access এবং global config আলাদা করে দেখান।
4. Recheck button existing Module Access evaluator call করবে।
5. Recheck response আসার পর snapshot/diagnostics refetch করুন।
6. Config issue হলে existing Module Access page-এ relevant module detail route link।
7. Missing Plan Feature হলে existing Plan Feature screen-এ plan context নিয়ে navigation।
8. Subscription status issue হলে Subscription detail diagnostics link।
9. FREE access denied হলে critical incident presentation।
10. Client local state-এ tenant module grant/deny override তৈরি করবে না।
11. Existing moduleAccessApi / useUpdateModuleAccessMode duplicate করা যাবে না।
12. Configuration edit workflow existing Module Access/Plan Feature modules-এ থাকবে; Billing Monitoring page diagnostic + safe recheck + navigation hub হবে।

### Acceptance

- System Owner denial reason বুঝতে পারেন।
- Correct source screen-এ যেতে পারেন।
- Recheck পরে effective snapshot update হয়।
- Client কোনো access entitlement নিজে grant করে না।
- Same Tenant-এর এক module data অন্য Tenant-এর cache-এ দেখা যায় না।

---

## Phase 7 — Reconciliation Job Operations, Callback Timeline ও Retry UI

**লক্ষ্য:** Gateway callback এবং billing recovery কাজের progress monitor ও eligible retry করতে দেওয়া।

### কাজ

1. Reconciliation job table।
2. Operation type, job status, tenant, payment/subscription ID ও request source filters।
3. Attempts/maxAttempts, nextRetryAt, leaseExpiresAt, lastError, start/completion date।
4. Job detail panel-এ attempt timeline ও provider evidence summary।
5. Retryable/FAILED job-এ retry button; server retryable false হলে button disabled/hidden।
6. Retry-এর আগে reason/confirmation।
7. Idempotency key প্রতি logical retry action-এর জন্য unique lifecycle অনুযায়ী তৈরি; একই click/network retry-তে একই key পুনরায় পাঠাতে হবে।
8. Job retry accepted হলে job ID দিয়ে detail polling শুরু।
9. FAILED/COMPLETED final result অনুযায়ী related payment/subscription/tenant diagnostics refresh।
10. Gateway Event ID/paymentID দিয়ে callback timeline navigation।
11. Duplicate event আলাদা delivery attempt হিসেবে দেখাতে পারেন; duplicate financial mutation হিসেবে নয়।
12. Manual review required result হলে operator review state স্পষ্ট দেখান।

### Acceptance

- Job action accepted এবং job completed আলাদা বোঝা যায়।
- Retry click rapid double-click করলে duplicate mutation হয় না।
- Max attempt/lease policy client override করতে পারে না।
- Retry outcome এবং safe error history দৃশ্যমান।
- Job details polling tab hidden থাকলে থামে।

---

## Phase 8 — Billing Incidents, Alert Actions ও Audit History

**লক্ষ্য:** Billing problem tracking-এর lifecycle সম্পূর্ণ করা।

### কাজ

1. Existing monitoring alert list UI pattern reuse করুন।
2. Billing alert type/severity/state অনুযায়ী grouping/filter।
3. Tenant এবং related Payment/Subscription/Job navigation।
4. OpenedAt/lastSeenAt timestamps show।
5. Existing acknowledge alert API/action reuse করা সম্ভব হলে existing hook reuse করুন।
6. Acknowledge করার সময় প্রয়োজন হলে note/reason server contract-এ যোগ করে পাঠান; server support না করলে body invent নয়।
7. Acknowledged incident resolve হয়েছে এমন UI state দেখাবেন না।
8. Condition clear/reconciliation success হলে server resolved state refetch করবে।
9. Related operator actions এবং AuditLog history display।
10. AuditLog endpoint contract ও global access অনুযায়ী fetch; tenant audit endpoint-এ global scope অনুমান করা যাবে না।
11. Actor, action, reason, before/after safe summary এবং timestamp দেখান।
12. Billing incident থেকে সংশ্লিষ্ট reconciliation job ও entity detail খোলা যায়।

### Acceptance

- Alert acknowledge এবং resolve আলাদা।
- Tenant-specific incident trace করা যায়।
- Operator action history traceable।
- Incident auto-resolve server condition-cleared response ছাড়া হবে না।

---

## Phase 9 — Safe Action UX, Validation ও Permission Enforcement

**লক্ষ্য:** ভুল click, duplicate request এবং unsafe operator action প্রতিরোধ করা।

### কাজ

1. প্রতিটি write action আলাদা mutation hook-এ থাকবে।
2. Reason form-এর জন্য React Hook Form/Zod ও existing shared Input/Textarea reuse করুন।
3. Destructive/high-impact operation-এ existing ConfirmModal/confirmation store pattern reuse করুন।
4. Pending mutation চলাকালীন button disable।
5. Double submit আটকাতে stable idempotency key।
6. Server থেকে allowedActions, retryable, requiresConfirmation, requiresManualReview এলে তা follow করুন।
7. 400/403/404/409/429/5xx response category অনুযায়ী user-friendly message।
8. Gateway temporary outage-কে payment failure label দেখাবেন না।
9. Client কখনো Payment SUCCESS বা Subscription ACTIVE manually set করবে না।
10. Client-side permission/RoleGuard শুধু UI safety; server endpoint-এর systemOwnerAccess-ই authoritative।
11. System Owner-এর tenant search/filter ব্যবহারে context switch বা global Axios tenant store mutate করবেন না।
12. Server-এর action completed response না আসা পর্যন্ত optimistic financial status update নিষিদ্ধ।

### Action confirmation copy

Action অনুযায়ী modal-এ বোঝাতে হবে:

- **Recheck Gateway:** bKash provider থেকে বর্তমান transaction status যাচাই করা হবে; নতুন টাকা charge হবে না।
- **Retry Activation:** Verified payment-এর ভিত্তিতে pending subscription activation পুনরায় চেষ্টা হবে; নতুন payment initiate হবে না।
- **Retry Job:** Eligible failed reconciliation job পুনরায় process হবে; server idempotency rules প্রযোজ্য।
- **Recheck Module Access:** Existing plan/subscription rule দিয়ে effective access আবার evaluate হবে; access config নিজে পরিবর্তন হবে না।

Modal-এর ভাষা actual server behavior-এর সঙ্গে মিলতে হবে; server action যদি ভিন্ন কাজ করে, UI copy সেই অনুযায়ী বদলাতে হবে।

### Acceptance

- User ভুল করে নতুন charge বা manual activation trigger করতে পারে না।
- Reason validation client/server উভয় পাশে।
- Cross-Tenant ID দিয়ে action করলে server deny করে।
- Button visibility server policy ও System Owner role-এর সঙ্গে aligned।
- Mutation error হলেও existing details/cache inconsistent থাকে না।

---

## Phase 10 — Responsive UX, Accessibility, Test ও Production Verification

### 10.1 Responsive requirements

- Desktop: summary cards + filter toolbar + dense table।
- Tablet: condensed table/scroll container এবং visible critical status।
- Mobile: stacked summary, filter drawer, entity detail card, clear action buttons।
- High-impact action modal mobile viewport-এ scrollable ও accessible।
- Long gateway/transaction IDs truncate + copy interaction।
- Amount/BDT alignment readable।
- Status text শুধু color দিয়ে বোঝানো যাবে না; label/icon/text থাকবে।

### 10.2 Accessibility

- সব action keyboard accessible।
- Modal open/close focus management।
- Required reason field label ও error text।
- Loading, disabled ও pending state স্পষ্ট।
- Status change ও job completion screen reader-friendly।
- Table header ও responsive data label meaningful।

### 10.3 Tests

**API/type**
- Endpoint path/body exact server contract।
- Optional/null fields safe।
- Decimal string ও large ID preserve।
- API error/abort support।

**Query/cache**
- Parameter-aware query keys।
- Tenant A data Tenant B query-তে leak নয়।
- Mutations correct key invalidation করে।
- Background tab polling stop হয়।

**Role & navigation**
- System Owner route access।
- Tenant Admin/Manager global billing route access পায় না।
- Existing monitoring route/Workers/Jobs/Alerts regression নেই।
- Sidebar duplicate নেই।

**Payment actions**
- PENDING/PROCESSING payment recheck।
- Gateway SUCCESS evidence ছাড়া success action নেই।
- Amount mismatch incident visible।
- Retry new charge initiate করে না।
- Job accepted ≠ Payment SUCCESS।

**Subscription**
- Payment SUCCESS + subscription PENDING activation retry।
- Invalid state হলে action unavailable/conflict shown।
- Activation failure-এ Payment SUCCESS অক্ষত থাকে।
- Renewal chain/linked payment correct।

**Module Access**
- FREE/PAID/entitlement reason correct।
- Recheck snapshot refresh।
- Client direct grant/override নেই।

**Job/alert**
- Job retry only when retryable।
- Double click/network retry idempotent।
- Acknowledge ≠ Resolve।
- Final server state refetch হয়।

### 10.4 Commands

Client directory থেকে নিম্নলিখিত checks চালাতে হবে:

- npm run lint
- npm run build

Relevant test script/project convention অনুযায়ী billing monitoring component/hook/API tests চালাতে হবে।

### Acceptance

- Lint/build ও relevant tests pass।
- Existing Payment checkout/Payment Result page regression নেই।
- Monitoring Workers/Jobs/Alerts regression নেই।
- Role, Tenant isolation ও action safety verified।
- Mobile/desktop action flow usable।

---

## 8. Reuse vs New Code — Duplicate ঠেকানোর নিয়ম

| Concern | Reuse করবেন | নতুন করে তৈরি করবেন না |
|---|---|---|
| API client | shared/lib/axios.ts এর API | Billing-এর জন্য নতুন Axios instance |
| Query client | services/queryClient.ts | দ্বিতীয় QueryClient |
| Polling | monitoringQuery.config.ts | custom setInterval/useEffect polling engine |
| Query keys | systemMonitoring.querykey.ts + shared/constants/queryKeys.ts | parallel billing key registry |
| Routing | Existing SystemMonitoring route + RoleGuard | duplicate top-level Monitoring route |
| Permission | ROLES.SYSTEM_OWNER + SYSTEM_MANAGE | নতুন SYSTEM_OWNER_BILLING role/permission |
| Shared UI | ManagementPage, Table, DataTableSection, Pagination, SearchInput, Badge, StatusIndicator, SummaryStat, Timeline, Modal, ConfirmModal | একই design-এর duplicate component library |
| Payment UI | Existing PaymentStatusBadge/amount/type patterns | দ্বিতীয় payment domain model |
| Subscription UI | Existing SubscriptionStatusBadge/Timeline patterns | দ্বিতীয় subscription state machine |
| Module Access | Existing module-access page/API/hooks | monitoring-এর ভিতরে duplicate config CRUD |
| Plan Feature | Existing plan-feature module | duplicate plan feature editor |
| Audit | Existing AuditLog UX/API যেখানে contract অনুমোদন করে | browser local action history |
| State | TanStack Query | duplicate Zustand server data store |

Monitoring module-এর নতুন component শুধুমাত্র global billing operations workflow, diagnosis বা combined evidence presentation-এর জন্য হবে।

---

## 9. Important UX & Security Rules

1. Monitoring page শুধুমাত্র SYSTEM_OWNER-এর জন্য; RoleGuard route-level protect করবে।
2. Server-এর systemOwnerAccess global API-এর authoritative security; UI permission check যথেষ্ট নয়।
3. Global billing API-তে Tenant ID filter করতে পারবে, কিন্তু Client tenant switcher/store পরিবর্তন করবে না।
4. Tenant Admin/Manager নিজের existing Payment/Subscription API ও page ব্যবহার করবেন।
5. Payment status server authoritative; client local calculation নয়।
6. Amount decimal string; floating-point calculation নয়।
7. Raw gateway response/token/secret/credentials render নয়।
8. Server allowedActions ও retryable response-এর বাইরে UI action অনুমান নয়।
9. Reconcile/retry/activation action-এর আগে reason/confirmation।
10. Optimistic update দিয়ে Payment SUCCESS/Subscription ACTIVE দেখানো যাবে না।
11. Acknowledged alert-কে resolved বলা যাবে না।
12. Module access recheck derived result update করবে; subscription/plan/module config auto-edit করবে না।
13. Existing payment checkout, redirect, tenant verification flow এবং System Monitoring job monitoring অক্ষত থাকবে।

---

## 10. Final Definition of Done

- [ ] Existing System Monitoring page-এর ভিতরে Billing Overview আছে।
- [ ] Payment list filter/search/pagination আছে।
- [ ] Payment details-এ gateway, callback ও reconciliation history দেখা যায়।
- [ ] bKash recheck/reconcile action server API-তে কাজ করে।
- [ ] Subscription list ও diagnostics আছে।
- [ ] Payment SUCCESS + subscription activation mismatch পরিষ্কারভাবে দেখা যায়।
- [ ] Safe subscription activation retry আছে।
- [ ] Tenant module-access diagnostics ও denial reason দেখা যায়।
- [ ] Module Access recheck এবং source configuration navigation আছে।
- [ ] Reconciliation job list/detail/retry workflow আছে।
- [ ] Billing incidents acknowledge এবং resolve আলাদা।
- [ ] Operator action reason/confirmation সহ হয়।
- [ ] UI server allowedActions/retryable অনুসরণ করে।
- [ ] Payment/Subscription state client নিজে mutate করে না।
- [ ] Every long-running action job ID থেকে final result পর্যন্ত trackable।
- [ ] System Owner ছাড়া global billing screen/API access নেই।
- [ ] Existing Payment, Subscription, Module Access এবং Worker Monitoring regression নেই।
- [ ] Lint, build এবং relevant tests verified।

**এই plan-এর success criterion:** System Owner Billing Monitoring screen থেকে যেকোনো Tenant-এর payment/subscription/module-access issue খুঁজে, কারণ বুঝে, gateway evidence-ভিত্তিক safe recovery action চালাতে এবং তার final result ও audit history দেখতে পারবেন। এটি শুধুমাত্র read-only report page হবে না।
