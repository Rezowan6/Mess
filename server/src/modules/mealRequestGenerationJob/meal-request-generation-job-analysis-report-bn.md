# Meal Request Generation Job — Code Analysis Report

**Repository:** `Rezowan6/Mess`  
**Branch:** `main`  
**Scope:** `server/src/modules/mealRequestGenerationJob` এবং generation-এর সঙ্গে সরাসরি যুক্ত scheduler, worker, preference, Meal Request ও notification flow  
**Requirement:** `server/src/modules/mealRequestGenerationJob/meal-request-generation-requirements-bn.md`  
**Analysis date:** 2026-12-05

> শুধু Generation Job বিশ্লেষণ করা হয়েছে। কোনো source code পরিবর্তন করা হয়নি। `mealRequestApprovedJob` বিশ্লেষণ করা হয়নি। এটি GitHub source review; test/build এখানে চালানো হয়নি।

## ১. Executive Summary

বর্তমান implementation-এ batch processing, transaction, unique constraint, tenant/session checks, retry এবং outbox-এর ভালো ভিত্তি আছে। তবে কিছু গুরুত্বপূর্ণ সমস্যা পাওয়া গেছে:

1. Worker current time-এর বদলে দিনের শুরু (midnight) ব্যবহার করছে। ফলে আজ enqueue হওয়া job আজ process নাও হতে পারে এবং lease শুরুতেই expired হতে পারে।
2. একটি Tenant-এর একাধিক open Meal Session থাকলে শুধু সর্বনিম্ন ID-র Session-এ generation job তৈরি/প্রসেস হচ্ছে।
3. Target Date `Date` object হিসেবে raw SQL-এর `DATE` column-এ পাঠানো হচ্ছে; UTC/Dhaka timezone conversion-এ এক দিন পিছিয়ে যাওয়ার ঝুঁকি আছে।
4. Active Admin না থাকলে notification actor lookup-এর কারণে request তৈরির transaction rollback হয়।
5. `totalEligiblePreferences` প্রকৃত eligible total নয়; progress/monitoring ভুল হতে পারে।

## ২. Findings — Bug / Issue List

### GEN-01 — Worker-এর `now` দিনের শুরুতে truncate হচ্ছে

**Priority:** Critical — P0/P1  
**File:** `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.ts`  
**Method:** `processOneBatch()`

**সমস্যা**

```ts
const now = getAppDate();
```

`getAppDate()` হলো `appTime(date).startOf("day").toDate()`। অর্থাৎ এটি current exact timestamp নয়; Dhaka calendar অনুযায়ী আজকের রাত ১২টার timestamp।

এই `now` ব্যবহার হচ্ছে:

- `findRunnableForUpdate()`-এ `availableAt <= now` যাচাই করতে।
- `lockedAt` ও `lastHeartbeatAt` সেট করতে।
- `leaseExpiresAt = now + lease duration` হিসাব করতে।

অন্যদিকে `enqueueForDate()`-এর SQL `available_at`-এ database `NOW()` বসায়, যা job তৈরির actual time।

**বাস্তব প্রভাব**

- আজকের midnight-এর পরে enqueue হওয়া job-এর `availableAt` আজকের midnight-এর পরে থাকবে। Worker-এর `availableAt <= now` false হবে; job আজ process নাও হতে পারে।
- Lease expiry আজকের midnight + কয়েক সেকেন্ডে সেট হবে, যা worker চলার সময়ের তুলনায় ইতোমধ্যে অতীত। ফলে job ownership অকার্যকর হতে পারে এবং অন্য worker একই job reclaim করতে পারে।

**সমাধান**

- Worker runtime clock-এর জন্য exact current instant ব্যবহার করতে হবে; day-start helper নয়।
- Calendar date normalize করার helper এবং current timestamp helper আলাদা রাখতে হবে।
- `availableAt`, `lockedAt`, `lastHeartbeatAt`, `leaseExpiresAt` exact timestamp দিয়ে হিসাব করতে হবে।
- Target Date normalize করার ক্ষেত্রে `getAppDate(job.targetDate)` রাখা যেতে পারে।

**কেন জরুরি:** Generation worker-এর মূল processing আটকে যাওয়ার সবচেয়ে সম্ভাব্য কারণগুলোর একটি।

### GEN-02 — একাধিক Open Meal Session থাকলে শুধু একটি Session generation পায়

**Priority:** High — P1  
**File:** `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.repository.ts`  
**Methods:** `enqueueForDate()`, `findEligiblePreferences()`

**সমস্যা**

দুই method-এর SQL-এই `s.id = (SELECT MIN(open_session.id) ...)` শর্ত আছে। অর্থাৎ Tenant-এর সব open Session নয়, শুধু সর্বনিম্ন ID-র open Session নির্বাচন হচ্ছে।

**বাস্তব প্রভাব**

- একই Tenant-এ একাধিক open Meal Session থাকলে অন্য Session-এর generation job তৈরি হবে না।
- অন্য Session-এর জন্য job থাকলেও `findEligiblePreferences()` সেই Session-কে eligible হিসেবে পাবে না।
- Requirement অনুযায়ী প্রতিটি Tenant + Meal Session আলাদা scope-এ process হওয়ার কথা; বর্তমান query তা পূরণ করে না।

**সমাধান**

- `enqueueForDate()`-এ সব eligible open Session-এর জন্য job তৈরি করতে হবে; `MIN(id)` দিয়ে একটি Session বেছে নেওয়া যাবে না।
- `findEligiblePreferences()`-এ job-এর নির্দিষ্ট `tenantId` ও `mealSessionId`-এর Session open/valid কি না শুধু সেটি যাচাই করতে হবে।
- প্রতিটি Session-এর job আলাদা ও idempotent রাখতে হবে।

### GEN-03 — Target Date raw SQL-এ `Date` object হিসেবে পাঠানো হচ্ছে

**Priority:** High — P1, timezone risk  
**Files:**

- `server/src/jobs/mealRequest/mealRequest.job.ts`
- `server/src/jobs/mealRequest/mealRequest.handler.ts`
- `server/src/modules/MealPreference/mealPreference.service.ts`
- `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.repository.ts`

**Methods:** `runSchedulerTick()`, `runMealRequestGeneration()`, `createAutoMealReq()`, `enqueueForDate()`

**সমস্যা**

Scheduler Dhaka calendar অনুযায়ী পরদিনের `generationDate` তৈরি করে, তারপর `appTime(generationDate).startOf("day").toDate()` পাঠায়। `enqueueForDate(targetDate: Date)` raw SQL replacement-এ সরাসরি Date object bind করে, অথচ database column `target_date` হলো `DATEONLY`।

Dhaka midnight-এর Date instant UTC-তে আগের দিনের সন্ধ্যা (18:00 UTC) হতে পারে। Driver/SQL timezone serialization-এর ওপর নির্ভর করে `DATE` column-এ আগের দিনের date persist হওয়ার ঝুঁকি থাকে।

**বাস্তব প্রভাব**

Dhaka অনুযায়ী ৫ ডিসেম্বর Target Date হলেও UTC serialization/DB handling ভুল হলে `target_date` ৪ ডিসেম্বর সংরক্ষিত হতে পারে। ফলে ভুল দিনের request generate হওয়া বা duplicate prevention-এ সমস্যা হতে পারে।

**সমাধান**

- Target Date-কে শুরু থেকে শেষ পর্যন্ত canonical `YYYY-MM-DD` string হিসেবে বহন করতে হবে।
- Scheduler থেকে generation handler/service/repository পর্যন্ত date-only string পাঠাতে হবে।
- Raw SQL-এ `DATEONLY`-এর জন্য date-only string bind করতে হবে; timestamp Date object নয়।
- UTC server ও Dhaka calendar date ব্যবহার করে MySQL integration test করতে হবে।

**নোট:** এটি source code থেকে চিহ্নিত timezone risk; MySQL driver/session timezone-এ integration test করে নিশ্চিত করতে হবে।

### GEN-04 — Active Admin না থাকলে notification setup-এর কারণে generation rollback হয়

**Priority:** High — P1  
**File:** `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.ts`  
**Method:** `processOneBatch()`

**সমস্যা**

নতুন request তৈরি হওয়ার পর একই transaction-এর মধ্যে `membershipRepository.findAnyActiveAdmin()` দিয়ে active admin খোঁজা হয়। Admin না পেলে error throw করা হয়। Notification outbox এবং generation outbox-ও একই transaction-এর মধ্যে তৈরি হয়।

**বাস্তব প্রভাব**

Tenant-এ active Admin না থাকলে request insert হওয়ার পরও error throw হবে এবং পুরো transaction rollback হবে। অর্থাৎ preference eligible হলেও Meal Request তৈরি হবে না। Notification outbox insert-এ database error হলেও request transaction rollback হতে পারে।

**সমাধান**

- Request generation যেন active Admin-এর উপস্থিতির ওপর নির্ভরশীল না হয়, সেই actor strategy নির্ধারণ করতে হবে।
- System-generated notification-এর জন্য স্থায়ী system actor/nullable actor policy বা নিরাপদ fallback রাখতে হবে।
- Notification delivery failure-কে request persistence থেকে আলাদা failure domain হিসেবে পরিচালনা করতে হবে।
- Transactional outbox ব্যবহার করলে request + outbox persistence-এর atomicity বজায় রেখে notification delivery আলাদা retry করতে হবে।

**গুরুত্বপূর্ণ পার্থক্য:** Notification worker-এর পরবর্তী delivery failure outbox retry করে; সেই delivery failure committed request rollback করে না। এই finding generation transaction-এর ভেতরে Admin lookup ও outbox enqueue failure-এর কারণে request rollback হওয়ার ঝুঁকি নিয়ে।

### GEN-05 — `totalEligiblePreferences` প্রকৃত eligible preference total নয়

**Priority:** Medium — P2  
**File:** `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.ts`  
**Method:** `processOneBatch()`

**সমস্যা**

```ts
const processedCount = job.processedCount + preferences.length;

const totalEligiblePreferences = Math.max(
  job.totalEligiblePreferences,
  processedCount,
);
```

এখানে প্রকৃত eligible preference count আলাদাভাবে গণনা করা হচ্ছে না। প্রতিটি batch-এর processed count-ই total হিসেবে বসছে।

**বাস্তব প্রভাব**

- `totalEligiblePreferences` প্রকৃত total না হয়ে processed count-এর সমান বা কাছাকাছি থাকবে।
- Progress UI/monitoring-এ total ও percentage ভুল দেখাতে পারে।
- `unprocessedSkippedCount`-এর হিসাবও প্রকৃত eligible total-এর ওপর নির্ভরযোগ্য নয়।

**সমাধান**

- Job enqueue বা processing শুরুতে eligible preference count নির্ভরযোগ্যভাবে নির্ধারণ করতে হবে; অথবা total unknown/estimated হিসেবে প্রকাশ করতে হবে।
- `processedCount`, `createdCount`, `existingCount`, `skippedCount`, `failedCount`-এর অর্থ নির্দিষ্ট করতে হবে।
- Processing চলাকালে preference eligibility বদলালে snapshot নাকি live count—সেটি নির্ধারণ করতে হবে।

### GEN-06 — Generation Job model-এ Approval-এর legacy state রয়ে গেছে

**Priority:** Medium — P2, design debt  
**Files:**

- `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.interface.ts`
- `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.model.ts`
- `server/src/database/migrations/20261115120000-add-durable-meal-automation.js`
- `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.ts`

**সমস্যা**

Generation Job interface/model-এ এখনো `APPROVING` stage ও `approvedCount` আছে। Durable automation migration পুরোনো completed generation job-কে `stage = 'approving'` করে pending অবস্থায় ফেরত আনে। বর্তমান `processOneBatch()` আবার batch update-এ stage `GENERATING` করে এবং `approvedCount` শূন্য রাখে।

**বাস্তব প্রভাব**

- Generation job schema-তে Approval-এর legacy ধারণা রয়ে গেছে।
- Job history/monitoring stage দেখে ভুল বোঝার সম্ভাবনা থাকে।
- Generation ও Approval-এর দায়িত্ব আলাদা রাখার Requirement-এর সঙ্গে model design পুরোপুরি পরিষ্কার নয়।

**সমাধান**

- Generation job-এর stage/state শুধু generation lifecycle-এ সীমিত করতে হবে।
- `approvedCount` সরানোর পরিকল্পনা migration/data compatibility যাচাই করে করতে হবে।
- পুরোনো `approving` row কীভাবে handle হবে, তা Approval Job-এর পৃথক analysis-এ নির্ধারণ করতে হবে।

## ৩. Requirement অনুযায়ী যেগুলো সঠিকভাবে Implemented দেখা গেছে

| Requirement               | Source review result                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------- |
| Active Tenant             | `enqueueForDate()`-এ active ও not-deleted Tenant filter আছে                                  |
| Active preference         | `findEligiblePreferences()`-এ `is_active = 1`, `deleted_at IS NULL`                          |
| Active user/membership    | user ও tenant membership active checks আছে                                                   |
| Open Session              | open status check আছে; কিন্তু GEN-02 অনুযায়ী শুধু minimum ID Session                        |
| Preference values         | `buildAutoMealRequestBatch()` preference values request-এ বসায়                              |
| Pending status            | নতুন request-এর status `pending`                                                             |
| Duplicate prevention      | existing request check ও DB unique indexes আছে                                               |
| Batch processing          | `lastPreferenceId` keyset cursor ও configured batch size আছে                                 |
| Transaction               | request, job progress ও outbox writes transaction-এর মধ্যে                                   |
| Retry/recovery            | job status, lease, attempts, backoff ও failed-job retry আছে                                  |
| Tenant/session isolation  | processing query-তে tenant/session ID ব্যবহৃত                                                |
| No approval in generation | বর্তমান `processOneBatch()`-এ approval বা Meal Entry create operation নেই; `approvedCount` 0 |
| Realtime invalidation     | generation outbox থেকে Planning/Meal Request invalidation relay-এর ব্যবস্থা আছে              |

**নোট:** `findEligiblePreferences()`-এ `MIN(open_session.id)` থাকার কারণে “open Session check” আছে, কিন্তু “প্রতিটি open Session” Requirement পূরণ হচ্ছে না।

## ৪. Planning-এ Request দৃশ্যমান হওয়ার Flow

1. `mealRequestGenerationJob.service.ts` — `MealRequest` insert করে।
2. একই transaction-এ notification outbox ও generation outbox record তৈরি করে।
3. `mealRequestRealtimeRelay.worker.ts` — generation outbox event থেকে Planning ও Meal Request invalidation emit করে।
4. `mealRequest.repository.ts` — Planning summary/member query-তে target date-এর `PENDING` request পড়ে।

`getRangeTime()` `appTime()` ব্যবহার করে Dhaka calendar day-এর start/end তৈরি করে। তাই Planning query timezone-aware। তবে GEN-03 অনুযায়ী database-এ ভুল `calendarDate`/`date` persist হলে Planning-এ সঠিক দিনের request দেখা যাবে না।

## ৫. Test Coverage Gap

`server/tests/mealRequestGenerationJob.logic.test.ts`-এ pure logic test আছে:

- Batch request creation
- Duplicate preference handling
- Existing request filtering
- Unique conflict detection
- Retry delay

`server/tests/mealRequest.scheduler.test.ts`-এ Maghrib + 5 মিনিট, scheduler catch-up ও timezone helper test আছে।

কিন্তু নিচের generation integration scenario-গুলোর dedicated test দৃশ্যমান হয়নি:

1. `processOneBatch()`-এ exact current timestamp ও lease handling।
2. এক Tenant-এ একাধিক open Meal Session generation।
3. UTC server থেকে Dhaka `target_date` raw SQL insert।
4. Active Admin না থাকলেও request generation outcome।
5. Notification outbox failure বনাম request transaction behavior।
6. বড় dataset-এ cursor/batch completion ও progress count।
7. Generated Pending Request Planning query-তে একই Dhaka target date-এ পাওয়া।

**সমাধান:** এই scenario-গুলোর database-backed integration test যোগ করতে হবে। Pure logic unit test দিয়ে SQL, transaction, MySQL DATEONLY এবং worker lifecycle bug ধরা সম্ভব নয়।

## ৬. Recommended Fix Order

| Order | Finding   | Recommended action                                                       |
| ----: | --------- | ------------------------------------------------------------------------ |
|     1 | GEN-01    | `processOneBatch()`-এ exact current instant ব্যবহার                      |
|     2 | GEN-02    | সব eligible open Meal Session-এর জন্য job enqueue ও preference selection |
|     3 | GEN-03    | Target Date end-to-end `YYYY-MM-DD` string করা                           |
|     4 | GEN-04    | Active Admin/notification setup যেন request generation block না করে      |
|     5 | GEN-05    | প্রকৃত total eligible count ও progress semantics ঠিক করা                 |
|     6 | GEN-06    | Generation job থেকে Approval legacy state ধাপে ধাপে আলাদা করা            |
|     7 | Test gaps | UTC + MySQL + multi-session + notification failure integration tests     |

## ৭. Final Verdict

**বর্তমান Generation implementation পুরোপুরি Requirement-compliant নয়।**

সবচেয়ে বড় functional blocker হলো `processOneBatch()`-এ `getAppDate()` ব্যবহার করে runtime clock midnight-এ truncate করা। এর কারণে job availability check ও lease calculation ভুল হচ্ছে। দ্বিতীয় বড় blocker হলো `MIN(open_session.id)`-এর কারণে একই Tenant-এর অন্য open Meal Session বাদ পড়া। এর সঙ্গে raw SQL-এ `Date` object পাঠানোর timezone risk যুক্ত হয়েছে।

ভালো দিক হলো বর্তমান generation service-এ নতুন request-এর status `PENDING`; service-এর বর্তমান processing path কোনো request approve বা Meal Entry create করছে না। Batch, unique constraint, transaction, retry ও outbox architecture-এর ভিত্তিও আছে। পুরো module rewrite দরকার—এমন সিদ্ধান্ত এই analysis থেকে আসে না। উপরের targeted সমস্যাগুলো ঠিক করে integration test দিয়ে verify করাই উপযুক্ত।

**Scope boundary:** এই রিপোর্ট এখানেই শেষ। `mealRequestApprovedJob` বা auto-approval implementation বিশ্লেষণ করা হয়নি; সেটি শুরু করার আগে ব্যবহারকারীর অনুমতি প্রয়োজন।
