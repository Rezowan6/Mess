# Payment & Subscription Monitoring — Server Implementation Phase Plan (বাংলা)

> **Project:** Smart Mess Management System — Multi-Tenant SaaS  
> **Branch:** module/monthly-settlement-payments  
> **Priority:** 1 — Payment & Subscription Monitoring  
> **Scope:** bKash Payment, Payment Lifecycle, Subscription Lifecycle, Module Access, Reconciliation এবং System Owner Recovery  
> **Document type:** Repository analysis-ভিত্তিক implementation plan। এই commit-এ application source code পরিবর্তন করা হচ্ছে না।  
> **Related plans:**  
> - server/docs/SYSTEM_MONITORING_IMPLEMENTATION_PHASE_PLAN_BN.md  
> - client/doc/SYSTEM-MONITORING-CLIENT-IMPLEMENTATION-PHASE-PLAN-BN.md

---

## 1. এই Monitoring System-এর লক্ষ্য

একটি পূর্ণাঙ্গ **Payment & Subscription Operations System** তৈরি করতে হবে, যেখানে System Owner শুধু সমস্যা দেখতে পারবেন না; বরং নির্ধারিত নিরাপত্তা-নিয়ম মেনে সমস্যা পুনরায় যাচাই, retry, reconcile এবং recover করতে পারবেন।

Monitoring-এর আওতায় থাকবে:

1. Payment: PENDING, PROCESSING, SUCCESS, FAILED, CANCELLED, REFUNDED।
2. bKash gateway initiation, token-grant, execute, query ও transaction search।
3. Gateway callback/webhook গ্রহণ, duplicate delivery, processing failure এবং retry।
4. Payment ও Subscription status mismatch।
5. Payment সফল হওয়ার পর Subscription activation failure।
6. Subscription expiry এবং renewal/upgrade/downgrade lifecycle।
7. Plan Feature, Module Access configuration এবং Tenant-এর effective module entitlement।
8. Gateway paymentID, transactionID, amount এবং internal Payment record-এর reconciliation।
9. System Owner-এর operator action, retry history, audit log এবং unresolved incident।

**মূল ফলাফল:** কোনো Tenant payment করে ফেললেও subscription activate না হওয়া, paid module বন্ধ থাকা, callback হারিয়ে যাওয়া বা payment pending-এ আটকে থাকার মতো সমস্যা যেন শুধু dashboard-এ দেখা না যায়—সিস্টেম যেন নিরাপদভাবে সমাধানের workflow-ও দেয়।

### 1.1 Full working বলতে কী বোঝাবে

Implementation সম্পন্ন হলে System Owner পারবেন:

- সব Tenant-এর billing health এক জায়গা থেকে দেখতে।
- Tenant, payment ID, subscription ID, gateway, date ও status দিয়ে খুঁজতে।
- bKash-এর বর্তমান payment status আবার query/verify করতে।
- callback/webhook event ব্যর্থ হলে durable job পুনরায় চালাতে।
- gateway-তে payment SUCCESS প্রমাণিত কিন্তু internal Payment/Subscription অসম্পূর্ণ হলে নিরাপদ reconciliation চালাতে।
- Payment SUCCESS এবং Subscription PENDING mismatch হলে শর্ত পূরণ সাপেক্ষে activation retry করতে।
- Subscription এবং plan entitlement ঠিক থাকার পরও Module Access না মিললে effective access পুনরায় evaluate করতে।
- module access configuration বা plan feature-এর ভুল source data সংশোধনের উপযুক্ত existing screen-এ যেতে।
- প্রতিটি manual action-এর আগে কারণ দিতে এবং পরে action history ও audit trail দেখতে।
- retry ব্যর্থ হলে incident acknowledge করে investigation চালাতে; ভুলভাবে payment SUCCESS বা subscription ACTIVE force করতে পারবেন না।

Tenant-এর Admin/Manager নিজের Tenant-এর payment, subscription ও access status দেখতে পারবেন এবং existing tenant-side verification flow ব্যবহার করতে পারবেন। Global billing recovery/override privilege কেবল Server-এর SYSTEM_OWNER policy দ্বারা নিয়ন্ত্রিত হবে।

---

## 2. Repository analysis — বর্তমান Server architecture

### 2.1 Technology ও project convention

- Node.js + TypeScript (ESM), Express 5, Sequelize 6, MySQL।
- Existing module structure: Route → Controller → Service → Repository → Model → Validation।
- Request validation: Zod; controller: asyncHandler; response: sendResponse।
- Authorization-এর central registry: server/src/helpers/permission.ts।
- Structured logging: server/src/utils/logger.ts (Pino)।
- Process role: PROCESS_ROLE = all | api | worker।
- Existing durable worker/alert foundation: server/src/modules/systemMonitoring/।
- Existing deployment ও worker lifecycle rules: server/src/server.ts এবং server/src/jobs/index.ts।

Implementation-এ existing architecture reuse করতে হবে। আলাদা Express app, দ্বিতীয় database client, নতুন queue package, parallel RBAC বা duplicate monitoring service তৈরি করা যাবে না।

### 2.2 Payment module — বর্তমান অবস্থা

| File | বর্তমান দায়িত্ব | Monitoring-এর জন্য গুরুত্বপূর্ণ তথ্য |
|---|---|---|
| server/src/modules/payment/payment.model.ts | Payment model | tenantId, subscriptionId, gateway, amount, status, gatewayPaymentId, transactionId, paidAt, gatewayResponse, failureReason ও idempotencyKey আছে। |
| server/src/modules/payment/payment.interface.ts | Gateway ও payment status contract | Payment status PENDING/PROCESSING/SUCCESS/FAILED/CANCELLED/REFUNDED। |
| server/src/modules/payment/payment.repository.ts | Payment query/update | Pending, Processing, Successful ও Expired-Pending query আছে; update/status helpers আরও নিরাপদ করা প্রয়োজন। |
| server/src/modules/payment/payment.service.ts | Create, webhook, verify, status updates | Gateway verify, payment success ও subscription activation বর্তমানে একই transaction flow-এ আছে। |
| server/src/modules/payment/payment.controller.ts | Payment HTTP endpoints | Tenant create/verify এবং System Owner-এর কিছু status endpoint আছে। |
| server/src/modules/payment/payment.route.ts | Payment authorization | Tenant-এর জন্য managementAccess এবং global owner route-এর জন্য systemOwnerAccess আছে। |
| server/src/modules/payment/gateways/gateway.factory.ts | Gateway নির্বাচন | Gateway adapter boundary আছে। |
| server/src/modules/payment/gateways/bkash/bkash.gateway.ts | bKash initiate/execute verify | Payment ID, Completed status, trxID ও amount যাচাই করে। |
| server/src/modules/payment/gateways/bkash/bkash.service.ts | bKash API client | createPayment, executePayment, queryPayment এবং searchTransaction implement করা আছে। |
| server/src/modules/payment/gateways/bkash/bkash.token.service.ts | bKash token lifecycle | In-memory token cache ও concurrent token request deduplication আছে। |

বর্তমানে Payment model-এ আলাদা webhook event history, gateway verification history, reconciliation attempt history বা payment processing job table নেই।

### 2.3 Subscription module — বর্তমান অবস্থা

| File | বর্তমান দায়িত্ব | Monitoring-এর জন্য গুরুত্বপূর্ণ তথ্য |
|---|---|---|
| server/src/modules/subscription/subscription.model.ts | Subscription model | tenantId, planId, amount, status, startDate, endDate, replacesSubscriptionId, changeType আছে। |
| server/src/modules/subscription/subscription.repository.ts | Subscription query/update | Current, Active, Pending ও Expired subscription query আছে। |
| server/src/modules/subscription/subscription.service.ts | Create, renew, plan change, activate, expire, cancel | Payment confirmation-এর সঙ্গে activation coupling এবং update guard review করতে হবে। |
| server/src/modules/subscription/subscriptionLifecycle.policy.ts | Allowed status transition | PENDING → ACTIVE, ACTIVE → EXPIRED/CANCELLED ইত্যাদি lifecycle rule আছে। |
| server/src/jobs/subscription/expireSubscriptions.job.ts | Hourly expiration job | সরাসরি Subscription.update করে; durable run history বা per-tenant result নেই। |
| server/src/modules/subscription/subscriptionAccess.service.ts | Effective module entitlement | Module config + current subscription + Plan Feature দেখে access নির্ধারণ করে। |
| server/src/middlewares/subscription.middleware.ts | Module subscription guard | Route-level module entitlement যাচাই করে। |

### 2.4 Module Access-এর প্রকৃত architecture

বর্তমানে Module Access configuration global:

- server/src/modules/moduleAccess/moduleAccess.model.ts
- server/src/modules/moduleAccess/moduleAccess.repository.ts
- server/src/modules/moduleAccess/moduleAccess.service.ts
- server/src/modules/planFeature/

ModuleAccessConfig-এ moduleKey, accessMode (FREE/PAID), entitlementKey, alwaysFree এবং isActive থাকে।

একটি Tenant-এর Module Access সরাসরি tenant-wise override table থেকে আসে না। এটি হিসাব করা হয়:

1. Module configuration active কি না।
2. accessMode FREE নাকি PAID।
3. Tenant-এর current ACTIVE subscription আছে কি না।
4. Subscription-এর plan-এ প্রয়োজনীয় entitlement/Plan Feature আছে কি না।

**Architecture decision:** শুধু monitoring-এর জন্য tenant_module_access নামে আরেকটি access source তৈরি করা যাবে না। Module access repair মানে একই authoritative rule দিয়ে entitlement পুনরায় evaluate করা এবং ভুল global module config বা plan feature source ঠিক করা।

### 2.5 Existing System Monitoring foundation

এই branch-এ Background Job & Worker Monitoring-এর foundation ইতিমধ্যে আছে:

- server/src/modules/systemMonitoring/systemMonitoring.route.ts
- server/src/modules/systemMonitoring/systemMonitoring.controller.ts
- server/src/modules/systemMonitoring/systemMonitoring.service.ts
- server/src/modules/systemMonitoring/jobs/
- server/src/modules/systemMonitoring/workers/
- server/src/modules/systemMonitoring/alerts/monitoringAlert.model.ts
- server/src/modules/systemMonitoring/alerts/monitoringAlert.service.ts
- server/src/jobs/index.ts
- server/src/server.ts

বর্তমান alert engine worker offline, stale heartbeat, stuck job, backlog এবং repeated job failure monitor করে। Payment domain যুক্ত হলে একই alert/control-plane ব্যবহার করতে হবে; দ্বিতীয় alert subsystem তৈরি করা যাবে না।

---

## 3. Code review থেকে পাওয়া গুরুত্বপূর্ণ সমস্যা ও ঝুঁকি

| Priority | বর্তমান gap | কেন গুরুত্বপূর্ণ | Plan-এ করণীয় |
|---|---|---|---|
| Critical | Payment verification ও Subscription activation একই DB transaction flow-এ বাঁধা | Gateway SUCCESS হলেও Subscription transition ব্যর্থ হলে transaction rollback হয়ে Payment SUCCESS update-টিও rollback হতে পারে। Gateway-তে টাকা কাটা হলেও local record PROCESSING থাকতে পারে। | Payment verification result commit এবং Subscription activation-কে durable, retryable lifecycle job-এ আলাদা করতে হবে। |
| Critical | bKash queryPayment() implement করা আছে, কিন্তু Gateway contract/normal verification flow-তে ব্যবহার করা হয় না | Failed callback বা uncertain execute response-এর পর payment-এর প্রকৃত gateway status পুনরায় যাচাই করার standard path নেই। | Gateway contract-এ normalized query capability যোগ করতে হবে এবং bKash adapter দিয়ে তা বাস্তবায়ন করতে হবে। |
| Critical | Webhook/callback event inbox বা durable delivery history নেই | Callback duplicate, callback failure, processing failure এবং পুনরায় চালানোর নির্ভরযোগ্য trace নেই। | Idempotent gateway event inbox এবং durable processing job তৈরি করতে হবে। |
| Critical | Verification failure-এ status FAILED করে দেওয়া হয় | Network timeout, token-grant failure বা gateway temporary outage definitive payment failure নয়। | Transient ও definitive failure আলাদা করতে হবে; transient হলে status অকারণে FAILED করা যাবে না। |
| High | Subscription activation route SYSTEM_OWNER-এর জন্য generic activate operation | Route-টি payment evidence যাচাই না করেই Pending subscription activate করতে পারে। | Endpoint-কে payment-aware safe recovery operation-এ সীমাবদ্ধ করতে হবে। |
| High | PaymentService-এ markAsSuccess helper সরাসরি payment ও subscription update করে | Gateway evidence, amount comparison, lock, transition policy এবং audit ছাড়া status পরিবর্তনের ঝুঁকি। | Helper-টি public arbitrary state mutation হিসেবে ব্যবহার করা যাবে না; safe transaction service-এর মাধ্যমে প্রতিস্থাপন করতে হবে। |
| High | System Owner-এর failed/cancelled payment mutation route আছে | Gateway-এর প্রকৃত state না জেনে status পরিবর্তন করলে financial record ভুল হতে পারে। | Manual status endpoint-কে evidence-based decision flow-তে রূপান্তর করতে হবে। |
| High | Webhook event processing state/attempt count সংরক্ষিত হয় না | Failed event retry বা stuck event detect করা যায় না। | Durable callback inbox + worker attempts + lease + lastError সংরক্ষণ। |
| High | Subscription expiry job bulk update করে | কোন Tenant-এর কোন subscription কখন expire হলো, job run সফল কি না—এগুলোর durable trace নেই। | Job registry/heartbeat ও expiry result metrics যুক্ত করতে হবে; transition guard বজায় রাখতে হবে। |
| High | Module Access derived; tenant-specific repair state নেই | শুধু cached/old UI দেখে module access ঠিক করা সম্ভব নয়। প্রকৃত source config ও plan entitlement যাচাই করতে হবে। | Shared SubscriptionAccessService দিয়ে effective access পুনরায় evaluate করতে হবে; প্রয়োজন হলে source config/plan feature সংশোধন করতে হবে। |
| High | Amount, gateway paymentID, trxID-এর cross-record reconciliation report নেই | Gateway ও internal record-এর financial mismatch ধরা পড়ে না। | Normalized gateway evidence ও reconciliation result সংরক্ষণ করতে হবে। |
| Medium | GatewayResponse JSON raw response হিসেবে রাখা হয় | Credentials/PII/অপ্রয়োজনীয় response field log বা dashboard-এ expose হওয়ার ঝুঁকি। | Sanitized gateway evidence allowlist ব্যবহার করতে হবে; token/secret কখনো persist বা expose নয়। |
| Medium | Subscription migration-এ initial ENUM value CANCELED, কিন্তু current TypeScript model status CANCELLED ব্যবহার করে | Fresh migration ও deployed schema-তে lifecycle status mismatch হতে পারে। | Existing deployed schema যাচাই করে additive compatibility migration প্রয়োজন কি না নির্ধারণ করতে হবে; পুরোনো migration edit করা যাবে না। |

### 3.1 Payment ও Subscription consistency-এর প্রধান নিয়ম

Gateway-তে payment সত্যিই সফল হয়েছে—এটি financial fact। Subscription activation আলাদা business operation।

সুতরাং:

- Gateway verification সফল হলে Payment-এর SUCCESS state durable হতে হবে।
- Payment SUCCESS commit হওয়ার পরে Subscription activation আলাদা durable job-এ হবে।
- Subscription activation failure কখনো verified payment record rollback বা মুছে ফেলবে না।
- Subscription activation job পুনরায় চালানো যাবে, কিন্তু একই Subscription দ্বিতীয়বার activate বা আগের subscription ভুলভাবে expire করা যাবে না।
- Payment SUCCESS হলেও Subscription CANCELLED/EXPIRED/অন্য incompatible state হলে automatic force activation নয়; incident এবং operator review লাগবে।
- Payment SUCCESS ছাড়া কেবল System Owner button click করে subscription activate করা যাবে না।

---

## 4. Proposed architecture — Monitoring + Recovery Control Plane

### 4.1 High-level flow

System Owner Client  
→ System Monitoring API  
→ Payment & Subscription Monitoring Service  
→ Existing Payment / Subscription / Module Access Services  
→ Gateway Adapter (bKash query/verify/search)  
→ Durable Billing Reconciliation Jobs  
→ Existing Worker Registry + Monitoring Alert Engine  
→ Existing AuditLog

### 4.2 Domain ownership আলাদা থাকবে

| Domain | Source of truth / owner | Monitoring responsibility |
|---|---|---|
| Payment | Payment model + PaymentService/Repository | Payment state, amount, gateway IDs, paidAt, idempotency ও verification evidence |
| Gateway callback | Payment Gateway Event Inbox | Callback delivery, duplicate detection, processing status ও last error |
| Subscription | Subscription model + lifecycle policy/service | Current/pending/expired subscription, renewal/change relationship ও activation result |
| Module Access | ModuleAccessConfig + PlanFeature + SubscriptionAccessService | Tenant-এর effective module entitlement পুনরায় evaluate করা |
| Billing recovery | Payment reconciliation job | Retry scheduling, worker lease, status, attempts ও result |
| Alerts | Existing MonitoringAlert | Billing incident open/acknowledged/resolved lifecycle |
| Operator audit | Existing AuditLog + reconciliation job record | কে, কখন, কোন Tenant/Payment/Subscription-এ কী action নিয়েছেন এবং কী ফল হয়েছে |

Monitoring adapter existing business module-এর state পড়বে। Payment, Subscription বা Module Access-এর দ্বিতীয় source-of-truth বানানো যাবে না।

### 4.3 Proposed durable database records

#### A. Payment Gateway Event Inbox

নতুন model/table প্রস্তাব: **payment_gateway_events**

প্রয়োজনীয় field-এর ধারণা:

- id, gateway, paymentId, tenantId, gatewayPaymentId, transactionId।
- eventType, eventFingerprint (unique), receivedAt, processedAt।
- status: RECEIVED, PROCESSING, PROCESSED, FAILED।
- deliveryCount/attempts, lastError, safeResponseSummary।
- createdAt, updatedAt।

নিয়ম:

- একই gateway payment callback একাধিকবার এলে unique fingerprint ও row lock দিয়ে idempotent handling।
- Raw callback body অন্ধভাবে সংরক্ষণ নয়; প্রয়োজনীয় allowlisted field ও payload hash রাখুন।
- bKash token, appSecret, username/password, authorization header বা sensitive gateway data কখনো রাখবেন না।
- Gateway status নির্ধারণে callback payload-কে final truth ধরা যাবে না; server-side verify/query আবশ্যক।

#### B. Billing Reconciliation Job

নতুন model/table প্রস্তাব: **billing_reconciliation_jobs**

প্রয়োজনীয় field-এর ধারণা:

- id, tenantId, paymentId, subscriptionId, gatewayEventId।
- operationType: PROCESS_GATEWAY_EVENT, VERIFY_GATEWAY_PAYMENT, ACTIVATE_VERIFIED_SUBSCRIPTION, RECONCILE_TRANSACTION, RECHECK_MODULE_ACCESS।
- status: PENDING, PROCESSING, COMPLETED, FAILED, RETRYING, CANCELLED।
- attempts, maxAttempts, availableAt, lockedBy, lockedAt, leaseExpiresAt, lastHeartbeatAt।
- startedAt, completedAt, lastError, resultSummary।
- requestedBy, requestReason, idempotencyKey।
- createdAt, updatedAt।

নিয়ম:

- Client একই request পুনরায় পাঠালে একই idempotency key থেকে duplicate financial action হবে না।
- একটি Payment-এর জন্য একই সময়ে conflicting processing job চলতে পারবে না।
- Lease expiry, retry backoff ও worker restart recovery নিশ্চিত করতে হবে।
- Job complete হলেও operation history মুছে ফেলা যাবে না; retention policy দিয়ে archive/cleanup করতে হবে।
- Manual System Owner action ও automated background reconciliation একই job contract ব্যবহার করবে, তবে actor/reason আলাদা থাকবে।

#### C. Existing MonitoringAlert extend করা

নতুন alert table নয়। Existing system_monitoring_alerts-কে billing incident-এর জন্য extend করতে হবে।

প্রস্তাবিত alertType:

- payment_pending_stuck
- payment_processing_stuck
- gateway_verification_failed
- gateway_callback_processing_failed
- payment_subscription_mismatch
- subscription_activation_failed
- subscription_expiry_not_processed
- module_entitlement_mismatch
- payment_transaction_mismatch

প্রয়োজন অনুযায়ী alert row-তে tenantId, entityType, entityId, severity বা related reconciliationJobId যোগ করতে হবে।

Existing worker alert-এর behaviour ভাঙা যাবে না। alertKey domain prefix সহ unique হতে হবে, যেমন billing:payment:<paymentId>:subscription-activation।

#### D. Existing AuditLog extend করা

Existing immutable AuditLog ব্যবহার করতে হবে; আলাদা operator audit table বানানো যাবে না, যদি না AuditLog-এর বর্তমান contract-এ প্রয়োজনীয় তথ্য রাখা অসম্ভব প্রমাণিত হয়।

সম্ভাব্য নতুন action/entity:

- PAYMENT_RECONCILIATION_REQUESTED
- PAYMENT_RECONCILIATION_COMPLETED
- PAYMENT_RECONCILIATION_FAILED
- SUBSCRIPTION_ACTIVATION_RETRIED
- MODULE_ENTITLEMENT_RECHECKED
- BILLING_MANUAL_REVIEW_REQUIRED
- entity type: PAYMENT, SUBSCRIPTION, BILLING_RECONCILIATION_JOB।

Audit values-এ old/new status, gateway evidence summary, actor, reason, job ID এবং correlation ID থাকবে। Secret/token বা raw sensitive gateway response থাকবে না।

---

## 5. Payment ও Subscription lifecycle safety policy

### 5.1 Payment state policy

| Current state | Allowed outcome | Rule |
|---|---|---|
| PENDING | PROCESSING | Gateway payment initiate সফলভাবে তৈরি/চিহ্নিত হলে। |
| PENDING | FAILED/CANCELLED | Gateway থেকে definitive terminal result এলে; transient network error হলে নয়। |
| PROCESSING | SUCCESS | Server-side gateway verification + amount + gatewayPaymentId + transaction evidence match হলে। |
| PROCESSING | FAILED/CANCELLED | Provider definitive terminal result দিলে এবং প্রয়োজনীয় evidence সংরক্ষিত হলে। |
| SUCCESS | REFUNDED | Gateway/refund evidence ও supported refund workflow থাকলে। |
| SUCCESS | FAILED/CANCELLED | অনুমোদিত transition নয়; সাধারণ repair action দিয়ে করা যাবে না। |

Current Payment model-এর status enum-ই authoritative থাকবে। UI-এর “Stale” বা “Needs Review” হবে derived monitoring state; database-এ নতুন status ঢোকাতে হলে আলাদা lifecycle/migration justification প্রয়োজন।

### 5.2 Subscription state policy

- PENDING → ACTIVE: কেবল verified payment / valid free entitlement এবং supported business condition থাকলে।
- ACTIVE → EXPIRED: endDate পার হলে expiry worker।
- ACTIVE → CANCELLED: authorized cancel operation।
- EXPIRED/CANCELLED → ACTIVE: automatic repair নয়। Renewal বা নতুন subscription lifecycle তৈরি করতে হবে।
- Renewal/Upgrade/Downgrade-এর replacesSubscriptionId relation যাচাই ছাড়া আগের subscription expire করা যাবে না।
- Subscription activate হওয়ার সময় tenantId, planId, amount, changeType, replacesSubscriptionId এবং payment association যাচাই করতে হবে।

### 5.3 Reconciliation-এর mandatory validation

কোনো automated/manual reconciliation-এর আগে নিচের সব validation করতে হবে:

1. Payment এবং Subscription record আছে।
2. দুই record-এর tenantId একই।
3. Gateway adapter ও internal payment gateway একই।
4. Gateway paymentID internal payment.gatewayPaymentId-এর সঙ্গে মিলে।
5. Provider status definitive successful।
6. Provider amount এবং internal Payment.amount exact decimal comparison-এ মিলে।
7. Transaction ID পাওয়া গেলে সেটি duplicate/অন্য payment-এর সঙ্গে conflict করছে না।
8. Subscription এখনো supported lifecycle state-এ আছে।
9. একই payment-এর জন্য অন্য processing/reconciliation job চলছে না।
10. Operation idempotent এবং DB row lock/conditional update দিয়ে concurrency-safe।

যেকোনো validation fail হলে financial status force update নয়; incident খুলে operator review-তে পাঠাতে হবে।

### 5.4 Retry কী করবে, কী করবে না

**Safe retry:**

- bKash queryPayment পুনরায় কল।
- gateway verification পুনরায় করা।
- already verified Payment-এর pending activation job পুনরায় process।
- failed callback inbox event-এর processing job পুনরায় চালানো।
- Module Access snapshot ও entitlement পুনরায় evaluate।

**Unsafe retry—নিষিদ্ধ:**

- আগের payment attempt-এর ফল না জেনে নতুন charge initiate করা।
- Payment SUCCESS-কে FAILED/CANCELLED করে দেওয়া।
- Gateway evidence ছাড়া Payment SUCCESS mark করা।
- Payment SUCCESS না থাকলে Subscription ACTIVE করা।
- expired/cancelled subscription force-reactivate করা।
- Tenant-specific সুবিধা দেওয়ার জন্য global plan feature বা module config নীরবে পরিবর্তন করা।

---

## 6. Proposed API contract — System Owner global scope

সব নতুন monitoring endpoint **/api/v1/system-monitoring/billing** এর অধীনে থাকবে এবং systemOwnerAccess ব্যবহার করবে।

**গুরুত্বপূর্ণ:** System Owner global user; তাকে tenant membership, X-Tenant-ID বা subscription middleware দিয়ে আটকে দেওয়া যাবে না। Tenant ID path/query parameter হিসেবে Zod দিয়ে validate হবে এবং service layer প্রতিটি entity relation যাচাই করবে।

| Method | Proposed endpoint | কাজ |
|---|---|---|
| GET | /billing/overview | Global payment/subscription summary, stuck count, mismatch count, gateway health ও open incident |
| GET | /billing/payments | Pagination + tenant/status/gateway/date filters |
| GET | /billing/payments/:paymentId | Payment, subscription, gateway event ও reconciliation history |
| POST | /billing/payments/:paymentId/reconcile | Gateway evidence query করে safe reconciliation job তৈরি |
| GET | /billing/subscriptions | Tenant/plan/status/date অনুযায়ী subscription list |
| GET | /billing/subscriptions/:subscriptionId/diagnostics | Payment linkage, lifecycle, renewal chain এবং entitlement diagnosis |
| POST | /billing/subscriptions/:subscriptionId/retry-activation | Payment SUCCESS এবং সব precondition match হলেই activation job queue |
| GET | /billing/tenants/:tenantId/module-access | Tenant-এর effective module access ও কারণ |
| POST | /billing/tenants/:tenantId/module-access/recheck | Existing policy দিয়ে effective entitlement পুনরায় evaluate |
| GET | /billing/reconciliation-jobs | Manual/automatic billing operation list |
| GET | /billing/reconciliation-jobs/:jobId | Job status, attempts, safe error ও result |
| POST | /billing/reconciliation-jobs/:jobId/retry | Retryযোগ্য failed job পুনরায় queue; idempotency ও maxAttempts policy প্রযোজ্য |

Tenant-side existing endpoints:

- POST /api/v1/payments/
- POST /api/v1/payments/:id/verify
- GET /api/v1/payments/my-payments
- GET /api/v1/subscriptions/access
- GET /api/v1/subscriptions/current
- GET /api/v1/subscriptions/my-subscriptions

এই tenant routes-এর existing authorization/tenant context বজায় রাখতে হবে। নতুন System Owner endpoint-এর সঙ্গে tenant-side API মিশিয়ে ফেলা যাবে না।

---

## 7. Phase-wise Server Implementation Plan

## Phase 0 — Existing Flow Freeze, Schema Check ও Safety Baseline

**লক্ষ্য:** Implementation-এর আগে বর্তমানে deployed MySQL schema ও payment business rules যাচাই করা, যাতে নতুন migration পুরোনো customer data নষ্ট না করে।

### কাজ

1. Payment/Subscription create, upgrade, renewal, callback, verify, cancel ও expiry flow-এর সব caller খুঁজুন।
2. PaymentService.markAsSuccess, markAsFailed, markAsCancelled এবং SubscriptionService.activate/activateAsSystemOwner-এর caller audit করুন।
3. payment.gatewayResponse-এ বর্তমানে কী রাখা হচ্ছে তা যাচাই করুন; raw secrets/logging risk নির্ধারণ করুন।
4. Existing system_monitoring_alerts, AuditLog enum ও worker registry migration chain যাচাই করুন।
5. Subscription status ENUM-এর CANCELED বনাম CANCELLED mismatch deployed database-এ আছে কি না যাচাই করুন।
6. Existing Payment idempotency key এবং transactionId/gatewayPaymentId unique index আচরণ পরীক্ষা করুন।
7. PROCESS_ROLE=all/api/worker অনুযায়ী background job startup/shutdown path লিখিতভাবে map করুন।
8. Current tenant-facing payment result page ও callback redirect contract অক্ষত রাখার plan করুন।

### সংশ্লিষ্ট ফাইল

- server/src/modules/payment/payment.service.ts
- server/src/modules/payment/payment.repository.ts
- server/src/modules/subscription/subscription.service.ts
- server/src/modules/subscription/subscription.repository.ts
- server/src/modules/subscription/subscriptionLifecycle.policy.ts
- server/src/jobs/subscription/expireSubscriptions.job.ts
- server/src/modules/systemMonitoring/alerts/
- server/src/server.ts
- server/src/jobs/index.ts
- server/src/database/migrations/

### Acceptance

- Existing payment/subscription state transition লিখিত।
- Existing database schema-এর সঙ্গে model/migration mismatch নিশ্চিত।
- Unsafe manual status mutation-এর caller list তৈরি।
- Existing user-facing payment flow-এর regression test baseline আছে।
- কোনো historical migration edit করা হয়নি।

---

## Phase 1 — Durable Billing Event ও Reconciliation Data Model

**লক্ষ্য:** Callback/event, retry job এবং operator action-এর durable history তৈরি করা।

### কাজ

1. payment_gateway_events migration/model/repository তৈরি।
2. billing_reconciliation_jobs migration/model/repository/interface তৈরি।
3. প্রয়োজনীয় FK, unique fingerprint, idempotency unique key এবং index নির্ধারণ।
4. tenantId/paymentId/subscriptionId/gatewayEvent relation consistency enforce করুন।
5. Processing lease field, attempt counter, next available time, error summary এবং completion timestamp যুক্ত করুন।
6. Job operationType এবং status enum সীমিত ও typed রাখুন।
7. Existing MonitoringAlert model/migration-এ billing alert metadata যুক্ত করুন।
8. AuditLog action/entity enum এবং migration-এ billing operator action যোগ করুন।
9. Migration rollback/forward safety এবং existing MySQL ENUM alteration পরীক্ষা করুন।
10. Sensitive payload রাখার প্রয়োজন হলে allowlist + payload hash ব্যবহার করুন; token/credential রাখা যাবে না।

### প্রস্তাবিত নতুন ফাইল

- server/src/modules/payment/gateway-events/paymentGatewayEvent.model.ts
- server/src/modules/payment/gateway-events/paymentGatewayEvent.interface.ts
- server/src/modules/payment/gateway-events/paymentGatewayEvent.repository.ts
- server/src/modules/payment/reconciliation/billingReconciliationJob.model.ts
- server/src/modules/payment/reconciliation/billingReconciliationJob.interface.ts
- server/src/modules/payment/reconciliation/billingReconciliationJob.repository.ts
- প্রয়োজন অনুযায়ী server/src/database/migrations/2026...-create-payment-gateway-events.js
- প্রয়োজন অনুযায়ী server/src/database/migrations/2026...-create-billing-reconciliation-jobs.js
- Billing alert/AuditLog extension migration

Migration file-এর final timestamp implementation-এর সময় latest existing migration দেখে নির্ধারণ করতে হবে; উপরের নামগুলো ownership-এর প্রস্তাব, fixed timestamp নয়।

### Acceptance

- Duplicate callback fingerprint দ্বিতীয় event process করতে পারে না।
- একই idempotency key থেকে duplicate reconciliation job তৈরি হয় না।
- Worker crash হলে expired lease থেকে job recover করা যায়।
- Tenant ownership cross-reference query-তে যাচাইযোগ্য।
- Existing worker/alert table data অক্ষত থাকে।

---

## Phase 2 — Gateway Adapter ও bKash Query/Verification Contract

**লক্ষ্য:** bKash-এর বাস্তব payment state জানতে একটি standard server-side adapter তৈরি করা।

### কাজ

1. server/src/modules/payment/gateways/payment.gateway.interface.ts ও payment.interface.ts পর্যালোচনা করে normalized verification/query response contract তৈরি।
2. Gateway adapter-এ queryPayment capability যোগ করুন; শুধু bKash-এ বাস্তব implementation আছে কি না স্পষ্টভাবে declare করুন।
3. BkashGateway.queryPayment() implement করুন; এটি bkashService.queryPayment() ব্যবহার করবে।
4. Existing executePayment() verification অক্ষত রেখে execute বনাম query-এর ফল আলাদা করুন।
5. BkashService.searchTransaction() method-এর unknown response-কে typed normalized result-এ রূপান্তর করুন।
6. Gateway status mapping তৈরি করুন: SUCCESS, PROCESSING/PENDING, FAILED/CANCELLED এবং UNKNOWN/REVIEW।
7. Network timeout, token grant error, provider temporary error ও definitive transaction rejection আলাদা error category দিন।
8. Amount, paymentID, trxID, merchant invoice number এবং transaction status validate করুন।
9. Token grant/cache/expiry failure-এ safe log/metrics দিন; token বা app secret কোনো log/response-এ নয়।
10. Nagad/Rocket/Stripe/Fake adapter-এ যেসব capability বাস্তবে implement হয়নি সেগুলোকে unsupported হিসেবে report করুন; fake success তৈরি করবেন না।

### সংশ্লিষ্ট ফাইল

- server/src/modules/payment/payment.interface.ts
- server/src/modules/payment/gateways/payment.gateway.interface.ts
- server/src/modules/payment/gateways/gateway.factory.ts
- server/src/modules/payment/gateways/bkash/bkash.interface.ts
- server/src/modules/payment/gateways/bkash/bkash.gateway.ts
- server/src/modules/payment/gateways/bkash/bkash.service.ts
- server/src/modules/payment/gateways/bkash/bkash.token.service.ts
- server/src/modules/payment/payment.amount.util.ts

### Acceptance

- bKash query ও search result typed/normalized।
- Temporary outage কখনো নিজে থেকে Payment FAILED করে না।
- Provider amount/paymentID mismatch হলে reconciliation block হয় এবং incident তৈরি হয়।
- অন্য gateway-এর unsupported feature accidental success দেয় না।
- Gateway credential test/log output-এ প্রকাশিত হয় না।

---

## Phase 3 — Callback/Webhook Inbox ও Idempotent Processing

**লক্ষ্য:** bKash callback হারিয়ে যাওয়া, duplicate আসা বা processing failure হলেও recovery সম্ভব করা।

### কাজ

1. Existing PaymentController.webhook এবং PaymentService.webhook flow refactor করুন।
2. Callback receive হলেই minimum validated fields নিয়ে payment_gateway_events-এ durable event তৈরি করুন।
3. Gateway + gatewayPaymentId + normalized event/payload fingerprint দিয়ে duplicate delivery identify করুন।
4. Event ও PROCESS_GATEWAY_EVENT job একই DB transaction-এ create করুন।
5. Callback controller durable acceptance-এর পরে existing payment result URL-এ redirect/appropriate response দেবে।
6. Worker callback event process করবে; raw callback payload-কে final success proof ধরা যাবে না।
7. bKash server-side execute/query verification সফল হলেই normalized verified evidence তৈরি হবে।
8. Event state RECEIVED → PROCESSING → PROCESSED/FAILED; attempts/error/completion সংরক্ষণ।
9. Duplicate callback processed event পুনরায় payment/subscription mutation করবে না।
10. Failed event retry policy ও maximum attempts যোগ করুন।
11. Callback endpoint-এর existing rate limiter বজায় রাখুন; provider callback flow ভাঙবেন না।
12. Gateway event-এর safe summary ও correlation ID log করুন।

### সংশ্লিষ্ট ফাইল

- server/src/modules/payment/payment.controller.ts
- server/src/modules/payment/payment.service.ts
- server/src/modules/payment/payment.route.ts
- payment gateway event model/repository
- Billing reconciliation worker/service
- server/src/jobs/index.ts
- server/src/server.ts

### Acceptance

- একই callback বারবার এলে একবারই financial state mutation হবে।
- callback persist হওয়ার আগে client-কে successful payment বলা হবে না।
- callback processor crash হলে worker restart-এ event recover হয়।
- Failed callback-এর lastError/attempt/nextRetryAt দেখা যায়।
- Callback-এর event history Payment detail-এ trace করা যায়।

---

## Phase 4 — Payment SUCCESS এবং Subscription Activation Decouple

**লক্ষ্য:** Gateway-তে সফল payment-এর record যেন subscription activation failure-এর কারণে হারিয়ে না যায়।

### কাজ

1. PaymentService-এর webhook ও verifyPayment-এর duplicated transition logic একটি shared payment settlement/verification service-এ আনুন।
2. Gateway SUCCESS + amount + paymentID + transactionID checks শেষ হলে Payment SUCCESS transaction commit করুন।
3. একই transaction-এ idempotent ACTIVATE_VERIFIED_SUBSCRIPTION job enqueue করুন।
4. Subscription activation job আলাদা worker transaction-এ subscription row lock করবে।
5. tenantId, subscriptionId, planId, amount, status, changeType ও replacesSubscriptionId relation validate করবে।
6. Subscription PENDING হলে lifecycle policy দিয়ে ACTIVE করবে।
7. renewal/upgrade হলে existing replacesSubscriptionId target শুধুমাত্র expected ACTIVE status-এ expire হবে।
8. আগের subscription expire এবং নতুন subscription activate একই transaction-এ হবে।
9. Activation সফল হলে job complete, alert resolve candidate এবং AuditLog record তৈরি হবে।
10. Activation failure হলে Payment SUCCESS অক্ষত থাকবে; job retry/FAILED হবে এবং subscription_activation_failed incident তৈরি হবে।
11. একই job পুনরায় চললে subscription ইতিমধ্যে expected active state-এ থাকলে idempotent success result দিতে হবে।
12. একই সময়ে অন্য active subscription বা incompatible state পাওয়া গেলে force update নয়—operator review।

### সংশ্লিষ্ট ফাইল

- server/src/modules/payment/payment.service.ts
- server/src/modules/payment/payment.repository.ts
- server/src/modules/subscription/subscription.service.ts
- server/src/modules/subscription/subscription.repository.ts
- server/src/modules/subscription/subscriptionLifecycle.policy.ts
- Billing reconciliation jobs/services/worker

### Acceptance

- Gateway SUCCESS হলেও activation failure হলে Payment SUCCESS commit থাকে।
- Pending activation job restart/retry করা যায়।
- Double callback/double worker execution duplicate activation করে না।
- Renewal-এর old/new subscription transition atomic।
- Invalid Subscription state হলে system নিজে থেকে force update করে না।

---

## Phase 5 — Billing Reconciliation Worker ও Scheduled Scanner

**লক্ষ্য:** Stuck payment, failed callback এবং pending activation স্বয়ংক্রিয়ভাবে detect/retry করা।

### কাজ

1. billingReconciliation.worker তৈরি; bounded batch ও bounded gateway concurrency ব্যবহার।
2. Worker registry-তে worker name, process role, heartbeat, last run ও last error register করুন।
3. PROCESS_GATEWAY_EVENT job process করুন।
4. VERIFY_GATEWAY_PAYMENT job bKash queryPayment দিয়ে actual gateway status check করবে।
5. Gateway SUCCESS + evidence match হলে Payment settlement flow চালাবে।
6. Gateway PROCESSING/UNKNOWN হলে status পরিবর্তন না করে backoff schedule করবে।
7. Gateway definitive FAILED/CANCELLED হলে supported policy দিয়ে state update করবে।
8. ACTIVATE_VERIFIED_SUBSCRIPTION job আলাদা করে process করবে।
9. RECONCILE_TRANSACTION job paymentID/trxID/amount cross-check করবে।
10. Scheduled scanner শুধু নির্ধারিত time-এর বেশি পুরোনো PENDING/PROCESSING payments scan করবে।
11. একই Payment-এর duplicate active job আটকাতে database unique key/lock ব্যবহার করুন।
12. Exponential backoff, jitter, max attempts, lease expiry ও stale job recovery যুক্ত করুন।
13. Retryable এবং manual-review-required failure আলাদা রাখুন।
14. Worker start/stop এবং graceful shutdown server.ts ও jobs/index.ts-এ integrate করুন।
15. Worker failure/throughput/backlog existing job monitoring adapter দিয়ে expose করুন।

### সংশ্লিষ্ট ফাইল

- server/src/jobs/index.ts
- server/src/server.ts
- server/src/modules/systemMonitoring/workers/systemMonitoringWorkerRegistry.service.ts
- server/src/modules/systemMonitoring/jobs/jobMonitor.registry.ts
- Billing reconciliation worker/service/repository
- server/src/modules/payment/payment.repository.ts

### Acceptance

- API process বন্ধ থাকলেও Worker process billing jobs চালাতে পারে।
- Worker restart-এর পর leased job recover হয়।
- Network timeout-এ অযথা status FAILED হয় না।
- Reconciliation batch DB বা bKash API-তে unbounded load তৈরি করে না।
- PROCESS_ROLE অনুযায়ী duplicate worker start হয় না।

---

## Phase 6 — Safe System Owner Recovery & Subscription Lifecycle Repair

**লক্ষ্য:** System Owner যেন Tenant-এর subscription/payment issue সমাধান করতে পারেন, কিন্তু financial truth নষ্ট করতে না পারেন।

### Recovery actions

| Action | কখন চালানো যাবে | কী পরিবর্তন করবে |
|---|---|---|
| Recheck Gateway | Payment PENDING/PROCESSING বা uncertain | bKash query/verify করে নতুন durable job তৈরি |
| Reprocess Callback | Callback event FAILED/RETRYING এবং retry eligible | Existing event/job idempotently পুনরায় process |
| Retry Subscription Activation | Payment SUCCESS + exact amount/tenant relation + Subscription PENDING + transition allowed | Subscription activation job queue |
| Reconcile Transaction | Gateway ID/trxID mismatch বা unknown result | Gateway evidence compare; mismatch হলে manual review |
| Recheck Module Entitlements | Subscription/plan/module config update-এর পরে | Existing SubscriptionAccessService দিয়ে snapshot পুনরায় evaluate |
| Open Manual Review | Automated proof যথেষ্ট নয় | Incident, note ও audit trail তৈরি; financial state change নয় |

### কাজ

1. Billing operator action-এর জন্য dedicated service method তৈরি করুন; Controller থেকে model update নয়।
2. সব mutation-এ SYSTEM_OWNER authentication/authorization বাধ্যতামূলক।
3. request body-তে reason, idempotencyKey এবং প্রয়োজনীয় confirmation field validate করুন।
4. Action queue করার আগে current record, current status, tenant relation ও action precondition check করুন।
5. POST action synchronous DB mutation-এর বদলে 202 + reconciliationJobId দিতে পারে; client job status poll করবে।
6. Existing PaymentService.markAsSuccess arbitrary helper ব্যবহার বন্ধ/সীমিত করুন।
7. Existing SubscriptionService.activateAsSystemOwner generic activation route-কে verified-payment guard ছাড়া চালানো যাবে না।
8. Existing payment failed/cancelled owner endpoints gateway evidence ছাড়া financial status update করতে পারবে না; safe decision workflow-এ migrate করুন।
9. Manual review/override exception লাগলে reason, evidence reference, confirmation এবং strict audit বাধ্যতামূলক; gateway evidence ছাড়া PAYMENT SUCCESS override নয়।
10. System Owner action-এর old/new state, actor, requestId, reason, related job ও safe provider evidence AuditLog-এ লিখুন।
11. Action retry history ও final result billing reconciliation job-এ রাখুন।
12. Existing tenant payment verify ও subscription user flow backwards-compatible রাখুন।

### Acceptance

- শুধু System Owner global endpoints ব্যবহার করতে পারে।
- অন্য Tenant-এর payment/subscription access IDOR দিয়ে পাওয়া যায় না।
- SUCCESS mark করার জন্য gateway evidence লাগে।
- Retry নতুন charge initiate করে না।
- Operator-এর প্রতিটি action reason, actor ও outcome সহ traceable।
- UI request সফল হওয়ার আগে record SUCCESS দেখায় না।

---

## Phase 7 — Module Access Diagnosis ও Repair Workflow

**লক্ষ্য:** Payment/Subscription সঠিক থাকা সত্ত্বেও Tenant কোনো paid module না পেলে মূল কারণ বের করে safe remediation দেওয়া।

### কাজ

1. Existing SubscriptionAccessService-কে effective access calculation-এর একমাত্র rule হিসেবে reuse করুন।
2. Tenant-এর current subscription, plan, current endDate, PlanFeature ও ModuleAccessConfig একত্রে diagnostic response তৈরি করুন।
3. প্রতিটি module-এর accessMode, entitlementKey, alwaysFree, subscription status, matching plan feature এবং final hasAccess/denialReason দেখান।
4. Route guard ও snapshot endpoint একই service/policy অনুসরণ করছে কি না test করুন।
5. Subscription ACTIVE কিন্তু endDate expired হলে expiry job/clock drift incident তৈরি করুন।
6. Subscription active কিন্তু plan feature অনুপস্থিত হলে কোন plan feature missing তা দেখান।
7. Module config inactive বা entitlementKey ভুল হলে System Owner-কে existing Module Access / Plan Feature configuration page-এ নিয়ে যান।
8. FREE module-এ access deny হলে config/policy incident তৈরি করুন।
9. Existing ModuleAccessService.updateAccessMode ব্যবহার করুন; duplicate direct update service বানাবেন না।
10. PlanFeature update existing planFeature module দিয়ে করতে হবে; tenant-specific access পাওয়ার জন্য global plan feature auto-add করা যাবে না।
11. Recheck endpoint কোনো manual override record তৈরি করবে না; derived access snapshot পুনরায় হিসাব করবে।
12. Cache থাকলে server/cache invalidation policy যোগ করুন; client-এ existing query invalidation ব্যবহার হবে।

### সংশ্লিষ্ট ফাইল

- server/src/modules/subscription/subscriptionAccess.service.ts
- server/src/modules/moduleAccess/moduleAccess.service.ts
- server/src/modules/moduleAccess/moduleAccess.repository.ts
- server/src/modules/planFeature/
- server/src/middlewares/subscription.middleware.ts
- server/src/modules/systemMonitoring/billing/

### Acceptance

- Tenant-specific effective access reason ব্যাখ্যা করা যায়।
- Free module ভুলভাবে blocked হলে detection হয়।
- Paid entitlement missing হলে কোন source record পরিবর্তন দরকার তা বোঝা যায়।
- Global config/plan change impact preview ছাড়া mutation হয় না।
- একই entitlement policy dashboard ও backend guard-এ ব্যবহৃত হয়।

---

## Phase 8 — System Monitoring API, Incidents ও Billing Dashboard Contract

**লক্ষ্য:** Existing monitoring control plane-এ billing domain যুক্ত করা।

### কাজ

1. Existing systemMonitoring.route/controller/service-এর সঙ্গে billing routes integrate করুন অথবা একই module-এ focused billing controller/service রাখুন।
2. সব নতুন global route-এ systemOwnerAccess ব্যবহার করুন।
3. Tenant ID, payment ID, subscription ID, job ID, status, date range ও pagination Zod validation করুন।
4. Overview aggregate bounded/indexed queries দিয়ে তৈরি করুন।
5. Payment detail endpoint gateway event + payment + subscription + reconciliation job chronology ফেরত দেবে।
6. Subscription diagnostics endpoint renewal chain ও effective module access ফেরত দেবে।
7. Reconciliation job list/detail endpoint attempts, lease, next retry, error category, actor, reason ও result ফেরত দেবে।
8. Existing MonitoringAlert-এ billing alertType, tenant reference, entity reference এবং severity যুক্ত করুন।
9. Existing alert scan loop-এ billing scanner যোগ করুন; প্রতিটি API hit-এ scan চালাবেন না।
10. Incident একই condition থাকলে openOrTouch; condition clear হলে resolved; নতুন occurrence হলে পুনরায় open।
11. Alert acknowledgement এবং reconciliation action আলাদা রাখুন। Acknowledge করলে financial issue resolve হয়ে গেছে ধরে নেওয়া যাবে না।
12. API response-এ raw gatewayResponse, token, appSecret, internal stack, database credentials বা sensitive payer data দেবেন না।
13. Filter/search এ page size cap, query index এবং query timeout বিবেচনা করুন।

### প্রস্তাবিত ফাইল

- server/src/modules/systemMonitoring/billing/billingMonitoring.controller.ts
- server/src/modules/systemMonitoring/billing/billingMonitoring.service.ts
- server/src/modules/systemMonitoring/billing/billingMonitoring.repository.ts
- server/src/modules/systemMonitoring/billing/billingMonitoring.interface.ts
- server/src/modules/systemMonitoring/billing/billingMonitoring.validation.ts
- server/src/modules/systemMonitoring/billing/adapters/payment.adapter.ts
- server/src/modules/systemMonitoring/billing/adapters/subscription.adapter.ts
- server/src/modules/systemMonitoring/billing/adapters/moduleAccess.adapter.ts
- server/src/modules/systemMonitoring/alerts/monitoringAlert.service.ts
- server/src/modules/systemMonitoring/alerts/monitoringAlert.model.ts
- server/src/modules/systemMonitoring/systemMonitoring.route.ts
- server/src/modules/systemMonitoring/systemMonitoring.controller.ts
- server/src/modules/systemMonitoring/systemMonitoring.service.ts

একই কাজের existing class/function থাকলে নতুন duplicate file তৈরি নয়; implementation-এর আগে বর্তমান folder structure মিলিয়ে নিতে হবে।

### Acceptance

- System Owner global scope-এ সব Tenant-এর billing incident দেখতে পারেন।
- Query-তে Tenant isolation ও relation validation আছে।
- Incident-এর সঙ্গে Payment/Subscription/Job detail link করা যায়।
- Alert acknowledge আর business recovery আলাদা।
- Dashboard API business record পরিবর্তন করে না; mutation কেবল explicit action endpoint-এ।

---

## Phase 9 — Subscription Expiry, Monitoring Alert ও Operational Visibility

**লক্ষ্য:** Subscription expiry এবং দীর্ঘ সময় Pending থাকা অবস্থার monitoring production-এ নির্ভরযোগ্য করা।

### কাজ

1. expireSubscriptions.job.ts-কে worker registry lifecycle-এর সঙ্গে integrate করুন।
2. Job run start/end, affected count, failure category ও last success timestamp observable করুন।
3. Bulk expiry update-এ current ACTIVE + endDate < now condition বজায় রাখুন।
4. Expiry update count ও per-tenant diagnostic query তৈরি করুন।
5. ACTIVE subscription endDate পার হওয়ার পরও ACTIVE থাকলে alert তৈরি করুন।
6. EXPIRED subscription স্বাভাবিক lifecycle event হতে পারে; grace/renewal expectation না থাকলে সব expired record incident হিসেবে গণ্য করবেন না।
7. Tenant-এর কোনো ACTIVE subscription নেই এবং pending renewal/payment আছে কি না আলাদা দেখান।
8. Gateway failure rate, stale pending, callback failure, activation delay ও reconciliation backlog-এর thresholds config/environment-driven করুন।
9. Alert deduplication key এবং retention policy তৈরি করুন।
10. Billing queue ও worker metrics existing System Monitoring worker/job adapter-এ যুক্ত করুন।

### Acceptance

- Expiry job run health দেখা যায়।
- Expired subscription এবং expiry job failure আলাদা করে বোঝা যায়।
- Alert threshold environment-configured।
- Incident পুনরাবৃত্ত হলে duplicate alert row তৈরি হয় না।

---

## Phase 10 — Security, Testing, Migration ও Production Rollout

### 10.1 Security

- System Owner global access: systemOwnerAccess; tenant context middleware বাধ্যতামূলক নয়।
- Tenant query path/query থেকে আসতে পারে, কিন্তু প্রতিটি Payment/Subscription relation service layer-এ verify করতে হবে।
- Tenant user-কে অন্য Tenant-এর ID দিয়ে diagnostics পড়তে দেওয়া যাবে না।
- Gateway credentials, token, authorization header, raw payload এবং secret কখনো API response/audit/log-এ নয়।
- Rate limit: gateway query, manual reconcile, job retry এবং operator mutation।
- Manual action-এ reason, idempotency key, request correlation ও audit অপরিহার্য।
- Concurrent mutation-এ row lock, conditional update, unique key ব্যবহার।
- Client-এর hidden button authorization নয়; backend প্রতিবার permission enforce করবে।

### 10.2 Required tests

**Payment**
- Valid bKash SUCCESS → Payment SUCCESS।
- Amount mismatch → SUCCESS নয়, incident।
- PaymentID mismatch → SUCCESS নয়।
- Duplicate trxID/transactionID → conflict/manual review।
- Temporary bKash timeout → Payment FAILED নয়; retry schedule।
- Definitive provider failure → policy অনুযায়ী FAILED/CANCELLED।
- একই callback একাধিকবার → একবার financial transition।

**Subscription**
- Payment SUCCESS + Pending Subscription → activation।
- Payment SUCCESS + activation job failure → Payment SUCCESS অক্ষত।
- একই activation job দুবার → duplicate side effect নেই।
- ReplacesSubscriptionId wrong tenant/status → activation block।
- Expired/CANCELLED subscription force activation blocked।
- Active endDate passed → expiry scanner/job alert।

**Module Access**
- FREE module access true।
- PAID + active plan entitlement → access true।
- PAID + missing entitlement → false + clear reason।
- Missing/disabled config → alert, no accidental grant।
- Diagnostic এবং route guard একই policy ব্যবহার করে।

**Operations & Security**
- System Owner global endpoint works without tenant header।
- Tenant Admin cannot call global billing endpoints।
- Cross-tenant payment/subscription ID access blocked।
- Manual retry duplicate idempotency key safe।
- Audit records actor, tenant, entity, action ও reason রাখে।
- Sensitive credentials response/log/audit-এ নেই।

### 10.3 Rollout order

1. Migration preflight ও backup/rollback strategy।
2. Data model + indexes migrate।
3. Gateway query adapter deploy।
4. Callback inbox এবং worker feature flag দিয়ে enable।
5. Payment/Subscription state machine migration ও integration test।
6. Reconciliation scanner প্রথমে observe-only mode-এ চালান।
7. Alert thresholds tune করুন।
8. Safe auto-retry enable করুন।
9. System Owner manual recovery endpoints/UI enable করুন।
10. Existing Payment/Subscription route এবং client checkout regression verify করুন।

**Observe-only stage** কেবল প্রথম rollout/tuning-এর জন্য। Final deliverable read-only থাকবে না; verified safe recovery actions এবং durable retry/repair workflow সক্রিয় থাকতে হবে।

---

## 8. গুরুত্বপূর্ণ implementation guardrails

1. Payment, Subscription, Module Access এবং Gateway আলাদা domain owner থাকবে।
2. Payment Gateway Event Inbox callback history; Billing Reconciliation Job processing/action history; MonitoringAlert incident status; AuditLog operator action—এই চারটির responsibility মিশিয়ে ফেলা যাবে না।
3. Existing Notification Outbox বা Background Job tables-কে payment queue হিসেবে পুনর্ব্যবহার করা যাবে না।
4. Billing Reconciliation Job existing SystemMonitoring adapter-এর মাধ্যমে observe হবে; Worker Monitoring-এর জন্য আরেকটি worker registry বানানো যাবে না।
5. bKash queryPayment এবং searchTransaction reuse করতে হবে; নতুন duplicate bKash HTTP client নয়।
6. Existing assertPaymentAmountMatches, Subscription lifecycle policy, SubscriptionAccessService ও ModuleAccessService reuse করতে হবে।
7. Gateway response normalize ও redact করতে হবে; raw payload client-এ পাঠানো যাবে না।
8. Payment SUCCESS update এবং Subscription activation দুইটি আলাদা durable step হবে; মাঝখানে crash হলেও recovery সম্ভব হতে হবে।
9. Payment SUCCESS, FAILED, CANCELLED বা REFUNDED status কোনো generic admin PATCH দিয়ে force করা যাবে না।
10. কোনো action-এর আগে preview/validation, পরে audit ও result history থাকতে হবে।
11. Tenant ID দিয়ে query করলেই access grant হবে না; backend owner policy এবং entity relation enforce করতে হবে।
12. Existing tenant checkout, payment result redirect, subscription renew ও plan-change flow ভাঙা যাবে না।

---

## 9. Final Definition of Done

- [ ] সব Payment status ও দীর্ঘ Pending/Processing state monitor হচ্ছে।
- [ ] bKash gateway token/initiate/execute/query failure category আলাদা দেখা যায়।
- [ ] Callback/webhook durable inbox-এ সংরক্ষিত; duplicate-safe।
- [ ] Gateway status server-side query দিয়ে পুনরায় যাচাই হয়।
- [ ] Payment ও Subscription mismatch incident auto-detect হয়।
- [ ] Payment SUCCESS commit হওয়ার পর Subscription activation পৃথক durable job-এ হয়।
- [ ] Activation failure হলেও Payment SUCCESS হারায় না।
- [ ] System Owner retry/reconcile/activation recovery চালাতে পারেন।
- [ ] Retry কোনো নতুন payment charge তৈরি করে না।
- [ ] Module entitlement একই authoritative service দিয়ে recheck হয়।
- [ ] Global Module Access/Plan Feature পরিবর্তন impact ও audit ছাড়া হয় না।
- [ ] Subscription expiry worker monitor ও recoverable।
- [ ] Billing incident Existing MonitoringAlert-এ দেখা যায়।
- [ ] Operator action Existing AuditLog-এ actor/reason/result-সহ থাকে।
- [ ] Cross-tenant access ও unauthorized recovery test pass।
- [ ] Migration, integration tests, worker restart recovery এবং production rollout যাচাই করা হয়েছে।

**এই plan-এর success criterion:** System Owner যেন কোনো Tenant-এর payment/subscription/module access সমস্যা শুধু দেখতে না পান—প্রথমে gateway ও database evidence যাচাই করে, তারপর safe, idempotent এবং fully-audited recovery action চালিয়ে Tenant-এর service ফিরিয়ে দিতে পারেন।
