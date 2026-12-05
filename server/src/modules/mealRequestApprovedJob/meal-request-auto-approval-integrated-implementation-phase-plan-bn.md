# Meal Request Auto-Approval --- Integrated Implementation Phase Plan

**Repository:** `Rezowan6/Mess`\
**Branch reviewed in source report:** `main`\
**Module:** `server/src/modules/mealRequestApprovedJob`\
**Business timezone:** `Asia/Dhaka`\
**Plan date:** 2026-12-05

## 1. উদ্দেশ্য

এই পরিকল্পনা `meal-request-auto-approval-requirements-bn.md` এবং
`meal-request-auto-approval-job-analysis-report-bn.md` অনুসারে তৈরি।

লক্ষ্য হলো বিদ্যমান Auto-Approval architecture অক্ষুণ্ণ রেখে dependency অনুযায়ী
targeted, integrated implementation করা। পুরো module rewrite করা হবে না।
Generation Job-এর code এই কাজের scope-এর বাইরে থাকবে।

**এখন কোনো code implementation হবে না।** প্রতিটি Phase শুরু করতে
ব্যবহারকারীকে আলাদাভাবে `start phase N` বলতে হবে।

## 2. Integrated Implementation Strategy

Integrated approach-এ সম্পর্কিত পরিবর্তনগুলো dependency অনুযায়ী একসঙ্গে সম্পন্ন
হবে---যাতে scheduler, approval worker, database transaction,
outbox/realtime এবং audit behavior পরস্পরের সঙ্গে সামঞ্জস্যপূর্ণ থাকে।

- একবারে একটি Phase implement হবে।
- প্রতিটি Phase-এর আগে বর্তমান branch ও source code পুনরায় যাচাই করতে
  হবে।
- কোনো Phase-এর scope-এর বাইরে refactor বা unrelated file change করা
  যাবে না।
- Existing approval policy, Tenant/Meal Session isolation, bounded
  batch, keyset pagination, locking, lease, retry ও idempotency বজায়
  রাখতে হবে।
- Schema/migration পরিবর্তনের আগে existing data, foreign key,
  API/client consumer এবং rollback compatibility যাচাই করতে হবে।
- Phase শেষে exact changed files, methods, manual verification steps
  এবং test/build ফলাফল দিতে হবে।
- ব্যবহারকারী নিজে code apply/test করবেন; test result না পাওয়া পর্যন্ত
  পরবর্তী Phase শুরু হবে না।

## 3. Phase Overview

---

Phase Focus Findings Priority

---

Phase 0 Baseline verification সব Required
--- কোনো code change  
 নয়

Phase 1 Dhaka Magrib APV-01 Critical / P0
calculation ও  
 scheduler timezone  
 correctness

Phase 2 সব eligible open Meal APV-02 High / P1
Session-এর জন্য job  
 enqueue

Phase 3 Active Admin APV-03, APV-06 High / P1 +
dependency removal + Medium / P2
system actor  
 foundation

Phase 4 Approval domain APV-04 High / P1
realtime events-এর  
 durable outbox/retry

Phase 5 Approval Job failure APV-07 Medium / P2
diagnostics ও safe  
 error reporting

Phase 6 Approval/Generation APV-05 Medium / P2
responsibility  
 documentation  
 alignment

Phase 7 Integrated regression Test gaps Required
ও MySQL-backed test  
 coverage

---

---

## Phase 0 --- Baseline & Pre-Implementation Verification

**Mode:** Analysis only\
**Code changes:** None

### Verify

- Current branch, working tree এবং relevant source files।
- Scheduler → Magrib calculation → enqueue → approval worker → request
  materialization → transaction → Meal Entry → notification outbox →
  realtime flow।
- Existing migrations, indexes, foreign keys এবং
  model/interface/API/client consumers।
- Existing test scripts ও test coverage।
- Analysis Report-এর findings বর্তমান source-এ এখনও প্রযোজ্য কি না।

### Exit criteria

- Phase 1-এর exact current code block ও helper dependencies শনাক্ত।
- কোনো finding ইতোমধ্যে fixed থাকলে সেটি পুনরায় implement না করা।
- Phase 1-এর minimal file/method scope নিশ্চিত করা।

## Phase 1 --- APV-01: Host-Timezone-Independent Magrib Calculation

**Priority:** Critical / P0\
**Primary file:** `server/src/jobs/mealRequest/mealRequest.time.ts`\
**Primary method:** `getMaghribTimeForDate()`

### Implementation scope

- Adhan calculation-এ `new Date(year, month, day, ...)`-এর Node
  host-local timezone dependency দূর করা।
- Dhaka calendar date এবং project-এর configured prayer-time
  location/calculation method সঠিকভাবে ব্যবহার করা।
- Magrib result ও Magrib+5 UTC instant যেন `TZ=UTC` এবং
  `TZ=Asia/Dhaka`---দুই host environment-এ একই হয়।
- `APP_TIMEZONE` fixed business requirement `Asia/Dhaka` অনুযায়ী
  validate/enforce করার প্রয়োজন source/config দেখে নির্ধারণ।
- Existing scheduler due check ও missed-run catch-up behavior অক্ষুণ্ণ
  রাখা।

### Verification

- Known location/date-এর expected Magrib time।
- একই Dhaka date-এর result UTC ও Dhaka host timezone-এ identical।
- Magrib+5 boundary-এর আগে/ঠিক সময়ে/পরে due check।
- Existing scheduler tests, build এবং সংশ্লিষ্ট lint।

### Exit criteria

- Host timezone বদলালেও schedule time পরিবর্তন হবে না।
- Target Date ও missed-run behavior অপরিবর্তিত থাকবে।

## Phase 2 --- APV-02: Enqueue Every Eligible Open Meal Session

**Priority:** High / P1\
**Primary file:**
`server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`\
**Primary method:** `enqueueForDateRange()`

### Implementation scope

- Job enqueue SQL-এর `MIN(open_session.id)` single-session limitation
  সরানো।
- প্রতিটি eligible Tenant-এর প্রতিটি eligible open Meal Session-এর জন্য
  আলাদা job enqueue।
- `missing_admin_count` বা সংশ্লিষ্ট coverage query-তেও একই
  single-session limitation আছে কি না যাচাই করে consistent করা।
- Idempotency/unique identity `tenantId + mealSessionId + targetDate`
  scope-এ বজায় রাখা।
- Tenant, Session, date scope এবং closed/deleted session exclusion
  অপরিবর্তিত রাখা।

### Verification

- একটি Tenant-এ একাধিক open session থাকলে প্রতিটির জন্য একটি করে job।
- Duplicate scheduler tick-এ duplicate job নয়।
- Closed/deleted session এবং অন্য Tenant-এর session বাদ।
- Existing single-session behavior regression-free।

### Exit criteria

- সব eligible open session সঠিকভাবে cover হবে।

## Phase 3 — APV-03 + APV-06: Active Admin Dependency & Audit Semantics

**Priority:** APV-03 High / P1; APV-06 Medium / P2

**Primary files:**

- `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`
- `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.interface.ts`
- `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.model.ts`
- সংশ্লিষ্ট migration (source verification-এর পর নির্ধারণ)
- Approval/Meal Entry/audit-related types বা repository (শুধু প্রয়োজন হলে)

**Primary methods:**

- `enqueueForDateRange()`
- `processClaimedBatch()`

### Implementation scope

- Job enqueue ও worker processing-এ Active Admin বাধ্যতামূলক dependency বজায় রাখা।
- Tenant-এ Active Admin না থাকলে approval job enqueue বা approval processing সফল হবে না।
- Job enqueue-এর পরে Active Admin inactive/deleted হয়ে গেলে worker যেন approval না করে; বিদ্যমান validation ও retry/failure behavior বজায় রাখতে হবে।
- Automated approval-এর actor হিসেবে বিদ্যমান Active Admin identity ব্যবহার করতে হবে।
- `initiatedBy` required constraint, database nullability/FK এবং `approvedBy`-এর existing business constraint অক্ষুণ্ণ রাখতে হবে।
- Manual approval-এ manager/user identity অক্ষুণ্ণ রাখতে হবে।
- Automated approval-এর notification actor type `"system"` এবং actor identity বিদ্যমান Active Admin-এর user ID অনুযায়ী রাখতে হবে।
- Request status, Meal Entry ও notification outbox-এর existing transaction consistency বজায় রাখতে হবে।
- Audit identity, notification recipient, idempotency ও retry behavior অপ্রয়োজনীয়ভাবে পরিবর্তন করা যাবে না।
- Admin-independent system actor বা nullable actor implementation করা যাবে না।

### Verification

- Tenant-এ Active Admin আছে: job enqueue ও approval সফল।
- Tenant-এ Active Admin নেই: job enqueue/approval সফল হবে না।
- Job enqueue-এর পরে Active Admin inactive/deleted: worker approval করবে না।
- Manual approval actor user/manager হিসেবেই থাকবে।
- Automated approval actor হিসেবে Active Admin-এর user ID সংরক্ষিত হবে এবং notification actor type `"system"` থাকবে।
- Migration existing job rows ও FK ভাঙবে না।
- Request status, Meal Entry ও notification outbox-এর transaction consistency বজায় থাকবে।

### Exit criteria

- Approval automation Active Admin membership-এর ওপর নির্ভরশীল থাকবে।
- Active Admin ছাড়া automated approval চলবে না।
- Manual এবং automatic approval-এর audit identity সঠিক থাকবে।
- Existing database constraints, notification behavior ও transaction consistency অক্ষুণ্ণ থাকবে।

**Priority:** APV-03 High / P1; APV-06 Medium / P2

**Primary files:** -
`server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts` -
`server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.interface.ts` -
`server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.model.ts` -
সংশ্লিষ্ট migration (source verification-এর পর নির্ধারণ) - Approval/Meal
Entry/audit-related types বা repository (শুধু প্রয়োজন হলে)

**Primary methods:** - `enqueueForDateRange()` - `processClaimedBatch()`

### Implementation scope

- Job enqueue ও worker processing থেকে Active Admin বাধ্যতামূলক
  dependency সরানো।
- Automated approval-এর জন্য explicit system actor/source
  representation নির্ধারণ।
- `initiatedBy` required constraint, database nullability/FK এবং
  `approvedBy` existing business constraint যাচাই করে
  backward-compatible design।
- Manual approval-এ manager/user identity অক্ষুণ্ণ রাখা।
- Auto approval যেন Admin membership inactive/deleted হলেও চলতে পারে।
- Notification actor type-এ automated action সত্যিকার অর্থে `system`
  হিসেবে প্রকাশ করা।
- Request status, Meal Entry ও notification outbox-এর existing
  transaction consistency বজায় রাখা।

### Verification

- Tenant-এ Active Admin নেই: job enqueue এবং approval সফল।
- Job enqueue-এর পরে Admin inactive/deleted: worker approval থেমে
  থাকবে না।
- Manual approval actor user/manager হিসেবেই থাকবে।
- Auto approval actor system হিসেবে সংরক্ষিত হবে।
- Migration existing job rows ও FK ভাঙবে না।

### Exit criteria

- Approval automation কোনো Active Admin membership-এর ওপর নির্ভর করবে
  না।
- Manual এবং automatic approval audit identity আলাদা ও সঠিক হবে।

## Phase 4 --- APV-04: Durable Domain Realtime Outbox

**Priority:** High / P1\
**Primary file:**
`server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`\
**Primary method:** `emitBatchUpdated()`\
**Call site:** `processClaimedBatch()`

**Related files (current architecture যাচাই করে):** -
`server/src/modules/mealNotificationOutbox/` worker/repository/model
files - Existing realtime/outbox event types and migration - Relevant
socket event publisher/consumer

### Implementation scope

- Approval transaction commit-এর সঙ্গে durable domain-realtime event
  record enqueue।
- Meal Request, Meal Entry ও Meal Planning invalidation responsibility
  স্পষ্টভাবে cover করা।
- Notification invalidation event-কে domain invalidation-এর বিকল্প
  হিসেবে ব্যবহার না করা।
- Existing notification outbox pipeline অকারণে duplicate না করে
  reusable pattern থাকলে সেটি ব্যবহার।
- Event worker-এ bounded processing, lease, retry, idempotency এবং
  failure diagnostics।
- Socket.IO direct emission failure যেন durable retry path bypass না
  করে।
- Client-এর existing query invalidation/event contract অক্ষুণ্ণ রাখা।

### Verification

- Approval transaction rollback হলে domain event publishable হবে না।
- Transaction commit-এর পর socket failure হলে event retry হবে।
- Worker restart/lease expiry-তে duplicate harmful side effect হবে না।
- Meal Request, Meal Entry ও Planning client queries invalidate হবে।
- Notification pipeline ও domain event pipeline পরস্পরের event
  responsibility গুলিয়ে ফেলবে না।

### Exit criteria

- Database commit-এর পর realtime delivery failure হলেও durable retry
  থাকবে।

## Phase 5 --- APV-07: Actionable Failure Diagnostics

**Priority:** Medium / P2\
**Primary file:**
`server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`\
**Primary methods:** - `recordMaterializationFailure()` -
`recordBatchFailure()` - `getSafeError()`

### Implementation scope

- User/API-safe error এবং internal diagnostic error আলাদা করা।
- Failed job/item-এ sanitized error category/code এবং প্রাসঙ্গিক
  request/operation reference রাখা।
- Validation/business failure বনাম transient infrastructure failure
  আলাদা করা।
- Retryable failure-এর retry policy এবং terminal failure reporting
  স্পষ্ট করা।
- SQL credentials, secrets, private member data বা raw sensitive
  details API response-এ প্রকাশ না করা।
- Existing progress response contract backward-compatible রাখা।

### Verification

- Validation error ও transient DB/network error আলাদা category।
- Progress API-তে actionable safe diagnostic।
- Internal logs-এ trace করার মতো correlation/reference।
- Retry policy ভুলভাবে permanent business failure retry করবে না।

### Exit criteria

- Failed item/job-এর কারণ production debugging-এর জন্য যথেষ্ট স্পষ্ট হবে,
  sensitive data leak ছাড়া।

## Phase 6 --- APV-05: Approval/Generation Documentation Alignment

**Priority:** Medium / P2\
**Primary file:**
`server/src/modules/mealRequestApprovedJob/APPROVAL-JOBS.md`\
**Section:** `Daily Maghrib automation`

### Implementation scope

- Approval Job-এর responsibility: নির্দিষ্ট Target Date-এর existing
  eligible Pending Request approve করা।
- Generation Job-এর responsibility: আলাদা automation-এ পরবর্তী দিনের
  Request তৈরি করা।
- Approval worker Member Preference পড়ে Request generate করে না---এটি
  স্পষ্ট করা।
- Scheduler-এর পৃথক Approval ও Generation enqueue flow এবং তাদের পৃথক
  worker/job state বর্ণনা।
- Stale combined behavior statement সরানো/সংশোধন।

### Verification

- Documentation current scheduler/worker source-এর সঙ্গে মেলে।
- কোনো পুরোনো combined behavior-কে বর্তমান flow হিসেবে উপস্থাপন করা হবে
  না।

### Exit criteria

- নতুন developer documentation পড়ে Generation ও Approval-এর পৃথক দায়িত্ব
  সঠিকভাবে বুঝতে পারবেন।

## Phase 7 --- Integrated Regression & MySQL Test Coverage

**Priority:** Required\
**Existing test files identified in report:** -
`server/tests/mealRequest.scheduler.test.ts` -
`server/tests/mealRequestApprovalJob.progress.test.ts` -
`server/tests/mealEntry.generator.test.ts`

### Required test scenarios

1.  `TZ=UTC` এবং `TZ=Asia/Dhaka`-এ একই Dhaka date-এর Magrib+5 UTC
    instant identical।
2.  Magrib+5 due boundary এবং missed-date catch-up।
3.  One Tenant, multiple eligible open Meal Sessions → separate jobs।
4.  Duplicate scheduler tick → idempotent job creation।
5.  No Active Admin → enqueue ও approval সফল।
6.  Admin inactive after enqueue → approval সফল।
7.  System actor বনাম manual actor audit correctness।
8.  শুধুমাত্র আজকের Target Date-এর Pending Request approve; future date
    untouched।
9.  Already approved/cancelled/rejected/terminal request skip।
10. Manual approval ও auto approval concurrent → একবার approval,
    একটিমাত্র Meal Entry।
11. Worker crash/lease expiry/retry → duplicate Meal Entry/notification
    নয়।
12. Approval transaction rollback → status, Meal Entry ও outbox
    consistency।
13. Transaction commit + realtime failure → durable domain event retry।
14. Empty target date → successful zero-count completion।
15. Large dataset → bounded batch/keyset cursor/maxRequestId behavior।
16. Failed item diagnostics safe এবং actionable।
17. Tenant/Meal Session isolation এবং closed/deleted session exclusion।
18. Approval worker কোনো Preference/Generation operation call করে না।

### Test strategy

- Pure unit/logic tests।
- MySQL-backed integration tests: unique constraints, transaction
  rollback, row locks, concurrent workers, FK/migration behavior।
- UTC ও Asia/Dhaka host timezone test process।
- Full server build, targeted lint এবং relevant test suites।

### Exit criteria

- Requirement-এর acceptance criteria pass।
- Critical/High findings fixed and integration-tested।
- Existing approval/manual flow regression-free।
- Final implementation report-এ changed files, migrations, tests,
  limitations এবং deployment notes থাকবে।

---

## 4. Non-Negotiable Business Rules

- Approval worker নতুন Meal Request generate করবে না।
- Member Preference পড়ে Request তৈরি করবে না।
- শুধু নির্দিষ্ট Target Date-এর eligible Pending Request approve হবে।
- আগামীকালের Request আগেভাগে approve হবে না।
- Magrib+5-এর আগে স্বাভাবিক scheduled run-এ আজকের Request approve হবে
  না।
- অন্য Tenant/Meal Session-এর data process হবে না।
- Existing role permission ও manual approval policy অক্ষুণ্ণ থাকবে।
- Duplicate approval, Meal Entry বা notification তৈরি হবে না।
- Bounded batch, keyset pagination, locking, lease, retry ও
  idempotency বজায় থাকবে।
- Approval status ও Meal Entry consistency transaction-safe থাকবে।
- Generation Job-এর implementation এই plan-এর scope-এর বাইরে।

## 5. Execution Protocol

প্রতিটি Phase-এর জন্য:

1.  ব্যবহারকারী নির্দিষ্টভাবে `start phase N` বলবেন।
2.  প্রথমে বর্তমান source/branch পুনরায় যাচাই হবে।
3.  ওই Phase-এর exact files, methods এবং minimal code changes নির্ধারণ
    হবে।
4.  কোনো unrelated rewrite করা হবে না।
5.  Phase-এর শেষে exact verification commands/results জানানো হবে।
6.  ব্যবহারকারী apply ও test করে ফলাফল দেবেন।
7.  ফলাফল যাচাই না হওয়া পর্যন্ত পরবর্তী Phase শুরু হবে না।

**Current status:** Phase 0 pending. No implementation started.
