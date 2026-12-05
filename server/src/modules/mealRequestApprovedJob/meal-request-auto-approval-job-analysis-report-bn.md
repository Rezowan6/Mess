# Meal Request Auto-Approval Job — Code Analysis Report

**Repository:** `Rezowan6/Mess`  
**Branch:** `main`  
**Analysis scope:** `mealRequestApprovedJob`, daily scheduler, approval worker, approval repository, Meal Entry generator, notification outbox/realtime flow এবং সংশ্লিষ্ট timezone logic  
**Requirement source:** `server/src/modules/mealRequestApprovedJob/meal-request-auto-approval-requirements-bn.md`  
**Analysis date:** 2026-12-05

> এই রিপোর্ট শুধু Auto-Approval Requirement অনুযায়ী তৈরি। কোনো source code পরিবর্তন করা হয়নি। Generation Job-এর implementation পুনরায় বিশ্লেষণ করা হয়নি। GitHub source review করা হয়েছে; এই review-তে test/build চালানো হয়নি।

---

## ১. Executive Summary

বর্তমান Approval Job-এ বেশ কিছু production-oriented ব্যবস্থা আছে: bounded batch, keyset pagination, job-item table, row lock, lease, retry, idempotency key, transactional Meal Entry creation এবং notification outbox।

তবে Requirement-এর সঙ্গে মিলিয়ে কয়েকটি গুরুত্বপূর্ণ সমস্যা পাওয়া গেছে।

**সবচেয়ে গুরুত্বপূর্ণ findings:**

1. **Magrib calculation server-এর local timezone-এর ওপর নির্ভর করছে।** `APP_TIMEZONE=Asia/Dhaka` থাকলেও Adhan calculation-এর জন্য তৈরি `new Date(year, month, day, 12)` Node process-এর local timezone ব্যবহার করে। UTC server-এ Magrib+5 ভুল সময়ে trigger হতে পারে।
2. **এক Tenant-এর একাধিক open Meal Session থাকলে শুধু সর্বনিম্ন ID-র Session-এর approval job তৈরি হয়।**
3. **Active Admin না থাকলে সেই Tenant-এর automatic approval job তৈরি করা হয় না।** Worker-এর batch processing-ও active Admin খোঁজে এবং না পেলে transaction rollback করে।
4. **Realtime Meal Request / Meal Entry / Planning update durable retry-এর আওতায় নেই।** Direct Socket.IO emission ব্যর্থ হলে শুধু log হয়; notification outbox-এর realtime event আলাদা করে শুধু Notification invalidation পাঠায়।
5. **`APPROVAL-JOBS.md`-এ পুরোনো generation+approval combined behavior বর্ণিত আছে**, যা বর্তমান code ও নতুন separation requirement-এর সঙ্গে সাংঘর্ষিক।

---

## ২. Findings — Bug / Issue List

### APV-01 — Magrib calculation Node server-এর local timezone-এর ওপর নির্ভরশীল

**Priority:** Critical — P0  
**File:** `server/src/jobs/mealRequest/mealRequest.time.ts`  
**Method:** `getMaghribTimeForDate()`

**সমস্যা**

বর্তমান code:

```ts
const appDate = appTime(date);
const prayerDate = new Date(
  appDate.year(),
  appDate.month(),
  appDate.date(),
  12,
);
```

`appTime()` Dhaka application timezone অনুযায়ী date/time বের করে। কিন্তু JavaScript-এর `new Date(year, month, day, hour)` constructor Node process-এর **local/system timezone** ব্যবহার করে। এরপর Adhan-এর `PrayerTimes` ওই `Date` নিয়ে Magrib time হিসাব করে।

`APP_TIMEZONE=Asia/Dhaka` সেট করলেই JavaScript Date constructor বা Adhan library-এর local timezone Asia/Dhaka হয়ে যায় না।

**বাস্তব প্রভাব**

- Server যদি UTC timezone-এ চলে, Adhan-এর returned prayer time UTC local wall-clock time অনুযায়ী তৈরি হতে পারে।
- এরপর `appTime(maghrib)` সেটিকে Dhaka timezone-এ convert করে; এতে calculated Magrib প্রায় ৬ ঘণ্টা পর্যন্ত সরে যেতে পারে।
- ফলে approval automation প্রকৃত Dhaka Magrib + ৫ মিনিটের বদলে অনেক দেরিতে trigger হতে পারে।
- Server local timezone, container timezone বা hosting environment বদলালে একই configuration-এ schedule বদলে যেতে পারে।

**সমাধান**

- Prayer-time calculation-কে host machine timezone থেকে সম্পূর্ণ independent করতে হবে।
- Adhan-এর date/time calculation-এর জন্য Asia/Dhaka calendar date এবং Dhaka timezone offset সঠিকভাবে ব্যবহার করতে হবে।
- শুধু `APP_TIMEZONE` string দিয়ে Day.js conversion করলেই Adhan-এর local Date behavior ঠিক হবে না।
- `TZ=UTC` এবং `TZ=Asia/Dhaka`—দুই environment-এ একই Dhaka date-এর Magrib result ও Magrib+5 UTC instant একই হয় কি না test করতে হবে।
- Known location/date-এর expected prayer time দিয়ে regression test যোগ করতে হবে।

**কেন জরুরি:** Approval automation-এর মূল trigger-টাই ভুল হতে পারে। Requirement-এর সবচেয়ে গুরুত্বপূর্ণ শর্ত—Dhaka Magrib+5—এটি সরাসরি প্রভাবিত করে।

---

### APV-02 — একাধিক Open Meal Session থাকলে শুধু একটি Session-এর approval job তৈরি হয়

**Priority:** High — P1  
**File:** `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`  
**Method:** `enqueueForDateRange()`

**সমস্যা**

Automatic approval job তৈরির SQL-এ:

```sql
s.id = (
  SELECT MIN(open_session.id)
  FROM meal_sessions open_session
  WHERE open_session.tenant_id = t.id
    AND open_session.status = 'open'
    AND open_session.deleted_at IS NULL
)
```

শর্ত আছে। এর ফলে একটি Tenant-এর সব open Meal Session-এর বদলে শুধু সর্বনিম্ন ID-র open Session নির্বাচন হয়।

**বাস্তব প্রভাব**

- একই Tenant-এ একাধিক open Meal Session থাকলে অন্য Session-গুলোর approval job তৈরি হবে না।
- অন্য Session-এর আজকের Pending Request auto-approve হবে না।
- `missing_admin_count` query-তেও একই minimum-session condition আছে; তাই গণনাটিও সব Session-এর পূর্ণ coverage দেখায় না।

**সমাধান**

- `enqueueForDateRange()`-এ Tenant-এর প্রতিটি eligible open Meal Session-এর জন্য আলাদা approval job তৈরি করতে হবে।
- `MIN(open_session.id)` দিয়ে Session নির্বাচন বাদ দিতে হবে।
- প্রতিটি job-এর idempotency key `tenantId + mealSessionId + targetDate` ভিত্তিক রাখতে হবে।
- Multi-session tenant test যোগ করতে হবে।

---

### APV-03 — Active Admin না থাকলে automatic approval সম্পূর্ণ বাদ পড়ে যায়

**Priority:** High — P1  
**File:** `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`  
**Methods:** `enqueueForDateRange()`, `processClaimedBatch()`

**সমস্যা — Job enqueue পর্যায়ে**

`enqueueForDateRange()` প্রথমে active Admin নেই এমন Tenant count করে। এরপর INSERT query-তে `EXISTS(active admin)` শর্ত দেয়। ফলে কোনো active Admin না থাকলে ঐ Tenant-এর জন্য automatic approval job তৈরি হয় না।

**সমস্যা — Worker পর্যায়ে**

`processClaimedBatch()`-এ request approve ও Meal Entry তৈরি করার পর:

```ts
const activeAdmin = await membershipRepository.findAnyActiveAdmin(
  job.tenantId,
  transaction,
);

if (!activeAdmin) {
  throw new Error(`No active admin found for tenant ${job.tenantId}.`);
}
```

করা হয়। Admin না থাকলে একই transaction rollback হয়। অর্থাৎ Request status, Meal Entry এবং notification outbox—সব rollback হয়ে যায়।

এখানে `job.initiatedBy` model-এ required এবং auto job enqueue-তেও active Admin ID বসানো হচ্ছে। তাই notification actor-এর system fallback বাস্তবে কার্যকর হওয়ার সুযোগ নেই।

**বাস্তব প্রভাব**

- Admin না থাকা Tenant-এর Pending Request কখনো auto-approve হবে না।
- Job না তৈরি হওয়ায় job progress/retry থেকেও সমস্যাটি সমাধান করা যাবে না।
- Job তৈরির পর Admin membership inactive/deleted হলে worker batch বারবার ব্যর্থ হতে পারে।
- Requirement-এ active Admin থাকা approval-এর পূর্বশর্ত নয়; তাই এটি অপ্রয়োজনীয় business dependency।

**সমাধান**

- Automatic job-এর জন্য Admin user-কে বাধ্যতামূলক actor না রেখে system actor strategy নির্ধারণ করতে হবে।
- `initiatedBy` ও notification actor-এর schema/policy এমন করতে হবে যাতে automated job Admin membership-এর ওপর নির্ভর না করে।
- `approvedBy`-তে system approval কীভাবে represent হবে তা existing audit/business policy অনুযায়ী নির্ধারণ করতে হবে।
- Admin অনুপস্থিত থাকলেও approval, Meal Entry এবং notification outbox transaction সম্পন্ন হয়—এমন test যোগ করতে হবে।

---

### APV-04 — Approval worker-এর realtime Meal Request / Meal Entry / Planning update retryable নয়

**Priority:** High — P1/P2  
**File:** `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`  
**Method:** `emitBatchUpdated()`, call site: `processClaimedBatch()`

**সমস্যা**

Approval transaction commit হওয়ার পরে `processClaimedBatch()` `emitBatchUpdated()` call করে। এই method সরাসরি তিনটি Socket.IO event পাঠায়:

- `MEAL_REQUEST` updated
- `MEAL_ENTRY` created
- `MEAL_PLANNING` updated

কিন্তু emission error হলে method শুধু log করে; কোনো durable retry record তৈরি করে না।

অন্যদিকে `mealNotificationOutbox.worker.ts`-এর realtime worker `emitMealNotificationInvalidations()` ব্যবহার করে, যা শুধু:

```ts
{
  resource: "notification",
  action: "updated",
  tenantId,
  mealSessionId
}
```

emit করে। এটি Meal Request, Meal Entry বা Planning invalidation-এর বিকল্প নয়।

**বাস্তব প্রভাব**

- Approval ও Meal Entry database-এ সফল হলেও realtime emission ব্যর্থ হলে client সঙ্গে সঙ্গে stale data দেখাতে পারে।
- Notification outbox-এর retry হলেও Meal Request/Meal Entry/Planning event পুনরায় পাঠানো হবে না।
- Client reconnect-এর পর refetch করলে data ঠিক হতে পারে, কিন্তু সেটি তাৎক্ষণিক realtime guarantee নয়।

**সমাধান**

- Approval transaction-এর মধ্যেই durable domain-realtime outbox event লিখতে হবে।
- Realtime worker event retry/lease/idempotency দিয়ে Meal Request, Meal Entry ও Planning invalidation পাঠাবে।
- Notification delivery এবং domain query invalidation-এর event responsibility আলাদা রাখতে হবে।
- Socket event failure ও worker restart-এর পর event retry হয়—এমন integration test যোগ করতে হবে।

**নোট:** Notification outbox-এর persistence/realtime/push pipeline আছে; সমস্যা হলো সেটি approval-এর তিনটি domain invalidation event-এর durable replacement নয়।

---

### APV-05 — `APPROVAL-JOBS.md` বর্তমান implementation ও Requirement-এর সঙ্গে সাংঘর্ষিক

**Priority:** Medium — P2, documentation/design mismatch  
**File:** `server/src/modules/mealRequestApprovedJob/APPROVAL-JOBS.md`  
**Section:** `Daily Maghrib automation`

**সমস্যা**

ডকুমেন্টে লেখা আছে:

> “Workers generate missing requests in bounded batches, create entries and approve those requests transactionally…”

এবং বলা হয়েছে preference-generation path current app date-এর pending request তৈরি করে; পুরোনো scheduled generator pending request approve করত।

কিন্তু বর্তমান scheduler code আলাদাভাবে:

- `mealRequestApprovalJobService.enqueueForDateRange()` দিয়ে Approval Job enqueue করে।
- `runMealRequestGeneration()` দিয়ে পরদিনের Generation Job enqueue করে।

বর্তমান Approval worker শুধু `mealRequestApprovalJobService.processOneBatch()` call করে। Approval service-এ Member Preference পড়ে request generation করার call নেই।

**বাস্তব প্রভাব**

- Developer/maintainer ভুলভাবে বুঝতে পারেন যে Approval worker request generate-ও করে।
- Generation ও Approval responsibility আলাদা রাখার Requirement ও deployment documentation-এর মধ্যে বিভ্রান্তি তৈরি হয়।
- Debugging-এর সময় কোন worker কোন কাজের দায়িত্বে, তা ভুল বোঝা হতে পারে।

**সমাধান**

- `APPROVAL-JOBS.md`-এর Daily Maghrib automation section বর্তমান বাস্তব flow অনুযায়ী update করতে হবে।
- স্পষ্টভাবে লিখতে হবে: Approval Job শুধু নির্দিষ্ট Target Date-এর আগে থেকে থাকা Pending Request approve করে; Generation Job আলাদা করে পরদিনের Request তৈরি করে।
- পুরোনো combined behavior-কে বর্তমান behavior হিসেবে বর্ণনা করা যাবে না।

**গুরুত্বপূর্ণ:** Code review-এ Approval worker-এর ভেতরে Preference পড়ে Request generate করার call পাওয়া যায়নি। এই finding মূলত stale documentation নিয়ে।

---

### APV-06 — Automatic approval-এর audit actor হিসেবে Admin-কে দেখানো হচ্ছে, System নয়

**Priority:** Medium — P2  
**Files:**

- `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`
- `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.interface.ts`
- `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.model.ts`

**Methods:** `enqueueForDateRange()`, `processClaimedBatch()`

**সমস্যা**

Auto job তৈরি করার সময় `initiated_by` হিসেবে active Admin-এর user ID বসানো হয়। এরপর approval-এর সময়:

```ts
managerId: job.initiatedBy;
```

দিয়ে `approvedBy` update করা হয়।

Notification event-এও `job.initiatedBy` থাকায়:

```ts
const notificationActorType = job.initiatedBy ? "user" : "system";
```

সব auto job-ই `"user"` actor হিসেবে গণ্য হয়। কারণ `initiatedBy` database/model-এ required।

**বাস্তব প্রভাব**

- System-এর automatic approval history-তে Admin নিজে approve করেছেন—এমন দেখাতে পারে।
- Audit/notification-এ manual action ও automated action আলাদা করে বোঝা যায় না।
- Admin পরিবর্তন হলে historical auto-approval actor-ও misleading হতে পারে।

**সমাধান**

- Automated approval এবং manual approval-এর actor identity আলাদা করতে হবে।
- System approval-এর জন্য explicit system actor/source field বা বিদ্যমান audit policy-সম্মত representation ব্যবহার করতে হবে।
- `approvedBy` field-এর existing foreign-key/business constraints যাচাই করে তারপর schema change নির্ধারণ করতে হবে।
- Manual approval-এ manager identity এবং auto approval-এ system identity—দুইটি আলাদা test থাকতে হবে।

**নোট:** Requirement সরাসরি audit actor format নির্ধারণ করেনি; তাই এটি functional blocker নয়, তবে production audit correctness-এর জন্য গুরুত্বপূর্ণ।

---

### APV-07 — Failure report-এ অনেক ক্ষেত্রে আসল error-এর বদলে generic message সংরক্ষিত হয়

**Priority:** Medium — P2  
**File:** `server/src/modules/mealRequestApprovedJob/mealRequestApprovalJob.service.ts`  
**Methods:** `recordMaterializationFailure()`, `recordBatchFailure()`, `getSafeError()`

**সমস্যা**

Retryable batch failure-এর জন্য `SAFE_RETRY_ERROR` ব্যবহার করা হয়:

```ts
const SAFE_RETRY_ERROR = "Approval batch failed and will be retried.";
```

`getSafeError()`-এ শুধু `ApiError`-এর 4xx message সংরক্ষিত হয়; অন্যান্য error-এর ক্ষেত্রে generic message ফেরত আসে।

Raw error logger-এ লেখা হলেও job progress-এর `lastError` ও failed item-এর `lastError`-এ অনেক সময় মূল database/validation failure reason থাকে না।

**বাস্তব প্রভাব**

- Dashboard/API progress দেখে কোন request বা কোন operation ব্যর্থ হয়েছে তা বোঝা কঠিন।
- Production debugging-এর জন্য logs খুঁজতে হয়।
- Requirement অনুযায়ী validation/business rule-এ আটকে যাওয়া Request যথাযথভাবে report করার ক্ষেত্রে job progress অপর্যাপ্ত হতে পারে।

**সমাধান**

- User-facing safe error এবং internal diagnostic error আলাদা রাখতে হবে।
- Failed item-এর সঙ্গে request ID, error category/code এবং sanitized diagnostic reference সংরক্ষণ করতে হবে।
- Sensitive SQL credentials বা private data progress response-এ প্রকাশ করা যাবে না।
- Validation/business failure ও transient infrastructure failure আলাদা করে retry policy নির্ধারণ করতে হবে।

---

## ৩. Requirement অনুযায়ী যেগুলো সঠিকভাবে Implemented দেখা গেছে

| Requirement                         | Source review result                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Magrib + ৫ মিনিট                    | `mealRequest.time.ts`-এ `MAGHRIB_DELAY_MINUTES = 5` এবং due check আছে; তবে APV-01 timezone bug আছে                 |
| Asia/Dhaka calendar                 | `appTime()` এবং scheduler `timezone: env.APP_TIMEZONE` ব্যবহার করে; তবে env value Asia/Dhaka enforce করা হয়নি     |
| আজকের Target Date                   | Scheduler `approvalDate = automationDate` করে এবং exact date range পাঠায়                                          |
| আগামীকালের Request approve না করা   | Daily job-এ `fromDate` ও `toDate` একই target date-এর start/end                                                     |
| অন্য date-এর request scope-এ না আনা | `getScopeWhere()` `fromDate` থাকলে `date BETWEEN fromDate AND toDate` ব্যবহার করে                                  |
| Tenant/session isolation            | Job scope-এ `tenantId` ও `mealSessionId`; request fetch/update-এ দুই scope-ই ব্যবহৃত                               |
| Already approved/terminal request   | Materialization ও batch fetch-এ `status = pending`; approval update-ও pending-only                                 |
| Zero pending request                | Empty materialization-এ `materializationComplete = true`; job drained হলে zero-count job complete হতে পারে         |
| Approval worker generation করে না   | `processOneBatch()` → materialize/claim/process flow-তে preference বা generation service call নেই                  |
| Meal Entry তৈরি                     | Approval transaction-এর মধ্যে `bulkCreateFromMealRequests()` call হয়                                              |
| Duplicate Meal Entry prevention     | `mealEntryGenerator` existing entry check, unique-conflict retry এবং DB unique index ব্যবহার করে                   |
| Approval + Meal Entry consistency   | Request status update, Meal Entry creation, notification outbox enqueue একই transaction-এ                          |
| Bounded batch/keyset                | `findPendingRequestIds()` ID cursor, `maxRequestId` ও configured batch size ব্যবহার করে                            |
| Concurrency control                 | Job row lock, item row lock, lock token, lease এবং pending-only status update আছে                                  |
| Retry/restart recovery              | Job/item retry state, exponential backoff, expired lease recovery এবং worker polling আছে                           |
| Missed-run catch-up                 | `getNextMealAutomationDate()` একবারে পরবর্তী missed date দেয়; scheduler successful enqueue-এর পর date advance করে |
| Notification persistence            | Approval transaction-এ notification outbox event enqueue হয়; worker পরে notification persist করে                  |
| Notification retry                  | Persistence/realtime/push-এর পৃথক status, lease ও retry আছে                                                        |

---

## ৪. Timezone ও Scheduler Flow — বিশেষ পর্যবেক্ষণ

বর্তমান scheduler flow:

1. `runSchedulerTick()` current instant থেকে `appTime(now).format("YYYY-MM-DD")` দিয়ে Dhaka/application calendar date বের করে।
2. `getNextMealAutomationDate()` last scheduled date থেকে পরবর্তী date নির্ধারণ করে।
3. `isMealAutomationDue()` ঐ date-এর Magrib+5 পার হয়েছে কি না যাচাই করে।
4. Approval job-এর জন্য `approvalDate = automationDate`।
5. Approval job enqueue করার সময় ঐ date-এর `startOf("day")` থেকে `endOf("day")` পর্যন্ত range পাঠায়।
6. Generation job আলাদাভাবে পরদিনের date পায়।
7. Approval ও Generation enqueue—দুটিই `Promise.allSettled()` দিয়ে আলাদা failure হিসেবে handle হয়।
8. দুই enqueue সফল হলে scheduler lock row-তে `lastScheduledDate` update হয়।

**যা ভালো:** Missed date থাকলে `getNextMealAutomationDate()` পরবর্তী একটি date দেয়; একই tick-এ সব missed date একসঙ্গে approve করে না। Approval job-এর date range-ও এক দিনের মধ্যে সীমিত থাকে।

**যা ঠিক করা জরুরি:**

- `getMaghribTimeForDate()`-এর host-local `Date` dependency দূর করতে হবে (APV-01)।
- `APP_TIMEZONE`-কে production-এ `Asia/Dhaka` হিসেবে enforce/validate করতে হবে, কারণ Requirement fixed Dhaka timezone চায়।
- একই date-এর scheduler calculation UTC ও Dhaka host environment-এ অভিন্ন ফল দেয়—এটি নিশ্চিত করতে হবে।
- `APP_LOCATION_LATITUDE`, `APP_LOCATION_LONGITUDE` এবং `MAGHRIB_CALCULATION_METHOD` সব worker replica-তে একই ও সঠিক configuration হতে হবে।

---

## ৫. Test Coverage Gap

`server/tests/mealRequest.scheduler.test.ts`-এ আছে:

- Magrib calculation ও ৫ মিনিট delay check
- Due check
- Scheduler lease logic
- Missed-date catch-up একবারে একটি date
- আজ/আগের date approve এবং future date reject helper
- Target date-এর আগের দিনের Magrib automation relation

`server/tests/mealRequestApprovalJob.progress.test.ts`-এ আছে:

- Empty job progress
- Discovery/retry অবস্থায় progress cap
- Partial batch progress
- Completed job 100%

`server/tests/mealEntry.generator.test.ts`-এ আছে:

- Bounded Meal Entry creation
- Existing entry skip
- Concurrent duplicate prevention
- Unique conflict retry
- Transaction pass-through ও failure behavior

তবে `server/tests` এবং `server/tests/integration`-এ বর্তমান review-তে dedicated Approval Job service/MySQL integration test পাওয়া যায়নি। বিশেষভাবে নিচের scenario test করা দরকার:

1. `TZ=UTC` বনাম `TZ=Asia/Dhaka`-এ একই Dhaka date-এর Magrib+5 UTC instant।
2. এক Tenant-এ একাধিক open Meal Session-এর জন্য পৃথক approval job।
3. Active Admin না থাকলেও job enqueue ও batch approval।
4. Admin membership job enqueue-এর পর inactive হলে approval কীভাবে চলবে।
5. শুধুমাত্র আজকের Pending Request approve; আগামীকালের Pending Request untouched।
6. Approved/cancelled/rejected request job materialization-এর আগে/পরে থাকলে skipped outcome।
7. Manual approval ও auto approval একই Request-এ concurrent হলে একটি approval ও একটি Meal Entry।
8. Worker crash/lease expiry-এর পর duplicate Meal Entry বা notification না হওয়া।
9. Approval transaction commit হলেও domain realtime emission fail করলে durable retry।
10. Empty target date-এ job complete ও zero counters।
11. বহু Request-এর ক্ষেত্রে batch size, keyset cursor এবং `maxRequestId` snapshot behavior।
12. Missed scheduler dates একবারে একটি করে enqueue হওয়া এবং duplicate tick-এ unique job বজায় থাকা।

**সমাধান:** Pure logic tests-এর পাশাপাশি MySQL-backed integration tests দরকার। বিশেষ করে timezone, unique index, row locks, transaction rollback এবং multiple worker behavior mock-only test দিয়ে পুরোপুরি যাচাই করা যায় না।

---

## ৬. Recommended Fix Order

| Order | Finding   | Recommended action                                                                    |
| ----: | --------- | ------------------------------------------------------------------------------------- |
|     1 | APV-01    | Adhan Magrib calculation host timezone-independent করা                                |
|     2 | APV-02    | প্রতিটি eligible open Meal Session-এর approval job enqueue                            |
|     3 | APV-03    | Active Admin dependency বাদ দিয়ে system actor strategy                               |
|     4 | APV-04    | Meal Request/Entry/Planning realtime invalidation durable outbox-এ আনা                |
|     5 | APV-05    | `APPROVAL-JOBS.md` বর্তমান Generation/Approval separation অনুযায়ী update             |
|     6 | APV-06    | Automated approval audit actor ও manual actor আলাদা করা                               |
|     7 | APV-07    | Failed item/job-এর diagnostic reporting উন্নত করা                                     |
|     8 | Test gaps | UTC, multi-session, no-admin, manual race, restart ও realtime retry integration tests |

---

## ৭. Final Verdict

**বর্তমান Auto-Approval implementation আংশিকভাবে Requirement-compliant; পুরোপুরি production-ready বলা যাচ্ছে না।**

সবচেয়ে বড় ঝুঁকি Magrib calculation-এ host local timezone dependency। Server UTC হলে `APP_TIMEZONE=Asia/Dhaka` থাকা সত্ত্বেও Magrib+5 schedule ভুল হতে পারে। এরপর একাধিক open Session-এর মধ্যে শুধু একটি Session job পায় এবং Active Admin না থাকলে Tenant-এর automation বাদ পড়ে—এই দুটি functional blocker।

ভালো দিক হলো Approval worker নিজে Request generate করে না; daily scheduler Approval ও Generation আলাদাভাবে enqueue করে। Approval service শুধু job-এর scoped date range-এর Pending Request materialize করে। Request approval, Meal Entry creation এবং notification outbox একই transaction-এ হওয়ায় database consistency-এর ভালো ভিত্তি আছে। Bounded batch, keyset cursor, row locks, leases, retry ও unique Meal Entry constraint-ও আছে।

পুরো Approval module rewrite করার সিদ্ধান্ত এই analysis থেকে আসে না। প্রথমে APV-01, APV-02 ও APV-03 targetedভাবে ঠিক করা এবং APV-04-এর realtime guarantee শক্ত করা উচিত। তারপর UTC/MySQL-backed integration tests দিয়ে requirement verify করতে হবে।

**Scope boundary:** এই রিপোর্ট এখানেই শেষ। Generation Job-এর code আবার বিশ্লেষণ করা হয়নি এবং কোনো code change করা হয়নি।
