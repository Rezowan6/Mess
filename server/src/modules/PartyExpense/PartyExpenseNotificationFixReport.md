# Party Expense / Notification Fix Report

Branch analyzed: `module/monthly-settlement-payments`

## Changed files

### `server/src/modules/PartyExpense/partyExpense.money.ts`
Added integer-cent allocation helpers:
- `toMoneyCents()` converts the DECIMAL amount to cents.
- `allocateMoneyCents()` splits cents deterministically and preserves the exact total.
- `formatMoneyCents()` produces the same two-decimal value shown to users.

### `server/src/modules/PartyExpense/partyExpense.service.ts`
Updated create/update member synchronization to persist the exact cent allocation instead of floating-point `amount / memberCount`.
Notification messages now use the exact amount assigned to each member, so history and notification cannot disagree because of floating-point rounding.
Update notification keys are deterministic from party-expense id, amount, description, and member IDs; retrying the same update cannot create another notification set.

### `server/src/modules/notification/notification.service.ts`
Added optional `messageByUserId` support to `createMany()` while keeping all existing callers compatible.

### `server/src/modules/notification/notificationOutbox.repository.ts`
Bulk outbox inserts now use `ignoreDuplicates: true`. Existing event-key uniqueness remains the source of idempotency, so retrying after a partial 500–1000 recipient insert does not create duplicate outbox rows or fail the whole batch.

## Reviewed but not changed

- `server/src/modules/PartyExpenseMember/partyExpenseMember.repository.ts`
- `server/src/modules/PartyExpense/partyExpense.repository.ts`
- `server/src/jobs/notification/notificationOutbox.worker.ts`
- `server/src/database/migrations/20261208210400-create-notification-outbox.js`

The existing worker already persists notifications in batches and has unique event/source keys; the main duplicate path was the bulk enqueue retry behavior and the non-deterministic update key.

## Verification

- `npm run build`: passed.
- `git diff --check`: passed.
- Integer-cent checks passed for `1/3`, `9.89/10`, `100/6`, and `0.01/3`; persisted shares add up exactly to the original amount in cents.
- Focused notification test logic passed, but `tests/notification.service.test.ts` could not initialize because the sandbox had no server environment variables configured. This is an environment setup issue, not a TypeScript/build failure.

## Migration

No schema migration is required because the current tables already have DECIMAL(10,2) amounts and unique outbox/event-key indexes.
