# Meal request approval jobs

## API contract

The manager-only bulk approval routes keep their existing paths:

| Route                                       | Scope                                                        |
| ------------------------------------------- | ------------------------------------------------------------ |
| `PATCH /meal-requests/approve-all`          | Pending requests for today                                   |
| `PATCH /meal-requests/approve-all-eligible` | Pending requests through today                               |
| `PATCH /meal-requests/approve-range`        | Pending requests in `{ "fromDate": "...", "toDate": "..." }` |

These routes now return HTTP `202 Accepted` instead of waiting for the approval
transaction. The response retains the standard API envelope; `data` contains:

```json
{
  "jobId": 123,
  "status": "pending",
  "totalCount": 0,
  "processedCount": 0,
  "approvedCount": 0,
  "skippedCount": 0,
  "failedCount": 0,
  "progressPercent": 0,
  "startedAt": null,
  "completedAt": null,
  "lastHeartbeatAt": null,
  "retryCount": 0,
  "lastError": null
}
```

`totalCount` is populated as the worker discovers requests in bounded batches.
An empty scope is accepted and completes asynchronously with zero counts.
Clients may send an `Idempotency-Key` header (1–128 URL-safe characters) to
make retries of the same API request return its existing job.

Poll `GET /meal-requests/approval-jobs/:jobId` for the same progress object.
Retry a failed job with `POST /meal-requests/approval-jobs/:jobId/retry`; it
returns HTTP `202`. Both routes retain manager permissions and scope access to
the current tenant and meal session.

Previously, each bulk route returned HTTP `200` with
`data: { "approvedCount": number }` only after all approvals finished, and
returned `404` when there were no pending requests. Callers must now treat `202`
as accepted work rather than completed work and read progress from the polling
route.

The client already polls active jobs through
[useMealRequestApprovalJobProgress.ts](../../../../client/src/modules/meal-request/hooks/useMealRequestApprovalJobProgress.ts)
and shows status in
[MealRequestApprovalJobProgressCard.tsx](../../../../client/src/modules/meal-request/components/approval/MealRequestApprovalJobProgressCard.tsx).

Set `DB_POOL_MAX` per server instance to account for both HTTP requests and
worker concurrency. The default pool max is 5, with a default of 2 approval
workers per instance.

## Deployment

Run the `20261112180000-create-meal-request-approval-jobs` migration before
deploying application instances that start the approval worker. It creates the
durable job and work-item tables, supporting indexes, a calendar-date unique
request index, and a tenant/request unique meal-entry index. The migration
fails if duplicate meal-entry relations prevent safe uniqueness enforcement.
It derives calendar dates using `APP_TIMEZONE` (default `Asia/Dhaka`) and MySQL timezone
tables; pause meal-request writes while the migration backfills existing rows.
If legacy requests contain duplicate app-calendar dates, it preserves all
request rows and leaves the derived calendar date null on duplicates other than
the oldest request in each duplicate group. The unique index therefore
continues blocking new requests for that date without deleting or rewriting
legacy request records.

Run `20261115120000-add-durable-meal-automation` before deploying Phase 4. Set
`PROCESS_ROLE=api` on API replicas and `PROCESS_ROLE=worker` on worker replicas;
`all` preserves a combined single-process deployment. The daily scheduler uses
a database lease and is active only in worker/all processes. Configure
`APP_LOCATION_LATITUDE`, `APP_LOCATION_LONGITUDE`,
`MAGHRIB_CALCULATION_METHOD`, and `APP_TIMEZONE` consistently across replicas.
The scheduler enqueues one idempotent job per open tenant session and app
calendar date. Generation and approval progress, retry state, counters, and
failures remain in the durable job table.

## Daily Maghrib automation

The daily Maghrib automation uses separate generation and approval jobs.
These jobs have independent responsibilities and must not perform each
other's work.

### Meal request generation

The generation scheduler enqueues a generation job for the next app-calendar
date after the configured Maghrib cutoff.

The generation worker:

- Reads member meal preferences.
- Creates only missing meal requests for the target date.
- Does not approve pending meal requests.
- Does not create meal entries.
- Does not execute approval notifications.

Generation runs in bounded batches and preserves existing requests.

### Meal request auto-approval

After today's configured Maghrib plus five minutes, the scheduler enqueues
an approval job for the target app-calendar date.

The approval worker:

- Processes only existing eligible `PENDING` meal requests for its target date.
- Does not read member meal preferences.
- Does not generate or create meal requests.
- Approves eligible requests and creates corresponding meal entries
  transactionally.
- Uses the existing notification and durable outbox flow after commit.

The approval worker must never generate requests as part of an approval
batch.

### Scheduler and worker requirements

- Generation and approval are enqueued through separate scheduler flows.
- Each job is scoped to its tenant and meal session.
- Every eligible open meal session receives its own idempotent job.
- Both automation flows require at least one active Admin.
- An active Admin is sufficient; the worker does not require the original
  initiating Admin to remain active.
- Durable jobs, bounded batches, worker leases, and idempotency protect
  processing against duplicate scheduler ticks and worker restarts.
