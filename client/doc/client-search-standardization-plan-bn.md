# Client-Wide Search Standardization Plan
## Smart Mess Management System

**Branch:** `module/monthly-settlement-payments`  
**Scope:** `client/src` only  
**Backend:** No backend changes required; existing search APIs and query parameters will be reused.  
**Goal:** Apply the proven MemberSelector search experience consistently across the client while keeping the UI visually stable during typing, fetching, empty results, and pagination.

---

## 1. Objective

Standardize search behavior across all client modules without forcing every module into an identical data-fetching strategy.

The expected experience:

- Typing must remain responsive; the input must never lose focus or jump backward.
- Search input, filters, summaries, table container, and pagination must not repeatedly disappear and reappear.
- Existing table dimensions should remain stable while new search results are loading.
- Only the data area should update.
- Previous data should remain visible during background refetches where it is safe and meaningful.
- A small, non-blocking loading indicator should communicate that results are updating.
- Empty and error states should occupy the data area, not remove the search controls.
- Search must preserve existing tenant isolation, RBAC, query keys, API contracts, and URL behavior.

**Important:** “Stable UI” does not mean every table must have a permanently fixed height. Use a consistent minimum data-area height or a fixed/max-height scroll region where appropriate. Avoid arbitrary fixed heights that create excessive whitespace on short pages.

---

## 2. Current Architecture Findings

The current client already has several useful search patterns:

| Pattern | Existing implementation | Intended use |
|---|---|---|
| Shared debounced input | `shared/components/ui/SearchInput.tsx` | Standard text search input |
| URL-backed table search | `shared/hooks/useTableSearchParams.ts` | Server-paginated list pages |
| Generic URL search | `shared/hooks/useSearchParams.ts` | Member selector / custom URL key |
| Tenant member search | `modules/user-management/hooks/useTenantMembers.ts` | Local cached filtering + remote search |
| Cursor-based search | `modules/meal-planning/pages/MealPlanningPage.tsx` | Meal planning with cursor reset |
| Local client-side filtering | `modules/payment-method/components/PaymentMethodTable.tsx` and `modules/my-profile/components/MonthlyMealHistoryTable.tsx` | Small datasets already fetched by the client |
| Shared table section | `shared/components/ui/DataTableSection.tsx` | Common search + summary + table + pagination layout |

### Current issues identified from the branch

1. `DataTableSection.tsx` conditionally removes the summary while `isPending` is true and replaces the table with a skeleton. This can shift the vertical layout during a search refetch.
2. `DataTableSection.tsx` does not currently expose a distinct background-fetching state to the search/table area.
3. `Table.tsx` has loading, error, and empty branches that replace the entire table. This is acceptable for the initial load, but should not be used to replace already-visible data on every background search.
4. `DepositAddPage.tsx` returns an `EmptyState` before rendering `SearchInput` when the current member result is empty. This can remove the search box precisely when the user needs it to recover from an empty search.
5. `MembersMealSummaryPage.tsx`, `MembersTable.tsx`, and `RiceSummaryTable.tsx` render the search input separately and replace their data region with a skeleton whenever `isPending` is true. Their initial-load and background-refetch states need to be distinguished.
6. `MealPlanningPage.tsx` already has a local debounced search and cursor reset. It should retain its cursor-based behavior rather than being rewritten as a page-number search.
7. `PaymentMethodTable.tsx` filters already-fetched data locally. It should keep that behavior unless the dataset grows enough to require server-side pagination/search.
8. `MonthlyMealHistoryTable.tsx` filters already-loaded meal history locally. It should retain local filtering and reset/clamp pagination when the filtered result count changes.
9. `MemberSelector.tsx` is the reference implementation for tenant member search. Preserve its local filtering + remote search behavior and tenant-aware query keys.

---

## 3. Target Search UX Contract

Every search-enabled screen should follow these rules.

### 3.1 Search input

- Use the shared `SearchInput` component.
- Keep the input mounted while search results change.
- Keep controlled input state synchronized with the URL or page state.
- Use debounce for server-backed list searches where appropriate.
- Use immediate local filtering for already-loaded datasets and member selection where it is already implemented.
- Never allow a stale debounced value to overwrite a newer external value.
- Do not add a second debounce layer if the search hook already debounces.

### 3.2 Data area

- Keep a stable wrapper around the table/list region.
- Use a consistent `min-height` appropriate to the component (for example, the existing `min-h-[30em]` pattern in MealPlanningTable).
- For selectors and long member lists, use a bounded scroll container.
- During background fetching, retain previous data when the query design supports it.
- Use a subtle updating indicator or overlay; do not replace the entire page section with a large skeleton after every keystroke.
- Initial loading may still use the existing skeleton.
- Empty and error states must render inside the stable data wrapper.

### 3.3 Summary and pagination

- Keep summary areas mounted during background fetching.
- Show the latest known summary while results are updating, or use a stable placeholder if the summary is tied to the current filtered result.
- Avoid removing a summary conditionally just because a background refetch started.
- Keep pagination in a stable footer area.
- Reset page to the first page when the search term changes.
- Clamp or reset the current page if local filtering reduces the total number of pages.

### 3.4 Data correctness

- Keep the existing backend search parameters and response contracts.
- Keep tenant ID in every tenant-scoped query key.
- Do not use one tenant's cached results in another tenant's selector.
- Preserve server-provided filtering and pagination; do not silently replace them with client-side filtering.
- Do not duplicate backend authorization or business rules in the client.

---

## 4. Phase-Based Implementation

## Phase 0 — Search Inventory and Baseline

**Purpose:** Establish the complete list of search surfaces before changing behavior.

### Files to inspect

- `client/src/shared/components/ui/SearchInput.tsx`
- `client/src/shared/components/ui/DataTableSection.tsx`
- `client/src/shared/components/ui/Table.tsx`
- `client/src/shared/hooks/useDebounce.ts`
- `client/src/shared/hooks/useTableSearchParams.ts`
- `client/src/shared/hooks/useSearchParams.ts`
- `client/src/shared/components/ui/MemberSelector.tsx`

### Search-enabled module files identified

**Shared table section consumers:**

- `client/src/modules/notice/components/NoticeTable.tsx`
- `client/src/modules/egg/components/EggSummaryTable.tsx`
- `client/src/modules/expense/components/ExpenseTable.tsx`
- `client/src/modules/deposit/components/DepositTable.tsx`
- `client/src/modules/khala-bill/components/KhalaBillTable.tsx`
- `client/src/modules/settlement/components/SettlementTable.tsx`
- `client/src/modules/current-bill/components/CurrentBillTable.tsx`
- `client/src/modules/payment-method/components/PaymentMethodTable.tsx`
- `client/src/modules/my-profile/components/MonthlyMealHistoryTable.tsx`
- `client/src/modules/party-expense/components/table/PartyExpenseTable.tsx`

**Standalone search input consumers:**

- `client/src/modules/deposit/pages/DepositAddPage.tsx`
- `client/src/modules/meal-entry/pages/MembersMealSummaryPage.tsx`
- `client/src/modules/user-management/components/MembersTable.tsx`
- `client/src/modules/rice/components/RiceSummaryTable.tsx`
- `client/src/modules/meal-planning/components/MealPlanningTable.tsx`
- `client/src/shared/components/ui/MemberSelector.tsx`

**Additional search-related page/hook files:**

- `client/src/modules/settlement/pages/SettlementListPage.tsx`
- `client/src/modules/egg/hooks/useEggSummaryTable.ts`
- `client/src/modules/party-expense/hooks/usePartyExpenseTable.ts`
- `client/src/modules/rice/hooks/useRiceSummaryTable.ts` — verify actual path/name in the current branch before editing; the initially referenced path was not found.
- `client/src/modules/meal-planning/pages/MealPlanningPage.tsx`

### Tasks

1. Search the complete `client/src` tree for `SearchInput`, `DataTableSection`, `useTableSearchParams`, `useSearchParamsOnly`, `useDebounce`, and direct `search` state.
2. Add any newly discovered search surfaces to this inventory before implementation.
3. Record whether each search is server-side, local, cursor-based, or selector-based.
4. Do not modify files in this phase.

**Completion criteria:** No search surface is changed or missed without being classified.

---

## Phase 1 — Shared Search Input and Search State

**Goal:** Make the search input behavior consistent and safe for every consumer.

### Primary files

1. `client/src/shared/components/ui/SearchInput.tsx`
2. `client/src/shared/hooks/useDebounce.ts`
3. `client/src/shared/hooks/useTableSearchParams.ts`
4. `client/src/shared/hooks/useSearchParams.ts`

### Required updates

**`SearchInput.tsx`**
- Keep the already-fixed `debounce={false}` behavior.
- Review controlled/uncontrolled synchronization so an old debounced value cannot overwrite a newer external `value`.
- Keep the input mounted and preserve focus while parent data changes.
- Consider adding an explicit `isLoading`/`isSearching` visual prop only if the design needs it; do not make the input itself responsible for fetching.
- Preserve existing placeholder animation and `Input` component API.

**`useDebounce.ts`**
- Keep this as a generic value debounce hook.
- Do not add URL state or API responsibilities to it.
- Verify timer cleanup and behavior when the value changes quickly or the component unmounts.

**`useTableSearchParams.ts`**
- Keep URL query parameters as the source of truth for table list pages.
- Preserve unrelated URL parameters.
- Ensure a new search resets pagination to the configured default page.
- Keep the existing `replace: true` behavior for typing so browser history is not filled with every character.
- Avoid unnecessary URL updates when the normalized value has not changed.

**`useSearchParams.ts`**
- Keep custom query-key support (`memberSearch`).
- Preserve unrelated query parameters.
- Keep immediate updates for MemberSelector (`debounce={false}`).
- Do not merge this hook with table pagination behavior; they serve different use cases.

**Completion criteria**
- No input jump-back or lost focus.
- No duplicate debounce.
- URL-backed search and custom-key search continue to work.
- Existing MemberSelector behavior remains unchanged.

---

## Phase 2 — Stable Shared Table Layout

**Goal:** Fix layout shifts centrally for all `DataTableSection` consumers.

### Primary files

1. `client/src/shared/components/ui/DataTableSection.tsx`
2. `client/src/shared/components/ui/Table.tsx`
3. `client/src/shared/components/feedback/TableLoadingState.tsx`
4. `client/src/shared/components/feedback/EmptyState.tsx`
5. `client/src/shared/components/feedback/ErrorState.tsx`

### Required updates

**`DataTableSection.tsx`**
- Keep the search row mounted at all times.
- Keep the summary area in a stable position; do not remove it during background fetching.
- Distinguish initial loading from background fetching.
- Add a stable wrapper around the table/data region with a suitable minimum height.
- Keep pagination in a stable footer region.
- Expose a background-fetching indicator to the table area.
- Keep children (such as modals) mounted as they are now.
- Do not force every consumer to duplicate the same loading overlay markup.

**`Table.tsx`**
- Preserve the existing initial loading, error, and empty-state behavior for screens that need it.
- Support a background updating presentation that does not replace the existing rows.
- Keep the table wrapper dimensions stable where appropriate.
- Do not add search state or API logic to the generic Table component.

**Feedback components**
- Review their height/spacing so switching between table, empty, and error states does not collapse the whole page.
- Prefer layout classes supplied by the stable parent wrapper rather than hardcoding a universal height in every feedback component.

**Completion criteria**
- All `DataTableSection` consumers inherit the stable layout.
- Search, summary, table area, and pagination do not jump vertically during a background search.
- Initial loading still has a clear skeleton.

---

## Phase 3 — Migrate Standalone Server-Backed Search Screens

**Goal:** Apply the shared stable search/data layout to screens that currently implement it independently.

### Files

1. `client/src/modules/deposit/pages/DepositAddPage.tsx`
2. `client/src/modules/meal-entry/pages/MembersMealSummaryPage.tsx`
3. `client/src/modules/user-management/components/MembersTable.tsx`
4. `client/src/modules/rice/components/RiceSummaryTable.tsx`

### Required updates

**`DepositAddPage.tsx`**
- Render SearchInput regardless of whether the current result set is empty.
- Move the empty state into the table/data region.
- Keep the search input available after a zero-result search.
- Distinguish initial loading from background refetch.
- Keep pagination and action behavior intact.

**`MembersMealSummaryPage.tsx`**
- Keep SearchInput mounted.
- Keep previous table rows during background refetch where supported.
- Use a stable table wrapper and non-blocking updating indicator.
- Keep the existing server pagination and query contract.

**`MembersTable.tsx`**
- Keep SearchInput mounted.
- Do not replace the full table with a skeleton on every background search.
- Preserve existing member actions, RBAC, and pagination.

**`RiceSummaryTable.tsx`**
- Keep search and summary positions stable.
- Avoid removing summary cards during background search.
- Preserve Pay All Due visibility rules and existing permissions.
- Keep table and pagination in stable regions.

**Completion criteria**
- Search remains available with zero matches.
- No full-page/table skeleton flash for each search keystroke.
- Existing permissions, mutations, and query behavior remain unchanged.

---

## Phase 4 — Special Search Strategies

**Goal:** Standardize the visual behavior without breaking each module's data strategy.

### A. Cursor-based search

Files:
- `client/src/modules/meal-planning/pages/MealPlanningPage.tsx`
- `client/src/modules/meal-planning/components/MealPlanningTable.tsx`

Tasks:
- Keep the existing 300ms debounce unless testing shows it should be aligned with the shared standard.
- Preserve cursor reset when the search term or meal type changes.
- Keep the existing `isUpdating`/fetching overlay pattern.
- Keep the table wrapper's minimum height.
- Avoid replacing visible results with the initial skeleton during background search.
- Keep next/previous cursor actions disabled while updating.

### B. Local filtering of already-loaded data

Files:
- `client/src/modules/payment-method/components/PaymentMethodTable.tsx`
- `client/src/modules/my-profile/components/MonthlyMealHistoryTable.tsx`

Tasks:
- Keep local filtering; do not add unnecessary API calls.
- Keep the search input mounted.
- Reset or clamp pagination when the filtered result count changes.
- Keep empty state inside the stable data region.
- For PaymentMethodTable, verify that local pagination remains correct after filtering.

### C. Member selector search

Files:
- `client/src/shared/components/ui/MemberSelector.tsx`
- `client/src/modules/user-management/hooks/useTenantMembers.ts`
- `client/src/modules/user-management/api/userManagement.api.ts`
- `client/src/modules/user-management/query/user.querykey.ts`

Tasks:
- Treat MemberSelector as the reference behavior.
- Preserve local cached filtering plus remote search.
- Preserve tenant ID in query keys and tenant-aware request headers.
- Keep the member list container height bounded and scrollable.
- Keep the search box and selection controls stable when result count changes.
- Preserve selected IDs when the visible filtered member list changes.
- Do not change backend search rules or API response contracts.

**Completion criteria**
- Cursor search, local filtering, and member selector all follow the same stable visual contract without sharing an unsuitable data-fetching strategy.

---

## Phase 5 — Remaining Search Surface Audit

**Goal:** Find search controls that are not currently using `SearchInput` or were not surfaced by the initial code search.

### Audit locations

Search the entire `client/src/modules/**` tree for:
- `type="search"`
- `Search` icon used beside an input
- `search` / `setSearch` state
- `filter` / `setFilter` state where the filter is text-based
- `useDebounce`
- `useSearchParams`
- `URLSearchParams`
- `.filter(` with a text query
- API hook arguments named `search`, `keyword`, or `query`

### Tasks

1. Identify all text-search controls, including modal searches, dropdown/autocomplete searches, and nested table filters.
2. Classify each as server-side, local, cursor-based, or autocomplete.
3. Reuse `SearchInput` only where the control is genuinely a search field; do not replace specialized combobox/autocomplete components blindly.
4. Apply the stable input/data-region behavior.
5. Keep date, status, role, and other structured filters as filters; do not convert them into text search.

**Completion criteria:** Every text-search surface is documented and either migrated or explicitly excluded with a reason.

### Phase 5 Audit Results

The full `client/src/modules` audit found no additional text-search control outside the surfaces inventoried in Phase 0. No direct `type="search"` input, standalone search-icon input, or unclassified modal/autocomplete search was found.

| Search surface | Classification | Outcome |
|---|---|---|
| `NoticeTable`, `EggSummaryTable`, `ExpenseTable`, `DepositTable`, `KhalaBillTable`, `SettlementTable`, `CurrentBillTable`, and `PartyExpenseTable` | Server-side, URL-backed | Uses `SearchInput` through `DataTableSection`; stable layout is provided by the shared section. |
| `DepositAddPage`, `MembersMealSummaryPage`, `MembersTable`, and `RiceSummaryTable` | Server-side, URL-backed | Uses `SearchInput`; migrated to keep the controls mounted and retain prior rows while fetching where the query supports it. |
| `MealPlanningPage` / `MealPlanningTable` | Cursor-based | Uses debounced search, resets cursors on search/meal changes, and retains prior results within the same tenant, session, and meal. |
| `PaymentMethodTable` and `MonthlyMealHistoryTable` | Local filtering of loaded data | Keeps filtering client-side and clamps pagination when the filtered page range shrinks. |
| `MemberSelector` / `useTenantMembers` | Tenant-scoped selector (local cache + remote search) | Uses the custom `memberSearch` URL key and tenant-aware query keys; selected IDs remain independent of visible filtered results. |

#### Explicit exclusions

- `AuditLogFilterFields` uses numeric-only Actor ID / Entity ID inputs, dates, and fixed-option selects. These are structured filters, not free-text search.
- `SettlementFilterFields` uses status/payment-method selects, date fields, and sort controls. These remain structured filters.
- `SettlementConfirmationTable` reads pagination state but renders no search input and applies no text search.
- `useAllMembers(search?)` exposes an API/query capability, but its current call site does not provide a search term or render a search control. It is not an active search surface.
- Other `.filter()` matches in the audited tree filter statuses, permissions, deleted records, or fixed option lists; none uses a free-text query.

---

## Phase 6 — Verification and Regression Testing

### Functional checks

- Type quickly, pause, and continue typing.
- Clear the search input.
- Search for a matching result.
- Search for a value with no matches.
- Search while the API request is pending.
- Change pages, then change the search term.
- Switch tenants and verify no previous tenant's member results appear.
- Open and close member selector modals and verify search state behavior.
- Verify selected members remain selected when filtering hides them.
- Verify cursor-based meal planning resets its cursor correctly.

### Visual checks

- Search input does not move or lose focus.
- Summary area does not disappear during background refetch.
- Table region does not collapse when result count changes.
- Pagination does not jump unexpectedly.
- Empty/error/loading states occupy the same data region.
- No horizontal layout overflow is introduced on mobile.
- Reduced-motion/accessibility behavior remains acceptable.

### Technical checks

- Run TypeScript build/typecheck.
- Run ESLint.
- Run relevant frontend tests.
- Inspect React Query Devtools/network requests for duplicate calls.
- Confirm tenant ID remains part of tenant-scoped query keys.
- Confirm no server files or API contracts were changed.

---

## 5. Files Expected to Change

### Core shared files

- `client/src/shared/components/ui/SearchInput.tsx`
- `client/src/shared/components/ui/DataTableSection.tsx`
- `client/src/shared/components/ui/Table.tsx`
- `client/src/shared/hooks/useDebounce.ts` — only if review identifies a real issue
- `client/src/shared/hooks/useTableSearchParams.ts`
- `client/src/shared/hooks/useSearchParams.ts`
- Relevant feedback components only if required by the stable layout.

### Module files

- `client/src/modules/deposit/pages/DepositAddPage.tsx`
- `client/src/modules/meal-entry/pages/MembersMealSummaryPage.tsx`
- `client/src/modules/user-management/components/MembersTable.tsx`
- `client/src/modules/rice/components/RiceSummaryTable.tsx`
- `client/src/modules/meal-planning/pages/MealPlanningPage.tsx`
- `client/src/modules/meal-planning/components/MealPlanningTable.tsx`
- `client/src/modules/payment-method/components/PaymentMethodTable.tsx`
- `client/src/modules/my-profile/components/MonthlyMealHistoryTable.tsx`
- `client/src/modules/settlement/pages/SettlementListPage.tsx` — only if the audit finds a layout/search issue; keep settlement filters intact.
- `client/src/modules/settlement-confirmation/components/SettlementConfirmationTable.tsx` — pagination currently exists without a text search control; do not add search unless product requirements call for it.
- Existing `DataTableSection` consumers listed in Phase 0 should be regression-tested; most should benefit from the shared component update without individual rewrites.

### Member search files to preserve

- `client/src/shared/components/ui/MemberSelector.tsx`
- `client/src/modules/user-management/hooks/useTenantMembers.ts`
- `client/src/modules/user-management/api/userManagement.api.ts`
- `client/src/modules/user-management/query/user.querykey.ts`

These should only change if the audit reveals a concrete issue. Do not refactor the already-working member search just for stylistic uniformity.

---

## 6. Recommended Folder/Architecture Outcome

No new search module or global store is required. Keep the existing structure and responsibilities:

```text
client/src/
├── shared/
│   ├── components/
│   │   └── ui/
│   │       ├── SearchInput.tsx
│   │       ├── DataTableSection.tsx
│   │       └── Table.tsx
│   └── hooks/
│       ├── useDebounce.ts
│       ├── useTableSearchParams.ts
│       └── useSearchParams.ts
└── modules/
    └── <feature>/
        ├── components/
        ├── hooks/
        ├── pages/
        └── query/
```

Responsibilities:

- `SearchInput`: input presentation and optional debounce.
- Search hooks: URL/local search state and pagination reset.
- Feature hooks: API/query behavior and feature-specific filtering.
- `DataTableSection`: shared search + summary + stable data area + pagination layout.
- `Table`: render rows, initial loading, empty/error state, and optional background updating presentation.
- Feature components: retain domain-specific actions, filters, columns, and permissions.

---

## 7. Non-Goals / Safety Rules

- Do not change backend code, endpoints, query names, or response shapes.
- Do not rewrite all search into client-side filtering.
- Do not remove server-side pagination.
- Do not put API calls inside `SearchInput`.
- Do not put tenant-specific search results into a global unscoped cache.
- Do not change query keys without reviewing invalidation helpers.
- Do not clear selected member IDs just because a search hides those members.
- Do not replace all loading states with one universal spinner.
- Do not change RBAC, permissions, settlement rules, or business logic.
- Do not make unrelated UI redesigns while implementing search stability.

---

## 8. Recommended Execution Order

1. Phase 0 — finish inventory.
2. Phase 1 — stabilize shared input and URL search state.
3. Phase 2 — stabilize `DataTableSection` and `Table`.
4. Phase 3 — migrate standalone server-backed pages.
5. Phase 4 — verify cursor/local/member-selector strategies.
6. Phase 5 — complete the full search surface audit.
7. Phase 6 — regression, typecheck, lint, and visual verification.

**Implementation rule:** Complete and verify one phase before moving to the next. Avoid a single large refactor across every module.
