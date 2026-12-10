# Settlement & Settlement Confirmation — Client Implementation Plan

## 1. Project Objective

Complete the existing Client implementation of Settlement and Settlement Confirmation so that every supported Server route, response, policy action, and workflow is correctly integrated.

**Server is the single source of truth.**

The Client must:

- Implement every relevant Server route.
- Use Server-provided `allowedActions` for settlement-specific actions.
- Never infer action authorization from `payerId`, `payeeId`, or user role.
- Preserve all existing working features and reusable components.
- Avoid unnecessary rewrites, duplicate APIs, duplicate constants, and duplicate query keys.
- Maintain tenant and meal-session isolation.
- Be production-ready, type-safe, and tested.

## 2. Mandatory Instructions for Copilot

Before starting any phase:

1. Read this entire document.
2. Inspect the current branch and working tree:
   - `git status --short`
   - `git diff`
   - Existing implementation under `client/src/modules/settlement/`
   - Existing implementation under `client/src/modules/settlement-confirmation/`
   - Existing My Profile settlement integration.
   - Existing API constants, query keys, hooks, permissions, and realtime handlers.
3. Inspect the corresponding Server routes, validation schemas, policy, service, and response serializers.
4. Search all usages of every component, hook, type, constant, and API method before modifying it.
5. Use the existing architecture and coding patterns.

### Strict restrictions

- Modify files under `client/src/` only.
- Do not modify Server files.
- Do not modify `client/PLAN.md` or existing `AGENTS.md`.
- Do not delete existing working code without proving it is unused.
- Do not rename or break existing public exports unnecessarily.
- Do not replace existing components with newly created alternatives.
- Do not introduce a new query-key system.
- Do not create raw React Query keys outside the existing `queryKeys` architecture.
- Do not generate a new idempotency key inside every `mutationFn` invocation.
- Do not implement authorization decisions on the Client.
- Do not change the existing initial self-service payment creation flow.
- Do not modify unrelated modules or fix unrelated lint errors.

If a requested feature is already implemented correctly, preserve it and report it as completed.

If the actual local working tree differs from the repository snapshot, inspect the local implementation and reconcile it before making changes. Never overwrite uncommitted user work.

## 3. Verified Server API Contract

Use the following Server routes as the authoritative contract.

### 3.1 Settlement routes

| Method | Endpoint                                     | Purpose                                                        |
| ------ | -------------------------------------------- | -------------------------------------------------------------- |
| POST   | `/settlements/self-service/from-calculation` | Initial member self-service creation                           |
| POST   | `/settlements/from-calculation`              | Manager creation from calculation                              |
| POST   | `/settlements`                               | Manager settlement creation                                    |
| GET    | `/settlements`                               | Manager settlement list                                        |
| GET    | `/settlements/summary`                       | Settlement summary                                             |
| GET    | `/settlements/my`                            | Current user's settlement records                              |
| GET    | `/settlements/:id`                           | Settlement details                                             |
| PATCH  | `/settlements/:id`                           | Update settlement                                              |
| POST   | `/settlements/:id/cancel`                    | Cancel settlement                                              |
| POST   | `/settlements/:id/resolve-dispute`           | Resolve dispute                                                |
| POST   | `/settlements/:id/escalate-dispute`          | Escalate dispute                                               |
| POST   | `/settlements/:id/new-attempt`               | Create a new payment attempt                                   |
| DELETE | `/settlements/:id`                           | Server route exists; deletion is not supported and returns 409 |

Important:

- Preserve the existing self-service creation workflow.
- Do not use DELETE as a normal Client operation.
- `GET /settlements/:id` is manager-access restricted. Member-side details must use `GET /settlements/my` and its returned records.
- The Server's `allowedActions` field is authoritative.

### 3.2 Settlement Confirmation routes

| Method | Endpoint                                                          | Purpose                             |
| ------ | ----------------------------------------------------------------- | ----------------------------------- |
| GET    | `/settlement-confirmations/my`                                    | Current user's confirmation records |
| GET    | `/settlement-confirmations/confirmation/:id`                      | Single confirmation record          |
| GET    | `/settlement-confirmations/:settlementId/history`                 | Settlement confirmation history     |
| POST   | `/settlement-confirmations/:settlementId/mark-paid`               | Mark payment as paid                |
| POST   | `/settlement-confirmations/:settlementId/confirm-received`        | Confirm received payment            |
| POST   | `/settlement-confirmations/:settlementId/approve-manager-payment` | Admin approval                      |
| POST   | `/settlement-confirmations/:settlementId/reject`                  | Reject confirmation                 |
| POST   | `/settlement-confirmations/:settlementId/dispute`                 | Dispute confirmation                |

The Server also retains a legacy `GET /settlement-confirmations/:settlementId` route. The Client must use the canonical `/history` endpoint.

### 3.3 Server settlement actions

The Client must define a matching shared action constant/type:

- `UPDATE`
- `CANCEL`
- `MARK_PAID`
- `CONFIRM_RECEIVED`
- `ADMIN_APPROVE`
- `REJECT`
- `DISPUTE`
- `RESOLVE_DISPUTE`
- `ESCALATE_DISPUTE`
- `NEW_ATTEMPT`

The Client must not create alternative action names for Server authorization.

### 3.4 Confirmation action mapping

| Server allowedAction | Client action             |
| -------------------- | ------------------------- |
| `MARK_PAID`          | `mark-paid`               |
| `CONFIRM_RECEIVED`   | `confirm-received`        |
| `ADMIN_APPROVE`      | `approve-manager-payment` |
| `REJECT`             | `reject`                  |
| `DISPUTE`            | `dispute`                 |

The confirmation record action `ADMIN_APPROVED` is different from the request action `approve-manager-payment`.

Do not mix:

- Settlement policy actions.
- Confirmation request actions.
- Persisted confirmation record actions.
- Confirmation record statuses.

### 3.5 My Profile Server response

The Server My Profile settlement objects provide authoritative settlement information, including:

- `id`
- `status`
- `allowedActions`
- `attemptNumber`
- `previousAttemptId`
- `rootSettlementId`
- `resolutionType`
- `paymentProviderSnapshot`
- `accountLast4`

The profile may contain both:

- `settlement`
- `managerApprovalSettlement`

Use the corresponding settlement ID to match the authoritative record from `GET /settlements/my`.

Do not infer authorization from payer/payee IDs.

---

# 4. Implementation Phases

Complete exactly one phase at a time.

Do not start the next phase automatically.

## Phase 1 — Foundation & API Contract (C0)

# Status: COMPLETED

**Scope:** No UI changes.

### Tasks

1. Create a Client `SETTLEMENT_ACTION` constant matching the Server's `SETTLEMENT_ACTION`.
2. Create the corresponding `SettlementAction` type.
3. Include `NEW_ATTEMPT` and `ESCALATE_DISPUTE`.
4. Correct `CONFIRMATION_RECORD_ACTION.ADMIN_APPROVED`.
5. Separate:
   - Settlement actions.
   - Confirmation request actions.
   - Confirmation record actions.
6. Consolidate duplicate settlement and confirmation status constants.
7. Preserve existing exports through compatibility aliases/re-exports where necessary.
8. Change `ISettlement.allowedActions` from `string[]` to `SettlementAction[]`.
9. Add the nested settlement summary type to confirmation response types.
10. Include attempt-chain and payment-account metadata when supplied by Server.
11. Add endpoint constants:
    - `SETTLEMENT.MY`
    - `SETTLEMENT.ESCALATE_DISPUTE`
12. Correct confirmation history endpoint to:
    `/settlement-confirmations/:settlementId/history`
13. Ensure `getById` confirmation API method matches:
    `/settlement-confirmations/confirmation/:id`
14. Add `settlementApi.getMy()`.
15. Add `settlementApi.escalateDispute()`.
16. Create the `useMySettlements` query hook.
17. Create the `useEscalateSettlementDispute` mutation hook.
18. Ensure a usable confirmation-by-ID query hook exists; add one only if missing.
19. All session-scoped queries must require both `tenantId` and `mealSessionId`.
20. Use existing `queryKeys` and settlement invalidation helpers.

### Existing files to inspect first

- `client/src/shared/constants/api.ts`
- `client/src/shared/constants/queryKeys.ts`
- `client/src/shared/constants/settlement.constants.ts`
- `client/src/modules/settlement/types/settlement.types.ts`
- `client/src/modules/settlement/api/settlement.api.ts`
- `client/src/modules/settlement/query/settlement.querykey.ts`
- `client/src/modules/settlement-confirmation/types/settlementConfirmation.types.ts`
- `client/src/modules/settlement-confirmation/api/settlementConfirmation.api.ts`
- `client/src/modules/settlement-confirmation/query/settlementConfirmation.querykey.ts`
- Existing settlement and confirmation hooks.

### Completion criteria

- No UI behavior changes.
- All types match the Server contract.
- No duplicate source of truth remains for settlement actions/statuses.
- Existing imports and exports continue working.
- `getMy`, escalation, confirmation history, and confirmation-by-ID API foundations are available.
- Query enable conditions use tenant and meal-session context.
- TypeScript and related ESLint checks pass.

---

## Phase 2 — My Profile Settlement Integration (C1)

# Status: COMPLETED

**Scope:** My Profile settlement workflow.

### Tasks

1. Integrate `useMySettlements`.
2. Match:
   - `profile.settlement.id`
   - `profile.managerApprovalSettlement.id`
     with authoritative records returned by `GET /settlements/my`.
3. Use Server values for:
   - `status`
   - `allowedActions`
   - `attemptNumber`
   - `resolutionType`
   - Attempt-chain metadata.
4. Remove payer/payee-based action decisions from `getProfileSettlementState()`.
5. Update pending settlement state and My Profile banners using Server actions.
6. Show manager-payment approval only when `ADMIN_APPROVE` is present.
7. Pass the correct mapped actions into `SettlementConfirmationActionModal`.
8. Preserve the existing `MemberSettlementRequestModal`.
9. Preserve the initial self-service payment creation workflow.
10. Do not use a manager-only settlement details endpoint for member-side data.

### Important restriction

No settlement action may be displayed solely because:

- The current user matches `payerId`.
- The current user matches `payeeId`.
- The current user has a particular role.

The Server's `allowedActions` must determine action visibility.

### Completion criteria

- Member, manager, and admin profile states use authoritative Server data.
- Manager payer approval follows `ADMIN_APPROVE`.
- Existing initial self-service flow remains functional.
- Loading, empty, error, and retry states follow existing patterns.

---

## Phase 3 — Confirmation Workflow (C2)

# Status: COMPLETED

### Tasks

1. Remove the default all-actions behavior from `SettlementConfirmationActionModal`.
2. Require authoritative `allowedActions` from the settlement response whenever a settlement ID is known.
3. Map Server actions to the Client confirmation action names.
4. If only one action is allowed, hide the action selector and use that action directly.
5. Integrate `GET /settlement-confirmations/my`.
6. Integrate `GET /settlement-confirmations/confirmation/:id`.
7. Correct history API usage to `/history`.
8. Verify:
   - Mark Paid.
   - Confirm Received.
   - Admin Approve.
   - Reject.
   - Dispute.
9. Display `#settlementId` in confirmation history.
10. Display actor information in the history table/timeline.
11. Integrate nested settlement summary types and UI.
12. When a settlement ID is already known, do not ask the user to enter it again.
13. Keep manual Settlement ID input only as a fallback.
14. Preserve existing global success/error toast handling.

### Completion criteria

- No action is available by default without Server authorization.
- All confirmation endpoints are correctly integrated.
- Confirmation records show the related settlement and actor.
- Existing confirmation history pagination and UI patterns remain functional.

---

## Phase 4 — Dispute & Escalation Workflow (C3)

# Status: COMPLETED

### Tasks

1. Integrate `POST /settlements/:id/escalate-dispute`.
2. Integrate `useEscalateSettlementDispute`.
3. Add an `escalate` mode to `SettlementStatusActionModal`.
4. Reuse the existing reason textarea.
5. Add the escalation action button only when `ESCALATE_DISPUTE` exists in `allowedActions`.
6. Add live reference validation to the Resolve Dispute form.

Reference rules:

| Resolution outcome     | Reference |
| ---------------------- | --------- |
| `VERIFIED_COMPLETED`   | Required  |
| `REFUNDED_OR_REVERSED` | Required  |
| `CANCELLED_NO_PAYMENT` | Optional  |

7. Keep validation synchronized with Server policy.
8. Display only Server-authorized actions in My Profile's disputed banner.
9. Ensure escalation remains available when the Server reports that no eligible resolver exists.
10. Do not implement resolver eligibility or authorization independently on the Client.

### Completion criteria

- Escalation works through the Server endpoint.
- Resolve form validates reference requirements before submission.
- Server remains the final authorization authority.
- Existing dispute workflow is preserved.

---

## Phase 5 — New Attempt Lifecycle (C4)

# Status: COMPLETED

**Server dependency:** The Server's `NEW_ATTEMPT` eligibility policy and related tests must be verified as passing before enabling this workflow in production.

### Tasks

1. Show New Attempt only when `allowedActions` includes `NEW_ATTEMPT`.
2. Remove status/resolutionType-based permission inference.
3. Connect My Profile's Pay Again flow to `createNewAttempt`.
4. After a new attempt is created, reuse the existing Mark Paid workflow.
5. Do not change initial self-service payment creation.
6. Generate an idempotency key once per user intent/modal lifecycle.
7. Reuse the same key for retries of the same intent.
8. Do not generate a new key inside each `mutationFn` call.
9. Generate a new key only for a genuinely new user intent.
10. Display Attempt N badges in settlement list and details.
11. Display previous attempt and root settlement relationships.
12. Support navigation between linked attempts without breaking tenant/session scope.

### Completion criteria

- `NEW_ATTEMPT` visibility comes only from Server actions.
- Retry behavior is idempotent.
- Initial payment flow is unchanged.
- Attempt chain navigation is correct.
- New attempt creation refreshes related queries.

---

## Phase 6 — Settlement Details & History (C5)

# Status: COMPLETED

### Tasks

1. Update `SettlementDetailsModal` to load fresh data with `useSettlement(id)`.
2. Do not rely exclusively on a potentially stale list row.
3. Reuse existing:
   - Skeleton.
   - ErrorState.
   - EmptyState.
   - Retry patterns.
4. Display:
   - Settlement parties.
   - Payment information.
   - Balance snapshot.
   - Resolution details.
   - Attempt history.
   - Confirmation timeline.
5. Reuse `useSettlementConfirmationHistory`.
6. Reuse `ConfirmationTimeline`.
7. Show `paymentProviderSnapshot` in `SettlementPaymentInfo`.
8. Show `accountLast4` only when the Server provides it.
9. Add previous/root attempt navigation.
10. For member-side data, use `GET /settlements/my`; do not depend on manager-only details access.
11. Preserve existing detail components and visual patterns.

### Completion criteria

- Details display fresh Server data.
- Attempt and confirmation histories are visible.
- Sensitive full account details are never displayed.
- Member access does not depend on manager-only APIs.

---

## Phase 7 — Realtime & Query Cache (C6)

# Status: COMPLETED

### Tasks

1. Inspect the existing realtime resource constants and socket event handler.
2. Integrate the `SETTLEMENT` realtime resource.
3. Add the settlement resource to `invalidateRealtimeQueries`.
4. Reuse:
   - `invalidateSettlementQueries`
   - `invalidateSettlementConfirmationQueries`
5. Ensure relevant caches refresh:
   - Settlement list.
   - My settlements.
   - Settlement details.
   - My confirmation history.
   - Confirmation timeline.
   - My Profile.
   - Monthly calculation.
6. Verify cache invalidation after:
   - Create.
   - Mark Paid.
   - Confirm Received.
   - Admin Approve.
   - Reject.
   - Dispute.
   - Resolve Dispute.
   - Escalate Dispute.
   - New Attempt.
   - Cancel.
7. Do not create raw query keys.
8. Avoid unnecessary invalidation loops or duplicate refetches.
9. Preserve existing socket architecture.

### Completion criteria

- Two browser/session testing confirms updates appear without manual refresh.
- All affected queries are invalidated through existing helpers.
- No cross-tenant or cross-session cache leakage occurs.

---

## Phase 8 — Permissions, Accessibility & Final Cleanup (C7)

### A. Permission verification

Compare Client visibility with actual Server route middleware.

| Server access             | Client responsibility                           |
| ------------------------- | ----------------------------------------------- |
| `settlementManagerAccess` | Settlement management page                      |
| `settlementAllAccess`     | My settlements and general confirmation actions |
| `settlementAdminAccess`   | Manager payment approval                        |
| Server `allowedActions`   | Settlement-specific action buttons              |

Tasks:

1. Inspect `rolePermissions.ts`.
2. Compare ADMIN and MEMBER settlement permissions with Server route access.
3. Separate management-page permissions from confirmation-page permissions if required.
4. Preserve existing role permission conventions.
5. Never treat Client permission as Server authorization.
6. Never show an action without the Server's corresponding allowed action.

### B. Cleanup

1. Search for all usages before removing dead code.
2. Verify:
   - `useDeleteSettlement`
   - `settlementApi.delete`
   - DELETE endpoint integration.
3. Server DELETE returns 409; do not present it as a supported deletion feature.
4. Search all usages of `MyProfileSettlementAction.tsx`.
5. Remove only proven-unused code.
6. Remove duplicate constants and legacy action inference.
7. Replace clickable `<span onClick>` with accessible buttons.
8. Reuse existing components, hooks, utilities, and architecture.
9. Do not make unrelated cleanup changes.

### C. Final end-to-end verification

Verify all scenarios:

1. Member payer → Mark Paid → Manager Confirm → COMPLETED.
2. Manager payer → Admin approval.
3. Manager payer dispute → Admin resolves.
4. Payee rejects → DISPUTED.
5. All three dispute resolution outcomes.
6. Required and optional reference validation.
7. No eligible resolver → Escalation.
8. Cancelled settlement → New Attempt.
9. Idempotency retry.
10. Confirmation history: member and manager access.
11. Realtime synchronization in two browsers.
12. Open meal session: settlement UI hidden.
13. Closed meal session: required settlement UI visible.

### Completion criteria

- No unresolved TypeScript errors introduced by this implementation.
- No related ESLint errors.
- Relevant tests pass.
- All required workflows have been verified.
- No unrelated files or modules were changed.

---

# 5. Mandatory Completion Report After Every Phase

After completing a phase, Copilot must stop and provide this report:

## Phase [N] Completion Report

### 1. Implementation summary

- What was implemented.
- Which existing features were preserved.
- Which existing implementations were reused.

### 2. Exact changed files

List every added, modified, and deleted file with its purpose.

### 3. TypeScript

Run and report:

`npx tsc --noEmit`

Include the actual result. Do not claim success if it was not run.

### 4. ESLint

Run ESLint on all relevant changed files.

Report:

- Passed files.
- Failed files.
- Existing unrelated errors separately.

### 5. Tests

Run all relevant existing tests and any new tests added for this phase.

Report actual pass/fail counts.

### 6. Unresolved issues

List:

- Remaining work.
- Known limitations.
- Blocked requirements.
- Any behavior that could not be verified.

### 7. Scope verification

Confirm:

- Only `client/src/` files were modified.
- No Server files were modified.
- No unrelated module was changed.
- No existing working flow was unnecessarily rewritten.

## 6. Phase Approval Rule

After the completion report:

**STOP.**

Do not start the next phase automatically.

Wait for explicit user approval.

The user will issue commands such as:

- `Start Phase 1`
- `Start Phase 2`
- `Start Phase 3`

When the user requests a phase, implement only that phase from this document.

Do not implement future phases early.

## 7. Global Definition of Done

The implementation is complete only when:

- Every relevant Server route has a corresponding correct Client integration.
- Every request payload and response type matches the Server contract.
- Server `allowedActions` controls settlement action visibility.
- All session-scoped queries require tenant and meal-session context.
- Confirmation and settlement histories are complete.
- Dispute escalation and new attempt workflows work correctly.
- Realtime and query-cache behavior is verified.
- Permission visibility matches Server route access.
- All final workflow scenarios pass.
- No unrelated existing functionality has been broken.

**Priority: Correctness > preserving existing architecture > minimal targeted changes > visual enhancements.**
