# AGENTS.md — Server Engineering Rules

**Project:** Multi-Tenant SaaS Mess Management System  
**Stack:** Node.js, TypeScript, Express, MySQL, Sequelize, Socket.IO

## 1. Core Rules

- Existing architecture, code patterns ও business logic অনুসরণ করুন।
- Strict TypeScript, ESM ও production-ready standards বজায় রাখুন।
- অপ্রয়োজনীয় module, dependency, abstraction বা refactoring করবেন না।
- Existing API, functionality ও business rules অক্ষত রাখুন।
- Security, tenant isolation, scalability ও maintainability নিশ্চিত করুন।

## 2. Token-Efficient Workflow

Token ও context usage কমাতে:

- প্রথমে `AGENTS.md`, প্রয়োজন হলে `PLAN.md` এবং সংশ্লিষ্ট module দেখুন।
- পুরো repository বা সব ফাইল পড়বেন না।
- `rg`, search ও symbol reference দিয়ে প্রয়োজনীয় code খুঁজুন।
- শুধু সংশ্লিষ্ট function, class, type ও dependency পড়ুন।
- বড় ফাইলের অপ্রয়োজনীয় অংশ output করবেন না।
- আগে পড়া ও অপরিবর্তিত ফাইল অকারণে পুনরায় পড়বেন না।
- Existing implementation, callers, routes, tests ও related dependencies যতটুকু প্রয়োজন ততটুকু যাচাই করুন।
- Repository-তে নেই এমন implementation বা architecture অনুমান করবেন না।
- কাজ শুরুর আগে সংক্ষেপে বর্তমান flow, সমস্যা ও প্রয়োজনীয় পরিবর্তন নির্ধারণ করুন।

**Rule:** Minimum file reading, minimum code changes, maximum correctness.

## 3. Architecture

Existing module architecture অনুসরণ করুন:

- **Route:** Endpoint ও middleware।
- **Controller:** Request/response।
- **Service:** Business logic ও transactions।
- **Repository:** Database queries।
- **Model:** Sequelize schema ও associations।
- **Validation:** Zod input validation।

Controller-এ business logic বা direct database query রাখবেন না। Existing reusable service, repository ও utility আগে খুঁজুন।

## 4. Security & Multi-Tenancy

- Authenticated context থেকে user ও tenant নির্ধারণ করুন।
- Client-provided `tenantId` বা `userId` বিশ্বাস করবেন না।
- প্রয়োজন অনুযায়ী প্রতিটি query-তে tenant ও meal-session scope নিশ্চিত করুন।
- Existing authentication, RBAC ও permission middleware reuse করুন।
- Cross-tenant access, IDOR ও unauthorized access প্রতিরোধ করুন।
- Sensitive data response বা log-এ প্রকাশ করবেন না।

## 5. Database & Transactions

- Existing Sequelize ও BaseRepository pattern অনুসরণ করুন।
- Schema change হলে migration তৈরি করুন।
- প্রয়োজন অনুযায়ী transaction, row lock, unique constraint ও index ব্যবহার করুন।
- Duplicate ও concurrent operation প্রতিরোধ করুন।
- N+1 query এবং অপ্রয়োজনীয় database request এড়িয়ে চলুন।
- Transaction-এর মধ্যে external API, notification বা Socket.IO event পাঠাবেন না।
- Commit-এর পরে event পাঠান অথবা existing outbox ব্যবহার করুন।

## 6. MealFlow & Background Jobs

- বড় dataset একবারে memory-তে load করবেন না।
- Batch processing, keyset pagination ও bounded concurrency ব্যবহার করুন।
- Durable, database-backed job architecture অনুসরণ করুন।
- Job অবশ্যই idempotent ও tenant/session-aware হতে হবে।
- Retry, lease expiration, worker crash ও restart recovery নিশ্চিত করুন।
- Duplicate job ও meal request প্রতিরোধ করুন।
- Failed job recovery এবং safe completion নিশ্চিত করুন।
- Existing cutoff, preference ও approval rules পরিবর্তন করবেন না।

### Meal Automation Rules

- `APP_TIMEZONE` অনুযায়ী প্রতিদিন Maghrib + ৫ মিনিটে automation চলবে।
- একই trigger-এ দুটি কাজ হবে:
  1. বর্তমান দিনের eligible meal request auto-approve।
  2. পরবর্তী দিনের meal request generate।
- উদাহরণ: ১৬ নভেম্বর trigger → ১৬ তারিখ approve + ১৭ তারিখ generate।
- পরবর্তী দিনের generation-এর জন্য পরবর্তী দিনের Maghrib পর্যন্ত অপেক্ষা করা যাবে না।
- Breakfast, Lunch, Dinner ও Guest Meal-এর existing rules বজায় রাখতে হবে।
- Eligible member না থাকলেও job নিরাপদে complete হতে হবে।

## 7. Notification & Realtime

- Existing notification service, outbox ও Socket.IO architecture reuse করুন।
- Private notification শুধু নির্দিষ্ট recipient-কে পাঠান।
- Tenant ও meal-session অনুযায়ী event isolation নিশ্চিত করুন।
- Database commit-এর আগে success event পাঠাবেন না।
- Notification delivery retry-safe ও duplicate-resistant হতে হবে।

## 8. Error Handling & Logging

- Existing `ApiError`, `asyncHandler` ও logger ব্যবহার করুন।
- Zod validation ও meaningful error response নিশ্চিত করুন।
- Unexpected error global error handler-এ পাঠান।
- Error silently ignore করবেন না।
- Secret, token ও sensitive data log করবেন না।

## 9. Testing & Verification

পরিবর্তনের পরে প্রয়োজন অনুযায়ী:

- Relevant unit/integration tests চালান।
- TypeScript/build ও lint check চালান।
- Tenant isolation, transaction, duplicate ও concurrency যাচাই করুন।
- Background job retry ও recovery পরীক্ষা করুন।
- `git diff --check` চালান।
- Migration execute না করলে migration success দাবি করবেন না।
- চালানো হয়নি এমন test বা check সফল হয়েছে বলে জানাবেন না।

## 10. Implementation Discipline

1. Existing flow ও relevant dependencies বুঝুন।
2. Root cause শনাক্ত করুন।
3. সর্বনিম্ন প্রয়োজনীয় code পরিবর্তন করুন।
4. Existing API contract ও business rules বজায় রাখুন।
5. Relevant tests ও checks চালান।
6. Final diff review করুন।

Unrelated module refactor, duplicate implementation বা unnecessary file creation করবেন না।

শেষে সংক্ষেপে জানান:

- Changed files
- কী সমস্যা সমাধান হয়েছে
- Tests/build/lint results
- Migration status
- Remaining risks বা অসম্পূর্ণ কাজ

**Primary Goal:** কম context ও token ব্যবহার করে Existing System অক্ষত রেখে সঠিক, secure, scalable এবং production-ready implementation করা।
