# Smart Mess Management System
# সম্পূর্ণ Hybrid Search / Cache-First Search বাস্তবায়ন পরিকল্পনা

> **Repository:** `Rezowan6/Mess`  
> **Branch:** `module/monthly-settlement-payments`  
> **Scope:** শুধু `client/src` — Backend-এ কোনো পরিবর্তন নয়  
> **উদ্দেশ্য:** অ্যাপের প্রতিটি Search Input-এ একই দ্রুত, স্থিতিশীল এবং Cache-First অভিজ্ঞতা নিশ্চিত করা।

---

## ১. এই পরিকল্পনার মূল লক্ষ্য

এই কাজের লক্ষ্য শুধু `MemberSelector`-এর search উন্নত করা নয়। অ্যাপের সব module-এ যেখানে search আছে, সেখানে একটি consistent search experience তৈরি করা। ব্যবহারকারী টাইপ করার সঙ্গে সঙ্গে Client-এর কাছে থাকা উপযুক্ত cached data থেকে result দেখাতে হবে। একই সময়ে প্রয়োজন হলে Backend search চলবে। Backend থেকে নতুন data এলে সেটি সংশ্লিষ্ট cache-এ merge হবে। পরেরবার একই data বা search দরকার হলে cached data ব্যবহার করে দ্রুত result দেখাতে হবে।

তবে সব data-কে জোর করে একই strategy-তে নেওয়া যাবে না:

- **Member directory-এর মতো সীমিত ও reusable dataset:** পুরো tenant-এর member cache থেকে local search, পাশাপাশি background API search।
- **বড় transaction/list dataset:** পুরো table dataset browser-এ এনে local pagination করা যাবে না। Server-side pagination ও search বজায় থাকবে; React Query-এর আগের result/cache ব্যবহার করে background fetch চলবে এবং UI স্থির থাকবে।
- **ছোট bounded dataset:** যেমন Payment Method, আগে থেকে পাওয়া list-এর ওপর local filtering করা যাবে।
- **তারিখ/নির্দিষ্ট filter:** যেমন Monthly Meal History-এর date search, সেটি local filtering-ই থাকবে; অপ্রয়োজনে API call হবে না।

অর্থাৎ সব জায়গায় একই UX নীতি থাকবে, কিন্তু সব data-কে জোর করে একই API/cache strategy-তে নেওয়া হবে না।

---

## ২. Repository analysis থেকে পাওয়া বর্তমান অবস্থা

এই বিশ্লেষণ `module/monthly-settlement-payments` branch-এর `client/src` কোড দেখে করা হয়েছে।

### ২.১ ইতিমধ্যে ভালোভাবে করা আছে

1. `MemberSelector.tsx` ইতিমধ্যে `useTenantMembers(search)` ব্যবহার করছে।
2. `useTenantMembers.ts`-এ tenant-এর সব member আনার query এবং typed search-এর background query আছে।
3. Cached member list ও remote search result `id` দিয়ে merge করার ব্যবস্থা আছে।
4. Search result local `useMemo` দিয়ে filter হচ্ছে।
5. `Dashboard.layout.tsx` থেকে `usePrefetchTenantMembers()` চালিয়ে tenant member cache warm করা হচ্ছে।
6. Member query key-তে tenant ID আছে।
7. `getAllMembers()` API function `AbortSignal` গ্রহণ করে।
8. `SearchInput.tsx`-এ `debounce={false}` দিলে সঙ্গে সঙ্গে `onChange` হয়; debounce effect-ও guard করা আছে।
9. `MembersTable` আলাদা paginated `useMembers()` endpoint ব্যবহার করছে। বড় tenant-এর জন্য এটি সঠিক scalable approach।

### ২.২ বর্তমান MemberSelector flow-তে যেসব বিষয় আরও শক্ত করতে হবে

`useTenantMembers.ts`-এর বর্তমান implementation-এ:

- Remote result cache-এ merge করার সময় `allMembers` cache আগে থেকে না থাকলে effect কিছুই করে না। ফলে remote result UI-তে দেখা গেলেও সেটি স্থায়ী all-members cache-এ যোগ নাও হতে পারে।
- `mergeMembers()` member `id` ধরে merge করে। Tenant-scoped query key থাকলেও cache update এবং tenant switch-এর সময় tenant boundary নিশ্চিত রাখতে হবে।
- Full member list query-এর `staleTime` পাঁচ মিনিট। এই সময় পার হলে React Query refetch করতে পারে; সেটি background-এ হবে এবং search UI block করা যাবে না।
- Member add/remove/role update হলে member cache invalidation/refresh-এর আচরণ যাচাই করতে হবে।
- `usePrefetchTenantMembers()` নাম হলেও এটি `useQuery()` ব্যবহার করে; Dashboard layout-এ mounted থাকার কারণে query warm হয়। এই বিদ্যমান architecture অযথা বদলানো যাবে না।
- Search term দুই অক্ষরের কম হলে remote search বন্ধ আছে। এই threshold এবং minimum length-এর UX policy এক জায়গায় নির্ধারণ করতে হবে।
- Remote result merge হওয়ার পরে local filtered result যেন flicker না করে এবং duplicate না হয়, তা test করতে হবে।

### ২.৩ বর্তমান Search UI-তে সাধারণ সমস্যা

- `DataTableSection.tsx`-এ `isPending` হলে search input থাকলেও table-এর জায়গায় skeleton আসে। Initial load-এর জন্য এটি ঠিক; কিন্তু background refetch/search update-এ পুরোনো data থাকলে সেটি অকারণে সরিয়ে দেওয়া উচিত নয়।
- `Table.tsx`-এ loading/error/empty state পুরো table replace করে। Background fetch চলাকালে cached data থাকলে সেটি দেখাতে হবে।
- সমাধান: `DepositAddPage.tsx`-এ SearchInput সবসময় render হয়; empty result অবস্থাতেও নতুন search করা যায়।
- `MembersMealSummaryPage.tsx`, `MembersTable.tsx`, `RiceSummaryTable.tsx`-এ initial loading ও background fetching আলাদা করে handle করতে হবে।
- `MealPlanningPage.tsx`-এ cursor pagination, meal filter এবং debounced search একসঙ্গে আছে। Cursor reset-এর বর্তমান business logic অক্ষুণ্ণ রাখতে হবে।
- `PaymentMethodTable.tsx`-এ local filtering আছে। ছোট list হওয়ায় সেটি local search হিসেবে রাখা যায়; pagination clamp/reset যাচাই করতে হবে।
- `MonthlyMealHistoryTable.tsx`-এ date-based local search আছে। এটি member directory search নয়; API call না করে local filter রাখা উচিত।
- `SettlementConfirmationTable.tsx`-এ এখন text search নেই। Product requirement ছাড়া নতুন search field যোগ করা হবে না।

---

## ৩. Search architecture — চূড়ান্ত নিয়ম

### ৩.১ Search-এর তিনটি data strategy

| Strategy | কখন ব্যবহার হবে | উদাহরণ |
|---|---|---|
| Cache-first + background enrichment | shared canonical member directory cache ব্যবহার হয়; remote search cache-কে enrich করে | Tenant Members, MemberSelector, Deposit Add (explicit later request) |
| Cached/placeholder + server search | বড় record dataset, server pagination দরকার | Members Table, Expense, Deposit Table, Settlement, Notice |
| Local-only filtering | ছোট বা ইতিমধ্যে সম্পূর্ণ data, অথবা date filter | Payment Method, Monthly Meal History |

### ৩.২ Cache-first flow

1. User search input-এ টাইপ করবে।
2. Input state সঙ্গে সঙ্গে update হবে।
3. সংশ্লিষ্ট cached dataset থেকে local filtering হবে।
4. Cached result থাকলে সেটি সঙ্গে সঙ্গে দেখাবে; spinner-এর জন্য অপেক্ষা করবে না।
5. Search term-এর minimum length পূরণ হলে background API search শুরু হবে।
6. API response এলে ID দিয়ে duplicate ছাড়া merge হবে।
7. নতুন data tenant/domain-scoped React Query cache-এ রাখা হবে।
8. Local filtering merged cache-এর ওপর আবার চলবে।
9. পরবর্তী search-এ enriched cache ব্যবহার হবে।
10. Background fetch-এর কারণে input focus, table layout বা visible result অকারণে reset হবে না।

### ৩.৩ Stale data update policy

- Cache-এর `staleTime` domain অনুযায়ী নির্ধারণ করতে হবে; সব query-তে একই সময় বসানো যাবে না।
- Stale cache থাকলে আগে cached data দেখাতে হবে, তারপর background refetch হবে।
- Member create/remove/role update বা membership পরিবর্তনের mutation সফল হলে সংশ্লিষ্ট tenant member cache invalidate/update করতে হবে।
- Tenant switch হলে আগের tenant-এর data নতুন tenant-এর search result-এ কখনো দেখানো যাবে না।
- Remote search-এর পুরোনো request নতুন search term-এর result overwrite করতে পারবে না। React Query query key ও AbortSignal ব্যবহার করতে হবে।
- Remote result cache-এ merge করার সময় cache না থাকলে কীভাবে seed হবে, সেটি API response shape বজায় রেখে implement করতে হবে।
- Merge policy-তে একই member ID-এর ক্ষেত্রে কোন response বেশি নতুন/বিশ্বস্ত, তা নির্দিষ্ট করতে হবে। Partial object merge করে নতুন field মুছে ফেলা যাবে না।
- Removed/deactivated member যেন stale cache-এ অনির্দিষ্টকাল থেকে না যায়, সে জন্য authoritative full-list refresh এবং membership mutation invalidation রাখতে হবে।

### ৩.৪ Loading policy

| অবস্থা | কী দেখাবে |
|---|---|
| প্রথমবার কোনো data-ই নেই | প্রয়োজন হলে skeleton |
| Cache-এ data আছে, background request চলছে | আগের result দেখাবে |
| Search term বদলেছে | input সঙ্গে সঙ্গে update; cached local result দেখাবে |
| Background response এসেছে | result smooth update হবে |
| Search result নেই | Search input দৃশ্যমান রেখে empty state |
| Background request error | cached result থাকলে সেটি থাকবে; cached result না থাকলে error/retry state |
| Tenant switch | নতুন tenant-এর cache না থাকলে initial loading; পুরোনো tenant-এর data নয় |

**বিশেষ নিষেধ:** প্রতিটি keystroke-এ পুরো table skeleton, full-screen spinner বা input remount করা যাবে না।

---

# ৪. Phase ভিত্তিক Implementation Plan

## Phase 0 — সম্পূর্ণ Search Inventory ও Classification

**লক্ষ্য:** `client/src`-এ থাকা প্রতিটি search location চিহ্নিত করে কোন strategy ব্যবহার হবে তা নির্ধারণ করা।

### যেসব ফাইল audit করতে হবে

**Shared search components/hooks**
- `client/src/shared/components/ui/SearchInput.tsx`
- `client/src/shared/components/ui/MemberSelector.tsx`
- `client/src/shared/components/ui/DataTableSection.tsx`
- `client/src/shared/components/ui/Table.tsx`
- `client/src/shared/hooks/useDebounce.ts`
- `client/src/shared/hooks/useSearchParams.ts`
- `client/src/shared/hooks/useTableSearchParams.ts`

**Member cache ও user management**
- `client/src/modules/user-management/hooks/useTenantMembers.ts`
- `client/src/modules/user-management/hooks/usePrefetchTenantMembers.ts`
- `client/src/modules/user-management/hooks/useAllMembers.ts`
- `client/src/modules/user-management/hooks/useMembers.ts`
- `client/src/modules/user-management/api/userManagement.api.ts`
- `client/src/modules/user-management/query/user.querykey.ts`
- `client/src/modules/user-management/components/MembersTable.tsx`
- `client/src/app/layouts/Dashboard.layout.tsx`
- `client/src/modules/tenant/query/tenant.invalidation.ts`
- `client/src/shared/constants/queryKeys.ts`

**অন্যান্য search screen**
- `client/src/modules/deposit/pages/DepositAddPage.tsx`
- `client/src/modules/meal-entry/pages/MembersMealSummaryPage.tsx`
- `client/src/modules/rice/components/RiceSummaryTable.tsx`
- `client/src/modules/meal-planning/pages/MealPlanningPage.tsx`
- `client/src/modules/meal-planning/components/MealPlanningTable.tsx`
- `client/src/modules/payment-method/components/PaymentMethodTable.tsx`
- `client/src/modules/my-profile/components/MonthlyMealHistoryTable.tsx`
- `client/src/modules/settlement/pages/SettlementListPage.tsx`
- `client/src/modules/settlement/components/SettlementTable.tsx`
- `client/src/modules/settlement-confirmation/components/SettlementConfirmationTable.tsx`

**`DataTableSection` ব্যবহার করা table**
- `client/src/modules/notice/components/NoticeTable.tsx`
- `client/src/modules/egg/components/EggSummaryTable.tsx`
- `client/src/modules/deposit/components/DepositTable.tsx`
- `client/src/modules/expense/components/ExpenseTable.tsx`
- `client/src/modules/khala-bill/components/KhalaBillTable.tsx`
- `client/src/modules/settlement/components/SettlementTable.tsx`
- `client/src/modules/current-bill/components/CurrentBillTable.tsx`
- `client/src/modules/my-profile/components/MonthlyMealHistoryTable.tsx`
- `client/src/modules/party-expense/components/table/PartyExpenseTable.tsx`
- `client/src/modules/payment-method/components/PaymentMethodTable.tsx`

**`useTableSearchParams` ব্যবহার করা hook/component**
- `client/src/modules/egg/hooks/useEggSummaryTable.ts`
- `client/src/modules/rice/hooks/useRiceSummaryTable.tsx`
- `client/src/modules/deposit/pages/DepositAddPage.tsx`
- `client/src/modules/notice/components/NoticeTable.tsx`
- `client/src/modules/expense/components/ExpenseTable.tsx`
- `client/src/modules/deposit/components/DepositTable.tsx`
- `client/src/modules/settlement/pages/SettlementListPage.tsx`
- `client/src/modules/khala-bill/components/KhalaBillTable.tsx`
- `client/src/modules/meal-entry/pages/MembersMealSummaryPage.tsx`
- `client/src/modules/user-management/components/MembersTable.tsx`
- `client/src/modules/party-expense/hooks/usePartyExpenseTable.ts`
- `client/src/modules/current-bill/components/CurrentBillTable.tsx`
- `client/src/modules/payment-method/components/PaymentMethodTable.tsx`
- `client/src/modules/my-profile/components/MonthlyMealHistoryTable.tsx`
- `client/src/modules/settlement-confirmation/components/SettlementConfirmationTable.tsx`

### এই Phase-এ করণীয়

1. `client/src`-এ `SearchInput`, `input type="search"`, `useSearchParamsOnly`, `useTableSearchParams`, `setSearch`, `.includes()` দিয়ে local filter, autocomplete এবং custom search field খুঁজে inventory সম্পূর্ণ করতে হবে।
2. প্রতিটি search-কে Member Search, Server-side Record Search, Local Search, অথবা Filter-only হিসেবে চিহ্নিত করতে হবে।
3. কোনো search বাদ পড়েছে কি না যাচাই করতে হবে।
4. `rice` hook-এর path branch-এ verify করতে হবে; উপরের path repository search result-এ পাওয়া গেলেও সরাসরি fetch-এ পাওয়া যায়নি। বাস্তব path নিশ্চিত না করে edit করা যাবে না।
5. `SettlementConfirmationTable`-এ search না থাকায় শুধু এই পরিকল্পনার কারণে নতুন search যোগ করা যাবে না।

**এই Phase-এর ফলাফল:** সব search location-এর verified list এবং strategy map।

### Phase 0 — Verified Inventory

The audit confirmed the following active search surfaces:

| Surface | Classification | Verified locations |
|---|---|---|
| Member directory in forms | Member Search; cache-first, local filtering plus remote enrichment | `MemberSelector` is used by `AddEggModal`, `KhalaBillFormModal`, `CurrentBillFormModal`, and `AddPartyExpenseModal`. |
| Tenant members page | Server-side Record Search; paginated | `user-management/components/MembersTable.tsx` uses `useMembers()`. |
| Deposit Add | Member Search; cache-first local filtering + background enrichment and local pagination | `deposit/pages/DepositAddPage.tsx` uses the canonical `useTenantMembers()` cache, per later explicit user request. |
| Member Meal Summary | Server-side Record Search; paginated | `meal-entry/pages/MembersMealSummaryPage.tsx`. |
| Rice Summary | Server-side Record Search; paginated | `rice/components/RiceSummaryTable.tsx` and `rice/hooks/useRiceSummaryTable.tsx`; the hook path is verified. |
| Shared table searches | Server-side Record Search except where noted | `NoticeTable`, `EggSummaryTable`, `DepositTable`, `ExpenseTable`, `KhalaBillTable`, `SettlementTable`, `CurrentBillTable`, and `PartyExpenseTable` use `DataTableSection`. |
| Payment Method | Local Search over the loaded list | `payment-method/components/PaymentMethodTable.tsx`. |
| Monthly Meal History | Local date Search over loaded data | `my-profile/components/MonthlyMealHistoryTable.tsx`. |
| Meal Planning | Cursor-based Search with meal tabs | `meal-planning/pages/MealPlanningPage.tsx` and `meal-planning/components/MealPlanningTable.tsx`. |

`usePrefetchTenantMembers()` is mounted by `Dashboard.layout.tsx` and is tenant-keyed; the tenant invalidation helper already invalidates the no-search all-members cache. `userManagementApi.getAllMembers()` accepts an `AbortSignal`, and its current remote-search caller passes it. The four MemberSelector call sites share this same hook and custom `memberSearch` URL key.

`useAllMembers()` currently has one caller in the expense form field configuration, with no search argument; it resolves to the same all-members query key as the prefetch hook. `SettlementConfirmationTable` uses pagination state only and has no search control. No other active free-text search or autocomplete control was found; date, status, role, ID, and other structured filters remain filters.

---

## Phase 1 — Shared Search Input ও Search State Standard

**লক্ষ্য:** সব module-এ input behavior এক করা, কিন্তু প্রতিটি screen-এর data strategy আলাদা রাখা।

### প্রধান ফাইল

1. `client/src/shared/components/ui/SearchInput.tsx`
2. `client/src/shared/hooks/useDebounce.ts`
3. `client/src/shared/hooks/useSearchParams.ts`
4. `client/src/shared/hooks/useTableSearchParams.ts`

### কী update হবে

**SearchInput.tsx**
- Controlled input হিসেবে থাকবে।
- Typing-এর সঙ্গে input text সঙ্গে সঙ্গে update হবে।
- `debounce` option-এর বর্তমান behavior backward compatible রাখতে হবে।
- Cache-first member search-এর ক্ষেত্রে `debounce={false}` ব্যবহার করে local filtering instant করতে হবে।
- Server-side list search-এর ক্ষেত্রে debounce ব্যবহার করা যাবে, যাতে প্রতিটি keystroke-এ API request না যায়।
- Parent থেকে `value` বদলালে input sync হবে, কিন্তু অকারণে cursor/focus jump করা যাবে না।
- Component-এর ভিতরে API call বা React Query logic রাখা যাবে না।

**useDebounce.ts**
- Generic debounce hook হিসেবেই থাকবে।
- Timer cleanup নিশ্চিত করতে হবে।
- একাধিক component-এ ব্যবহার করলে behavior একই থাকবে।

**useSearchParams.ts**
- URL query parameter update করবে।
- অন্য query parameter অক্ষত রাখবে।
- Search clear করলে শুধু সংশ্লিষ্ট search key সরাবে।
- MemberSelector-এর `memberSearch` key এবং সাধারণ table-এর `search` key আলাদা থাকবে।

**useTableSearchParams.ts**
- Search পরিবর্তনে page reset হবে।
- অন্য URL parameter অক্ষত থাকবে।
- Search value normalize করার policy নির্ধারণ করতে হবে; API contract না বদলে trim/empty handling consistent করতে হবে।
- Cursor pagination screen-এ এই page-based hook জোর করে ব্যবহার করা যাবে না।

**গুরুত্বপূর্ণ:** SearchInput হবে presentation/input layer; local filtering, API request, cache merge বা pagination logic এখানে ঢোকানো যাবে না।

---

## Phase 2 — Tenant Member Cache-কে নির্ভরযোগ্য করা

**লক্ষ্য:** MemberSelector-এর বর্তমান implementation-কে পুরো অ্যাপের reusable Cache-First Member Search foundation হিসেবে শক্ত করা।

### প্রধান ফাইল

1. `client/src/modules/user-management/hooks/useTenantMembers.ts`
2. `client/src/modules/user-management/hooks/usePrefetchTenantMembers.ts`
3. `client/src/modules/user-management/hooks/useAllMembers.ts`
4. `client/src/modules/user-management/hooks/useMembers.ts`
5. `client/src/modules/user-management/api/userManagement.api.ts`
6. `client/src/modules/user-management/query/user.querykey.ts`
7. `client/src/shared/constants/queryKeys.ts`
8. `client/src/modules/tenant/query/tenant.invalidation.ts`
9. `client/src/app/layouts/Dashboard.layout.tsx`

### `useTenantMembers.ts`-এ করণীয়

- এটিকে tenant member directory-এর একক cache-first hook হিসেবে প্রতিষ্ঠা করতে হবে।
- প্রথমে `queryKeys.tenants.allMembers(tenantId)` cache থেকে member নিতে হবে।
- Search term normalize করে cached member list local filter করতে হবে।
- একই সময়ে minimum search length পূরণ হলে background API search চালাতে হবে।
- Remote response ID দিয়ে deduplicate করতে হবে।
- Remote response এলে `allMembers` cache-এ merge করতে হবে।
- `allMembers` cache না থাকলেও remote response যেন হারিয়ে না যায়; API response shape বজায় রেখে cache seed/merge strategy তৈরি করতে হবে।
- Query function-এ `signal` ব্যবহার করতে হবে।
- Tenant ID ছাড়া query বা cache update করা যাবে না।
- Search term ফাঁকা হলে remote search query বন্ধ থাকবে।
- Remote query error হলেও cached result ব্যবহারযোগ্য থাকবে।
- Hook থেকে UI-কে initial cache loading এবং background fetching আলাদা status দেওয়া যেতে পারে; কিন্তু background status দিয়ে result hide করা যাবে না।

### Merge policy

- Unique key: tenant context-এর মধ্যে membership/member ID।
- Duplicate member তৈরি করা যাবে না।
- `user` object merge করার সময় পুরোনো field অকারণে মুছে ফেলা যাবে না।
- Server response-এর authoritative field অগ্রাধিকার পাবে।
- Member role/status/avatar/name update হলে নতুন value cache-এ আসতে হবে।
- Full list refresh-কে authoritative snapshot হিসেবে বিবেচনা করতে হবে, যাতে removed/deactivated member stale cache থেকে পরিষ্কার হয়।
- শুধু search response দিয়ে full list থেকে member delete করা যাবে না; search response আংশিক result হতে পারে।

### Cache freshness ও invalidation

- `staleTime`, `gcTime` এবং refetch policy বাস্তব dataset অনুযায়ী ঠিক করতে হবে।
- Dashboard layout-এ tenant context প্রস্তুত হওয়ার পরে cache warm হতে হবে।
- Tenant switch হলে নতুন tenant-এর আলাদা query key ব্যবহার হবে।
- `invalidateMembershipQueries()`-এ all-members cache invalidation আছে কি না যাচাই করতে হবে।
- Invite accept, member add/remove, role update বা membership mutation-এর সফলতার পরে cache invalidate/update করতে হবে।
- Cache invalidation-এর পরে পুরোনো data background-এ refresh হবে; search input বা page অকারণে block হবে না।

### `usePrefetchTenantMembers.ts` ও `Dashboard.layout.tsx`

- বর্তমান Dashboard-level cache warm flow বজায় রাখতে হবে।
- Tenant context প্রস্তুত হওয়ার আগে ভুল tenant-এর request যেন না যায়।
- System owner-এর tenant context না থাকলে অপ্রয়োজনীয় request হবে না।
- Tenant switch-এর পরে নতুন tenant-এর cache warm হবে।
- এই কাজের জন্য নতুন Zustand search store তৈরি করা যাবে না।

### `useAllMembers.ts`

- এটি `useTenantMembers`-এর সঙ্গে একই dataset-এর আলাদা competing cache তৈরি করছে কি না যাচাই করতে হবে।
- যদি caller-দের একই tenant member directory দরকার হয়, তাদের canonical hook/cache ব্যবহার করাতে হবে।
- অন্য কোনো screen-এর আলাদা server behavior দরকার হলে সেটি ভেঙে ফেলা যাবে না।

### Phase 2 — বাস্তবায়নের ফলাফল

- `useTenantMembers`-এ tenant-scoped stable query keys, local filtering, abortable full-list/remote queries এবং minimum remote-search length এক জায়গায় রাখা হয়েছে।
- Full-list cache অনুপস্থিত থাকলেও সফল non-empty remote response API response shape বজায় রেখে cache seed করে; full-list query চলমান থাকলে তার authoritative response seed-কে প্রতিস্থাপন করবে।
- Remote response membership ID দিয়ে merge হয় এবং nested `user` fields সংরক্ষণ করে; remote query error হলে cached results ব্যবহারযোগ্য থাকে।
- Full-list query এবং dashboard prefetch signal গ্রহণ করে; `useAllMembers()` একই no-search cache ব্যবহার অব্যাহত রাখে।
- Membership invalidation-এর `members(tenantId)` prefix all-members ও background-search key দুটিই cover করে; role update/remove shared helper ব্যবহার করে এবং invite acceptance tenant query family invalidate করে।
- `npm run build` ও tests চালানো হয়নি—ব্যবহারকারী নিজে validation করবেন।

---

## Phase 3 — সব MemberSelector ব্যবহারস্থানে Cache-First Search নিশ্চিত করা

**লক্ষ্য:** অ্যাপের যেকোনো form/modal থেকে member select করলে একই instant search experience পাওয়া।

### মূল shared component

- `client/src/shared/components/ui/MemberSelector.tsx`

### MemberSelector ব্যবহার করা module-গুলো

- `client/src/modules/egg/components/AddEggModal.tsx`
- `client/src/modules/khala-bill/components/KhalaBillFormModal.tsx`
- `client/src/modules/party-expense/components/modla/AddPartyExpenseModal.tsx`
- `client/src/modules/current-bill/components/CurrentBillFormModal.tsx`

Phase 0 audit-এ `MemberSelector` import করা অন্য সব file-ও এই তালিকায় যোগ করতে হবে।

### কী update হবে

- সব MemberSelector একই `useTenantMembers()` ব্যবহার করবে।
- Search input typing-এ local filtering instant হবে।
- Background API search-এর জন্য selector-এর list লুকানো যাবে না।
- Remote response এলে duplicate ছাড়া list update হবে।
- Single select, multi-select, Select All এবং deselect behavior অপরিবর্তিত থাকবে।
- Search result বদলালেও আগে selected থাকা ID form value থেকে মুছে যাবে না।
- Search result-এর বর্তমান subset-এর ওপর Select All কাজ করবে; পুরো tenant-এর সব member select করার ভুল behavior হবে না।
- Empty result হলেও SearchInput দৃশ্যমান থাকবে।
- Initial member cache load হলে প্রয়োজনে ছোট loading state দেখানো যাবে; কিন্তু প্রতিবার search request-এ spinner দেখানো যাবে না।

**এই Phase-এর acceptance:** যেকোনো form-এ MemberSelector খুলে search করলে cached member সঙ্গে সঙ্গে দেখা যাবে; remote result এলে list enrich হবে; selection হারাবে না।

### Phase 3 — যাচাইয়ের ফলাফল

- `client/src`-এ `MemberSelector`-এর চারটি call site পাওয়া গেছে: Egg, Khala Bill, Party Expense এবং Current Bill; সবগুলো একই shared component ব্যবহার করে।
- Shared component instant local search-এর জন্য `debounce={false}` এবং Phase 2-এর `useTenantMembers()` ব্যবহার করছে; remote fetch চললেও result list দৃশ্যমান থাকে।
- Selection React Hook Form-এর field value-তে থাকে, তাই result বদলালে আগের selected ID মুছে যায় না। Select All/Deselect All শুধু বর্তমান result subset-এর ID-তে কাজ করে।
- SearchInput list-এর বাইরে থাকায় empty result-এও দৃশ্যমান থাকে; initial ও background fetch-এর জন্য আলাদা message আছে।
- বর্তমান call site-গুলোতে অতিরিক্ত পরিবর্তন প্রয়োজন হয়নি। `npm run build` ও tests চালানো হয়নি—ব্যবহারকারী নিজে validation করবেন।

---

## Phase 4 — Member Search থাকা Standalone Page-গুলোতে Cache-First Experience

**লক্ষ্য:** Member directory search ব্যবহার করা page-গুলোকে একই instant member cache-এর সঙ্গে সামঞ্জস্যপূর্ণ করা; বড় record table-এর server pagination অক্ষুণ্ণ রেখে।

### ৪.১ Deposit Add Page

**ফাইল:** `client/src/modules/deposit/pages/DepositAddPage.tsx`

- পরবর্তী explicit user request অনুযায়ী `MemberSelector`-এর মতো canonical `useTenantMembers()` cache ব্যবহার করবে।
- Search input `debounce={false}` দিয়ে তাৎক্ষণিক local filtering করবে; background API enrichment একই hook-এ চলবে।
- Filtered member list client-side-এ ১০টি করে paginate হবে; tenant cache duplicate করে আলাদা member cache তৈরি করা যাবে না।
- এটি Deposit record table থেকে আলাদা: `DepositTable`-এর record search server-side pagination-এই থাকবে।
- Search input সব অবস্থায় দৃশ্যমান রাখতে হবে।
- Empty result হলে SearchInput hide করা যাবে না।
- Cached member list থাকলে search typing বা background request-এর সময় table অকারণে skeleton-এ যাবে না।
- ১০-row local pagination, quick deposit action এবং permission behavior বজায় থাকবে; Deposit Add আর server-paginated member endpoint ব্যবহার করবে না।

### ৪.২ Members Table

**ফাইল:** `client/src/modules/user-management/components/MembersTable.tsx`

- `useMembers()` server-side pagination ও search বজায় রাখবে।
- `placeholderData: previous => previous` ইতিমধ্যে hook-এ আছে; সেটি ব্যবহার করে background search-এর সময় পুরোনো rows রাখা যায়।
- `isPending` এবং `isFetching` আলাদা করতে হবে।
- Search input সবসময় mounted থাকবে।
- Search term বদলালে page reset হবে।
- Member directory cache এবং paginated table cache একে অপরের data shape গুলিয়ে ফেলবে না।

### ৪.৩ Members Meal Summary

**ফাইল:** `client/src/modules/meal-entry/pages/MembersMealSummaryPage.tsx`

- এটি member-ভিত্তিক বড় meal summary list; server pagination/search বজায় থাকবে।
- Background search চলাকালে cached/previous rows ধরে রাখতে হবে।
- Initial load ছাড়া skeleton দিয়ে পুরো content replace করা যাবে না।
- Search input focus এবং pagination স্থিতিশীল রাখতে হবে।

### ৪.৪ Rice Summary

**ফাইল:** `client/src/modules/rice/components/RiceSummaryTable.tsx`
- Hook: `client/src/modules/rice/hooks/useRiceSummaryTable.tsx` — প্রকৃত path আগে verify করতে হবে।
- Search input সবসময় দৃশ্যমান থাকবে।
- Search চলার সময় আগের rows ও summary অকারণে hide হবে না।
- Search filter-এর কারণে Pay All Due action-এর বর্তমান visibility rule অক্ষুণ্ণ রাখতে হবে।
- Server-side search/pagination contract পরিবর্তন করা যাবে না।

### Phase 4 — যাচাইয়ের ফলাফল

- Deposit Add canonical `useTenantMembers()` cache থেকে instant local search ও ১০-row local pagination করে; Members Table-এর `useMembers()` server-side pagination/search আলাদা থাকে।
- Members Meal Summary ও Rice Summary search/page পরিবর্তনে previous rows ধরে রাখে; placeholder reuse tenant এবং meal-session key-এর মধ্যে সীমিত।
- চারটি screen-এই SearchInput স্থায়ীভাবে render হয়; skeleton শুধু initial data না থাকলে দেখায় এবং `isFetching` background update হিসেবে প্রকাশিত হয়।
- Pagination metadata previous response-এর সঙ্গে থাকে। Rice Summary-এর due summary-ও refresh চলাকালে দৃশ্যমান থাকে; Pay All Due-এর existing permission/search visibility rule অপরিবর্তিত।
- `useMembers()` paginated member cache-কে `useTenantMembers()`-এর all-members cache থেকে আলাদা রাখে। যাচাইয়ে অতিরিক্ত code change প্রয়োজন হয়নি।
- `npm run build` ও tests চালানো হয়নি—ব্যবহারকারী নিজে validation করবেন।

---

## Phase 5 — সব DataTableSection-ভিত্তিক Search-এ একই Seamless UX

**লক্ষ্য:** বিভিন্ন module-এর table search-এ একই stable layout, cached rows এবং background update behavior নিশ্চিত করা।

### Shared component

- `client/src/shared/components/ui/DataTableSection.tsx`
- `client/src/shared/components/ui/Table.tsx`

### `DataTableSection.tsx`-এ করণীয়

- SearchInput সবসময় mounted থাকবে।
- Initial load এবং background fetch আলাদা করতে হবে।
- প্রথমবার data না থাকলে skeleton দেখানো যাবে।
- আগে data থাকলে refetch/search চলাকালে rows সরানো যাবে না।
- Summary stat background fetching-এর কারণে অকারণে hide হবে না।
- Empty state table region-এর মধ্যে থাকবে; search input থাকবে।
- Error হলে cached data থাকলে তা দেখাতে হবে; cached data না থাকলে error state দেখাতে হবে।
- Pagination পুরোনো data থাকলে অকারণে unmount হবে না।
- Background fetching বোঝাতে subtle indicator ব্যবহার করা যেতে পারে; full overlay/spinner নয়।

### `Table.tsx`-এ করণীয়

- Initial loading state এবং background updating state আলাদা রাখার প্রয়োজন আছে কি না evaluate করতে হবে।
- Background fetch চলাকালে existing data render করতে হবে।
- Error state শুধু data না থাকলে পুরো table replace করবে; পুরোনো data থাকলে non-blocking error/notification pattern ব্যবহার করা যাবে।
- Empty state শুধু current result সত্যিই empty হলে দেখাতে হবে।
- Table row key এবং existing action callback অপরিবর্তিত থাকবে।
- Table-এর generic API backward compatible রাখতে হবে; অপ্রয়োজনীয় module-specific logic যোগ করা যাবে না।

### এই component ব্যবহার করা module

1. `client/src/modules/notice/components/NoticeTable.tsx`
2. `client/src/modules/egg/components/EggSummaryTable.tsx`
3. `client/src/modules/deposit/components/DepositTable.tsx`
4. `client/src/modules/expense/components/ExpenseTable.tsx`
5. `client/src/modules/khala-bill/components/KhalaBillTable.tsx`
6. `client/src/modules/settlement/components/SettlementTable.tsx`
7. `client/src/modules/current-bill/components/CurrentBillTable.tsx`
8. `client/src/modules/my-profile/components/MonthlyMealHistoryTable.tsx`
9. `client/src/modules/party-expense/components/table/PartyExpenseTable.tsx`
10. `client/src/modules/payment-method/components/PaymentMethodTable.tsx`

### গুরুত্বপূর্ণ সীমা

এই module-গুলোতে record search-এর জন্য server-side pagination/search endpoint আগে থেকেই আছে। তাই সব record client cache-এ এনে local filtering করা যাবে না। এখানে Cache-First নীতির অর্থ:

- React Query cache/previous data আগে render হবে।
- Search request background-এ চলবে।
- নতুন response cache update করবে।
- UI stable থাকবে।
- Existing server pagination বজায় থাকবে।

### Phase 5 — বাস্তবায়নের ফলাফল

- `DataTableSection`-এর stable SearchInput, initial skeleton, background status, summary ও pagination behavior বজায় রাখা হয়েছে; সব দশটি consumer `isFetching` সরবরাহ করে।
- `Table`-এ cached rows থাকা অবস্থায় fetch error হলে rows আর সরিয়ে দেওয়া হয় না; table-এর সঙ্গে non-blocking error ও retry action দেখায়। Data না থাকলে আগের full error state এবং empty result-এর empty state বজায় থাকে।
- `loading` state-এ rows থাকলে skeleton দিয়ে replace না করে updating indicator দেখানো হয়।
- Notice, Egg, Expense, Current Bill, Khala Bill, Party Expense ও Settlement query-তে previous response reuse tenant/session-scoped করা হয়েছে; Deposit summary-তে এই guard আগে থেকেই ছিল। Server pagination/query key/API contract বদলায়নি।
- `npm run build` ও tests চালানো হয়নি—ব্যবহারকারী নিজে validation করবেন।

---

## Phase 6 — Special Search Strategy ও Cursor/Local Search

**লক্ষ্য:** যেসব search-এর pagination বা filter behavior আলাদা, সেগুলোকে standard UX-এর সঙ্গে মিলিয়ে নেওয়া, কিন্তু business logic না ভাঙা।

### ৬.১ Meal Planning

**ফাইল**
- `client/src/modules/meal-planning/pages/MealPlanningPage.tsx`
- `client/src/modules/meal-planning/components/MealPlanningTable.tsx`

**বর্তমান আচরণ:** Local input state, 300ms debounce, cursor pagination, meal tab change-এ cursor reset।

**করণীয়**
- Typing-এর সময় বর্তমান planning result থাকলে সেটি ধরে রাখতে হবে।
- Debounced server search background-এ চলবে।
- Search term পরিবর্তন হলে cursor ও previous cursor stack reset করার বর্তমান logic বজায় থাকবে।
- Meal type পরিবর্তনেও cursor reset হবে।
- পুরোনো search response নতুন search result overwrite করতে পারবে না।
- `isPending` শুধু প্রথম data load-এ skeleton দেখাবে; `isFetching` background update হিসেবে থাকবে।
- Cursor pagination-কে page-based `useTableSearchParams`-এ migrate করা যাবে না।

### ৬.২ Payment Method

**ফাইল:** `client/src/modules/payment-method/components/PaymentMethodTable.tsx`

**বর্তমান আচরণ:** API থেকে list নিয়ে client-side filter ও local pagination।

**করণীয়**
- বর্তমান dataset সীমিত থাকলে local filtering বজায় থাকবে।
- Search term change হলে page 1-এ ফিরতে হবে।
- Filtered result কমে গেলে বর্তমান page যেন invalid না থাকে।
- API refetch চলাকালে আগের list ব্যবহারযোগ্য থাকবে।
- ভবিষ্যতে payment method list বড় হলে server-side pagination-এ যাওয়ার সিদ্ধান্ত আলাদা করে নিতে হবে।

### ৬.৩ Monthly Meal History

**ফাইল:** `client/src/modules/my-profile/components/MonthlyMealHistoryTable.tsx`

**বর্তমান আচরণ:** Loaded meal list-এর date field দিয়ে local filter।

**করণীয়**
- এটি local-only search থাকবে।
- Date filter-এর জন্য অপ্রয়োজনীয় API request হবে না।
- Search result কমে গেলে page reset/clamp করতে হবে।
- Search input এবং summary স্থিতিশীল থাকবে।
- Date formatting/locale behavior পরিবর্তন করা যাবে না।

### ৬.৪ Settlement List

**ফাইল:** `client/src/modules/settlement/pages/SettlementListPage.tsx`

- Settlement search server-side থাকবে।
- Status/date/other filter-এর existing behavior বজায় থাকবে।
- Search change করলে page reset হবে।
- Filter change ও search change একে অপরের URL/query state মুছে ফেলবে না।
- Summary query-এর filter behavior আলাদা; search-এর কারণে summary logic অনিচ্ছাকৃতভাবে বদলানো যাবে না।

### ৬.৫ Settlement Confirmation History

**ফাইল:** `client/src/modules/settlement-confirmation/components/SettlementConfirmationTable.tsx`

- বর্তমানে text search নেই।
- শুধু uniform search requirement পূরণ করার জন্য নতুন search field যোগ করা যাবে না।
- ভবিষ্যতে product requirement এলে আলাদা API support ও pagination strategy যাচাই করে কাজ করতে হবে।

### Phase 6 — যাচাইয়ের ফলাফল

- Meal Planning-এর debounced server query, meal/session-scoped placeholder data এবং query-key-scoped responses বর্তমান ফলাফল ধরে রাখে; search ও meal change-এ cursor এবং previous-cursor stack reset হয়। Page-based search hook যোগ করা হয়নি।
- Payment Method-এর filtering loaded tenant list-এ local থাকে; search page reset করে এবং filtered result কমলে page clamp হয়। Query refetch চলাকালে React Query-এর বর্তমান data থাকে।
- Monthly Meal History date filter local-only; page reset/clamp হয় এবং total-meal summary filtered rows-এর কারণে বদলায় না।
- Settlement search server-side; search/page update অন্য URL parameters মুছে না এবং filter state search-এর সঙ্গে আলাদা থাকে। Summary query search term-এর বদলে বর্তমান filters ব্যবহার করে।
- Settlement Confirmation History-তে নতুন text-search control যোগ করা হয়নি।
- যাচাইয়ে নতুন source-code পরিবর্তন প্রয়োজন হয়নি। `npm run build` ও tests চালানো হয়নি—ব্যবহারকারী নিজে validation করবেন।

---

## Phase 7 — অন্যান্য Search ও Autocomplete-এর Final Audit

**লক্ষ্য:** `SearchInput` ব্যবহার না করলেও custom input বা local filter দিয়ে search করা হয়েছে—এমন কোনো জায়গা বাদ না রাখা।

### Audit করতে হবে

- `client/src`-এ `type="search"` বা search-related input।
- `Search` icon-সহ custom input।
- `useState("")` দিয়ে search state।
- `.filter()` + `.includes()` দিয়ে filtering।
- `search`, `keyword`, `query`, `term`, `memberSearch` নামে URL/query parameter।
- Select/Combobox/Autocomplete component-এর ভিতরের search।
- Modal, drawer, dropdown, command palette-এর search।
- Search input না হলেও member name/email দিয়ে list filtering হয় এমন component।

### করণীয়

1. Phase 0-এর inventory-এর সঙ্গে final search results মিলিয়ে দেখতে হবে।
2. Member entity search হলে `useTenantMembers()` ব্যবহার করতে হবে।
3. অন্য domain-এর bounded dataset হলে domain-specific cache/local strategy নিতে হবে।
4. বড় dataset হলে server-side pagination/search বজায় রাখতে হবে।
5. Search UX একই standard অনুসরণ করবে।
6. কোনো নতুন global Zustand search store তৈরি করা যাবে না।
7. একই data-এর জন্য অপ্রয়োজনীয় duplicate React Query cache তৈরি করা যাবে না।

### Phase 7 — Final Audit-এর ফলাফল

- `client/src`-এ `type="search"` input পাওয়া যায়নি; custom `Search` icon শুধু shared `SearchInput`-এ ব্যবহৃত।
- `SearchInput`-এর direct call site ও দশটি `DataTableSection` consumer Phase 0 inventory-এর সঙ্গে মিলে গেছে। নতুন free-text search বা member autocomplete location পাওয়া যায়নি।
- Local text filtering-এর ক্ষেত্রগুলো হলো `useTenantMembers()`-এর member name/email/role, Payment Method-এর loaded list এবং Monthly Meal History-এর date field। এগুলো যথাক্রমে tenant-cache-first বা bounded local search হিসেবেই থাকে।
- Meal Planning-এর debounced input ও URL search hooks-ই বাকি search state পরিচালনা করে। `Select.tsx` option list searchable নয়।
- Audit Log-এর Actor ID, Entity ID, action, entity type, date ও sort controls structured filters; এগুলোকে free-text search-এ রূপান্তর করা হয়নি। Settlement Confirmation-এ search field যোগ করা হয়নি।
- কোনো নতুন duplicate cache বা global Zustand search store যোগ করা হয়নি; backend/API contract-ও অপরিবর্তিত।
- `npm run build` ও tests চালানো হয়নি—ব্যবহারকারী নিজে validation করবেন।

---

## Phase 8 — Testing, Regression ও Performance Validation

**লক্ষ্য:** Search দ্রুত হয়েছে কি না, data consistency ঠিক আছে কি না এবং existing feature ভাঙেনি কি না নিশ্চিত করা।

### Member cache tests

- Dashboard load হলে active tenant-এর member cache warm হয়।
- Tenant ID না থাকলে member request যায় না।
- Tenant switch করলে নতুন tenant-এর data আসে; পুরোনো tenant-এর member দেখা যায় না।
- Cache warm থাকলে search result প্রথম render-এই আসে।
- একই সময়ে background API request চলে।
- Remote response এলে duplicate ছাড়াই merge হয়।
- Cache আগে না থাকলেও remote response cache-এ সংরক্ষিত হয়।
- একই member-এর updated role/name/avatar সঠিকভাবে reflect হয়।
- Removed member invalidation/refetch-এর পরে আর result-এ থাকে না।
- Search clear করলে cached full member list দেখা যায়।
- Minimum search length-এর নিচে remote request যায় না।
- দ্রুত একাধিক search করলে আগের response নতুন search result নষ্ট করে না।

### MemberSelector tests

- Single select কাজ করে।
- Multi select কাজ করে।
- Select All শুধু বর্তমানে visible result select করে।
- Deselect All কাজ করে।
- Search বদলালে selected ID হারায় না।
- Empty result অবস্থায়ও input থাকে।
- Background fetch চলাকালে list flicker করে না।

### Table search tests

- Input focus হারায় না।
- Typing-এর সময় table অকারণে skeleton হয় না।
- Previous rows background fetch চলাকালে থাকে।
- Search clear করলে page reset হয়।
- Empty result হলে search input থাকে।
- API error হলে cached result থাকলে সেটি থাকে।
- Pagination, summary ও row actions ঠিক থাকে।
- URL-এর অন্য filters/query params অক্ষত থাকে।

### Regression tests

- Deposit quick add।
- Member role update/remove।
- Meal entry summary।
- Rice payment/pay all।
- Meal planning cursor next/previous।
- Settlement filter ও action।
- Payment method edit।
- Monthly meal date search।
- RBAC ও tenant isolation।

### Performance checks

- প্রতি keystroke-এ unnecessary API request হচ্ছে কি না।
- একই search term-এর cached result reuse হচ্ছে কি না।
- Merge-এর কারণে infinite render/effect loop হচ্ছে কি না।
- Large table-এ পুরো dataset download হচ্ছে কি না।
- Query cache tenant অনুযায়ী আলাদা আছে কি না।
- Component remount-এর কারণে input focus হারাচ্ছে কি না।

---

## ৫. ফাইল অনুযায়ী কাজের সংক্ষিপ্ত তালিকা

| ফাইল/অংশ | কী পরিবর্তন হবে |
|---|---|
| `shared/components/ui/SearchInput.tsx` | Input/debounce behavior standard করা |
| `shared/hooks/useDebounce.ts` | Generic debounce behavior যাচাই |
| `shared/hooks/useSearchParams.ts` | URL search state consistent করা |
| `shared/hooks/useTableSearchParams.ts` | Search/page reset এবং query param preservation |
| `shared/components/ui/DataTableSection.tsx` | Initial বনাম background loading আলাদা করা |
| `shared/components/ui/Table.tsx` | Cached rows রেখে background update support |
| `shared/components/ui/MemberSelector.tsx` | Canonical cache-first member hook ব্যবহার নিশ্চিত |
| `user-management/hooks/useTenantMembers.ts` | Local-first, remote enrichment, safe merge, cache seed |
| `user-management/hooks/usePrefetchTenantMembers.ts` | Tenant member cache warm policy |
| `user-management/hooks/useAllMembers.ts` | Duplicate cache strategy দূর/সমন্বয় |
| `user-management/hooks/useMembers.ts` | Paginated server search ও previous data behavior যাচাই |
| `user-management/api/userManagement.api.ts` | Existing API ও AbortSignal handling যাচাই |
| `user-management/query/user.querykey.ts` | Tenant-scoped cache key consistency |
| `shared/constants/queryKeys.ts` | Canonical query key export consistency |
| `tenant/query/tenant.invalidation.ts` | Membership mutation-এর cache invalidation |
| `app/layouts/Dashboard.layout.tsx` | Tenant selection-এর পরে cache warm |
| `user-management/components/MembersTable.tsx` | Server pagination রেখে stable search |
| `deposit/pages/DepositAddPage.tsx` | Cache-first instant member search, background enrichment ও local pagination |
| `meal-entry/pages/MembersMealSummaryPage.tsx` | Stable server-side search |
| `rice/components/RiceSummaryTable.tsx` | Stable search/summary state |
| `meal-planning/pages/MealPlanningPage.tsx` | Debounced cursor search smooth করা |
| `meal-planning/components/MealPlanningTable.tsx` | Background update-এ rows ধরে রাখা |
| `payment-method/components/PaymentMethodTable.tsx` | Local search/page reset consistency |
| `my-profile/components/MonthlyMealHistoryTable.tsx` | Local date search/page clamp |
| `settlement/pages/SettlementListPage.tsx` | Server search ও filters consistent রাখা |
| `settlement/components/SettlementTable.tsx` | Shared stable table search |
| `notice/components/NoticeTable.tsx` | Shared stable table search |
| `egg/hooks/useEggSummaryTable.ts` | Server search ও query state যাচাই |
| `egg/components/EggSummaryTable.tsx` | Shared stable table search |
| `deposit/components/DepositTable.tsx` | Shared stable table search |
| `expense/components/ExpenseTable.tsx` | Shared stable table search |
| `khala-bill/components/KhalaBillTable.tsx` | Shared stable table search |
| `current-bill/components/CurrentBillTable.tsx` | Shared stable table search |
| `party-expense/hooks/usePartyExpenseTable.ts` | Server search state consistency |
| `party-expense/components/table/PartyExpenseTable.tsx` | Shared stable table search |
| `settlement-confirmation/components/SettlementConfirmationTable.tsx` | Search নেই; pagination regression check |
| `rice/hooks/useRiceSummaryTable.tsx` | প্রকৃত path verify করে update |

---

## ৬. Implementation-এর সময় যেসব নিয়ম ভাঙা যাবে না

1. **Backend change নয়।** API endpoint, request params, response shape বা server code পরিবর্তন করা যাবে না।
2. **Tenant isolation বাধ্যতামূলক।** Cache key ও cache update tenant-scoped হবে।
3. **MemberSelector-এর existing form behavior অক্ষুণ্ণ থাকবে।** Single/multiple selection, Select All এবং selected IDs।
4. **MembersTable server pagination বজায় রাখবে।** পুরো tenant member list এনে table paginate করা যাবে না।
5. **বড় record table localize করা যাবে না।** Expense/DepositTable/Settlement/Notice ইত্যাদির server pagination থাকবে। Deposit Add-এর member-directory search কেবল পরবর্তী explicit user request-এর exception।
6. **React Query-ই server cache-এর source।** নতুন Zustand search store তৈরি করা যাবে না।
7. **SearchInput-এ business logic নয়।** API, cache merge বা domain filtering shared input component-এ রাখা যাবে না।
8. **Query key-তে tenant context থাকবে।** অন্য tenant-এর cache কখনো reuse করা যাবে না।
9. **Background fetch UI block করবে না।** Cached data থাকলে সেটি সরিয়ে skeleton দেখানো যাবে না।
10. **Existing filters ও pagination অক্ষুণ্ণ থাকবে।** Search update-এ অন্য URL params মুছে ফেলা যাবে না।
11. **Mutation-এর পরে cache consistency নিশ্চিত করতে হবে।** Member role/remove/add/invite acceptance-এর পরে সঠিক invalidation/update।
12. **অপ্রয়োজনীয় refactor নয়।** Search standardization ছাড়া auth, RBAC, payment, settlement বা business logic স্পর্শ করা যাবে না।

---

## ৭. প্রস্তাবিত কাজের ক্রম

| ক্রম | Phase | সম্পন্ন হওয়ার শর্ত |
|---:|---|---|
| 1 | Phase 0 | সব search location inventory ও strategy নির্ধারিত |
| 2 | Phase 1 | Shared input ও URL state standard |
| 3 | Phase 2 | Tenant member cache নির্ভরযোগ্য |
| 4 | Phase 3 | সব MemberSelector cache-first |
| 5 | Phase 4 | Standalone member search page stable |
| 6 | Phase 5 | সব DataTableSection search stable |
| 7 | Phase 6 | Cursor/local/special search ঠিক |
| 8 | Phase 7 | Custom search/autocomplete audit complete |
| 9 | Phase 8 | Tests ও regression pass |

**প্রতিটি Phase আলাদাভাবে implement ও verify করতে হবে।** একসঙ্গে সব module পরিবর্তন না করে Phase শেষে TypeScript check, lint এবং সংশ্লিষ্ট feature test চালাতে হবে।

---

## ৮. Final Acceptance Criteria

এই কাজ সম্পন্ন বলা যাবে তখনই যখন:

- [ ] অ্যাপের প্রতিটি বিদ্যমান search location inventory-তে আছে।
- [ ] প্রতিটি search-এর strategy স্পষ্টভাবে নির্ধারিত।
- [ ] MemberSelector cache-first local search করে।
- [ ] MemberSelector-এর remote search background-এ চলে।
- [ ] Remote result duplicate ছাড়া tenant member cache-এ merge হয়।
- [ ] Cache না থাকলেও remote result হারিয়ে যায় না।
- [ ] Member mutation-এর পরে cache stale হয়ে পড়ে থাকে না।
- [ ] Tenant switch-এ data leak হয় না।
- [ ] MembersTable ও বড় tables server pagination বজায় রাখে।
- [ ] Search input typing-এর সময় focus হারায় না।
- [ ] Background fetch-এর জন্য পুরোনো rows অকারণে hide হয় না।
- [ ] Empty result হলেও search input থাকে।
- [ ] Cursor pagination, filters, summary, RBAC এবং row actions ঠিক থাকে।
- [ ] Custom search/autocomplete-এর কোনো location বাদ পড়ে না।
- [ ] Backend-এর কোনো file পরিবর্তন করা হয়নি।
- [ ] TypeScript, lint এবং সংশ্লিষ্ট regression tests pass করে।

**চূড়ান্ত UX:** ব্যবহারকারী টাইপ করবে, cached result সঙ্গে সঙ্গে দেখবে; প্রয়োজন হলে Backend নীরবে আরও data আনবে; নতুন data cache-এ যুক্ত হবে; এবং পুরো প্রক্রিয়ায় search input বা page অকারণে loading state-এ আটকে থাকবে না।
