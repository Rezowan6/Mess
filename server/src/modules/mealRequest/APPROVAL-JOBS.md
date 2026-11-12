# Meal request approval jobs

## API contract

The manager-only bulk approval routes keep their existing paths:

| Route | Scope |
| --- | --- |
| `PATCH /meal-requests/approve-all` | Pending requests for today |
| `PATCH /meal-requests/approve-all-eligible` | Pending requests through today |
| `PATCH /meal-requests/approve-range` | Pending requests in `{ "fromDate": "...", "toDate": "..." }` |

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

The current client integration is
[useApproveAllMealReq.ts](../../../../client/src/modules/meal-request/hooks/useApproveAllMealReq.ts):
it invalidates the meal-request queries once after acceptance but does not poll
the new job route or display completion progress. A frontend progress/polling
experience remains a separate follow-up; the existing bulk approval paths
remain unchanged.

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
