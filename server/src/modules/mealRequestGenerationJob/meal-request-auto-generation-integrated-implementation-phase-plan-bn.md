# Meal Request Generation — Implementation Phase Plan

**Repository:** `Rezowan6/Mess`  
**Target branch:** `main`  
**Source documents:**

- `server/src/modules/mealRequestGenerationJob/meal-request-generation-requirements-bn.md`
- `meal-request-generation-job-analysis-report-bn.md`

**Plan status:** Planning only — no source code has been changed.

---

## Implementation Rules

1. একবারে শুধু একটি Phase implement হবে।
2. User স্পষ্টভাবে `start phase 1`, `start phase 2` ইত্যাদি বলার পরেই সংশ্লিষ্ট Phase শুরু হবে।
3. প্রতিটি Phase শুরু করার আগে সংশ্লিষ্ট source files এবং বর্তমান branch-এর code আবার verify করতে হবে।
4. Existing architecture, repository pattern, transaction, outbox, worker, scheduler, validation ও naming convention বজায় রাখতে হবে।
5. অপ্রয়োজনীয় refactor বা unrelated module পরিবর্তন করা যাবে না।
6. প্রতিটি Phase-এর scope-এর বাইরে কোনো পরবর্তী Phase-এর কাজ করা যাবে না।
7. Code নির্দেশনা দেওয়ার সময় exact file path, method name, এবং `ADD / REPLACE / UPDATE / DELETE` উল্লেখ করতে হবে। কোন existing code block-এর পরিবর্তে নতুন code বসবে তা স্পষ্টভাবে দেখাতে হবে।
8. প্রতিটি Phase শেষে সংশ্লিষ্ট build/test/verification command এবং expected behavior জানাতে হবে।
9. User নিজে code apply ও test করবেন। তাঁর result না পাওয়া পর্যন্ত পরবর্তী Phase শুরু হবে না।
10. কোনো database migration প্রয়োজন হলে migration-এর কারণ, backward compatibility, existing data এবং rollback strategy যাচাই না করে migration প্রস্তাব করা যাবে না।

---

## Phase 0 — Baseline & Implementation Pre-check

**Type:** Preparation only  
**Code change:** None

### কাজ

- Target branch ও working implementation পুনরায় verify করা।
- Generation Requirements এবং Analysis Report-এর সঙ্গে বর্তমান source মিলিয়ে দেখা।
- সংশ্লিষ্ট scheduler → handler → service → repository → database → outbox → realtime → Planning flow-এর dependencies চিহ্নিত করা।
- বিদ্যমান tests ও scripts যাচাই করা।
- Phase 1-এর আগে কোনো unreported blocker বা ইতোমধ্যে fix হয়ে যাওয়া issue আছে কি না যাচাই করা।

### Completion criteria

- Phase 1-এর exact file/method/code scope নিশ্চিত।
- কোনো code পরিবর্তন নয়।

---

## Phase 1 — GEN-01: Exact Runtime Timestamp & Lease Fix

<!-- # Status: COMPLETED -->

**Priority:** Critical  
**Main file:** `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.ts`  
**Method:** `processOneBatch()`

### কাজ

- Worker runtime-এর `now` যেন Dhaka দিনের শুরুতে truncate না হয়, তা নিশ্চিত করা।
- `availableAt` comparison, `lockedAt`, `lastHeartbeatAt` এবং `leaseExpiresAt`-এ exact current instant ব্যবহার নিশ্চিত করা।
- Target calendar date normalize করার existing `getAppDate(job.targetDate)` behavior অক্ষত রাখা।

### Verification

- Job enqueue হওয়ার পর একই দিনে worker job claim করতে পারে।
- Lease current time থেকে নির্ধারিত duration অনুযায়ী তৈরি হয়।
- Heartbeat ও lock timestamps exact runtime instant ধারণ করে।
- Target Date-এর calendar-day behavior অপরিবর্তিত থাকে।
- `npm run build` এবং বিদ্যমান test suite pass করে।

### Phase exit

User code apply করে test result নিশ্চিত করবেন।

---

## Phase 2 — GEN-02: Every Eligible Open Meal Session

<!-- # Status: COMPLETED -->

**Priority:** High  
**Main file:** `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.repository.ts`

### Methods

- `enqueueForDate()`
- `findEligiblePreferences()`

### কাজ

- একটি Tenant-এর সব eligible open Meal Session-এর জন্য আলাদা generation job enqueue নিশ্চিত করা।
- `MIN(open_session.id)`-এর কারণে অন্য open Session বাদ পড়া বন্ধ করা।
- Preference query-তে নির্দিষ্ট job-এর `tenantId` ও `mealSessionId` validate করা।
- Existing tenant/session/date unique job constraint এবং idempotency বজায় রাখা।

### Verification

- একটি Tenant-এ একাধিক open Session থাকলে প্রতিটির job তৈরি হয়।
- প্রতিটি job শুধু নিজের Session-এর preferences process করে।
- Closed/deleted Session process হয় না।
- Duplicate scheduler run duplicate job তৈরি করে না।
- Cross-tenant/session data leak হয় না।

### Phase exit

User multi-session scenario test করে result নিশ্চিত করবেন।

---

## Phase 3 — GEN-03: Canonical Target Date (`YYYY-MM-DD`)

<!-- # Status: COMPLETED -->

**Priority:** High  
**Files**

- `server/src/jobs/mealRequest/mealRequest.job.ts`
- `server/src/jobs/mealRequest/mealRequest.handler.ts`
- `server/src/modules/MealPreference/mealPreference.service.ts`
- `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.repository.ts`

### Methods

- `runSchedulerTick()`
- `runMealRequestGeneration()`
- `createAutoMealReq()`
- `enqueueForDate()`

### কাজ

- Target Date scheduler থেকে repository পর্যন্ত canonical `YYYY-MM-DD` string হিসেবে বহন করা।
- Raw SQL `DATE` / Sequelize `DATEONLY` column-এ date-only string bind করা।
- Date-only business value এবং UTC timestamp-এর ব্যবহার আলাদা রাখা।
- Request creation ও duplicate lookup-এ একই Target Date ব্যবহার নিশ্চিত করা।

### Verification

- UTC host timezone-এ Dhaka Target Date এক দিন আগে/পরে persist হয় না।
- MySQL `target_date` সঠিক `YYYY-MM-DD` রাখে।
- `calendarDate`, request date এবং job target date একই business day নির্দেশ করে।
- Duplicate prevention ও Planning date-range query সঠিক দিনের data পায়।

### Phase exit

User UTC + MySQL date persistence test result নিশ্চিত করবেন।

---

## Phase 4 — GEN-04: Generation Requires an Active Admin

**Priority:** High  
**Main file:** `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.ts`  
**Method:** `processOneBatch()`

**Related flow:** Active Admin validation, notification outbox, generation outbox, notification actor policy

### কাজ

- Active Admin থাকা বাধ্যতামূলক থাকবে।
- Active Admin না থাকলে eligible Meal Request generation বন্ধ থাকবে।
- System-generated notification-এর `actorId` হবে Active Admin-এর `userId`।
- `actorType: "system"` অপরিবর্তিত থাকবে।
- Existing notification recipient ও actor behavior অপরিবর্তিত রাখতে হবে।
- Transactional outbox-এর atomicity, idempotency ও retry behavior বজায় রাখতে হবে।
- Active Admin validation এবং notification failure-এর existing behavior অপ্রয়োজনীয়ভাবে পরিবর্তন করা যাবে না।

### Verification

- Active Admin থাকলে eligible request তৈরি হয়।
- Active Admin না থাকলে Generation Job সফলভাবে request তৈরি করতে পারে না।
- Notification-এর actor হিসেবে Active Admin-এর `userId` ব্যবহৃত হয়।
- Notification/outbox delivery failure-এর existing retry behavior অক্ষত থাকে।
- Retry-তে duplicate notification/event তৈরি হয় না।

### Phase exit

User Active Admin উপস্থিতি ও অনুপস্থিতি—দুই scenario test result নিশ্চিত করবেন।

## Phase 5 — GEN-05: Accurate Eligible Count & Progress Semantics

<!-- # Status: COMPLETED -->

**Main file:** `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.ts`  
**Method:** `processOneBatch()`

**Related files:** generation job repository, model/interface, progress API — source verification অনুযায়ী

### কাজ

- `totalEligiblePreferences`-কে প্রকৃত eligible total বা স্পষ্টভাবে defined snapshot/estimate হিসেবে পরিচালনা করা।
- `processedCount`, `createdCount`, `existingCount`, `skippedCount`, `failedCount`-এর অর্থ নির্দিষ্ট করা।
- `unprocessedSkippedCount`-এর ভুল হিসাব প্রতিরোধ করা।
- Preference processing চলাকালে eligibility পরিবর্তনের policy নির্ধারণ করা।
- Existing API response contract অপ্রয়োজনীয়ভাবে পরিবর্তন না করা।

### Verification

- Empty job-এর progress সঠিক।
- এক batch ও multi-batch progress সঠিক।
- Duplicate/invalid/existing preference counter সঠিক।
- Final processed/total count সঠিক।
- Retry ও resumed job-এ counter double-count হয় না।

### Phase exit

User progress/counter scenarios test result নিশ্চিত করবেন।

---

## Phase 6 — GEN-06: Remove Approval Legacy State Safely

**Files**

- `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.interface.ts`
- `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.model.ts`
- `server/src/database/migrations/20261115120000-add-durable-meal-automation.js`
- `server/src/modules/mealRequestGenerationJob/mealRequestGenerationJob.service.ts`

**Related references:** API response, progress/UI consumers, job history, migration data

### কাজ

- Generation lifecycle থেকে `APPROVING` legacy stage ও `approvedCount`-এর ব্যবহার সরানোর feasibility যাচাই।
- Existing database enum/data এবং deployed job history পরীক্ষা।
- Backward compatibility ও migration sequence নির্ধারণ।
- Approval Job-এর lifecycle Generation Job-এ ফিরিয়ে না আনা।
- পুরোনো rows safe handling নিশ্চিত না করে destructive migration করা যাবে না।

### Verification

- Existing job rows migration-এর পর readable থাকে।
- নতুন generation job-এ Approval state/count-এর dependency থাকে না।
- API/UI consumers break হয় না।
- Migration up/down ও existing data compatibility যাচাই হয়।

### Phase exit

Migration ও backward compatibility test result নিশ্চিত করবেন।

---

## Phase 7 — Generation Integration Test Coverage

**New/updated tests:** source structure যাচাই করে নির্ধারণ করতে হবে।  
**Existing tests**

- `server/tests/mealRequestGenerationJob.logic.test.ts`
- `server/tests/mealRequest.scheduler.test.ts`

### Required scenarios

1. Exact current timestamp এবং lease lifecycle।
2. একই Tenant-এর multiple open Meal Session।
3. UTC host timezone থেকে Dhaka `DATEONLY` MySQL persistence।
4. Active Admin অনুপস্থিত থাকলেও Generation Job চলবে না।
5. Notification/outbox failure এবং request persistence।
6. Large dataset, keyset cursor, batch completion ও accurate progress।
7. Generated `PENDING` request Planning query-তে সঠিক Target Date-এ দৃশ্যমান।
8. Worker crash/restart, retry এবং idempotency।
9. Tenant/session isolation এবং closed-session exclusion।
10. Generation worker approval বা Meal Entry তৈরি করে না।

### Verification

- Unit tests pass।
- MySQL-backed integration tests pass।
- UTC এবং `Asia/Dhaka` process timezone উভয় অবস্থায় date behavior pass।
- `npm run build` pass।
- `npm test` pass।
- Existing unrelated test/lint failures থাকলে আলাদা করে report করতে হবে; unrelated code modify করা যাবে না।

### Phase exit

সব required test result review করে Generation implementation completion নির্ধারণ করা হবে।

---

## Final Acceptance Checklist

- [ ] Dhaka calendar অনুযায়ী সঠিক পরদিনের Target Date।
- [ ] সব eligible Tenant ও open Meal Session process হয়।
- [ ] শুধু active/eligible member preference বিবেচিত হয়।
- [ ] Preference `ON` অনুযায়ী request তৈরি হয়।
- [ ] প্রতিটি generated request `PENDING` থাকে।
- [ ] Planning-এ সঠিক দিনের request দৃশ্যমান হয়।
- [ ] Duplicate request/job তৈরি হয় না।
- [ ] Batch, cursor, transaction, lease, retry ও recovery নিরাপদ।
- [ ] Admin থাকলে generation চলে।
- [ ] Notification/realtime failure request data নষ্ট করে না।
- [ ] Progress counters সঠিক।
- [ ] Generation worker কোনো approval বা Meal Entry operation করে না।
- [ ] Generation ও Approval lifecycle আলাদা থাকে।
- [ ] UTC + MySQL integration verification pass করে।

---

## How to Start

প্রতিটি Phase আলাদাভাবে শুরু হবে:

- `start phase 1`
- `start phase 2`
- `start phase 3`
- `start phase 4`
- `start phase 5`
- `start phase 6`
- `start phase 7`

**বর্তমান অবস্থা:** কোনো Phase implement করা হয়নি। `start phase 1` না বলা পর্যন্ত কোনো code change বা implementation শুরু হবে না।
