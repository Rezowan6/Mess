# Meal notification outbox

Request-created and request-approved notification events are inserted in the
same database transaction as their meal request or approval. A persistence
worker creates private `notifications` rows in bounded batches. The unique
`source_event_key` on each notification makes retries idempotent.

Persistence, Socket.IO invalidation, and push delivery are separate stages.
A socket emission only signals that data may have changed; it does not prove a
client received it. The notification table remains the source of truth.

This outbox remains specialized for meal-request events because it also emits
meal-request domain invalidations. Other notification types use the shared
`notification_outbox`, which performs bounded tenant-member fan-out and tracks
persistence, realtime, and push delivery independently. Current-bill bulk
events are handed off from their existing outbox to the shared pipeline.

## Realtime client contract

The server emits `data-updated` to the authorized meal-session room, once per
tenant/session represented in a processed batch. The payload is exactly:

```json
{
  "resource": "notification",
  "action": "updated",
  "tenantId": 12,
  "mealSessionId": 34
}
```

It intentionally contains no recipient ID or notification content. Clients
should invalidate/refetch their own notification list and unread-count queries
for the active tenant/session. The client also does this after each Socket.IO
reconnect, covering missed emissions while disconnected.

## Delivery and operations

- `MEAL_NOTIFICATION_BATCH_SIZE`, `MEAL_NOTIFICATION_WORKER_CONCURRENCY`,
  `MEAL_NOTIFICATION_PUSH_CONCURRENCY`,
  `MEAL_NOTIFICATION_PUSH_DELIVERY_CONCURRENCY`,
  `MEAL_NOTIFICATION_PUSH_RATE_PER_SECOND`,
  `MEAL_NOTIFICATION_MAX_ATTEMPTS`, `MEAL_NOTIFICATION_LOCK_SECONDS`, and
  `MEAL_NOTIFICATION_POLL_INTERVAL_MS` control bounded work, retries, locks,
  and polling. Polling is rounded up to whole seconds by the cron scheduler;
  when `SOCKET_REDIS_URL` is configured, push rate is coordinated across
  processes through Redis; without Redis, the limit is process-local and
  multiple worker processes multiply the aggregate provider rate.
- Push failures retry independently and never roll back meal approval or the
  persisted notification. Expired subscriptions are removed by the existing
  push service. Push payloads include the persisted notification ID so the
  service worker can reuse a stable notification tag on retries.
- Configure `SOCKET_REDIS_URL` on every API instance when horizontally
  scaling Socket.IO. Without it, Socket.IO uses its in-memory adapter and
  broadcasts only reach clients connected to that instance. The same Redis
  URL enables a shared push-rate limiter and should be configured on every
  worker instance too. Redis is not needed for a single-instance deployment.
- Workers use `SKIP LOCKED`; startup rejects database versions older than
  MySQL 8.0 or MariaDB 10.6. Verify the production database version and Redis
  availability before enabling multiple API/worker replicas.
- Apply the outbox migration before starting the new worker code. Stop old
  automation notification workers during the rollout; the migration backfills
  their existing events and the new worker owns subsequent delivery.

Rows in `failed` persistence/realtime/push states retain their last error and
attempt count for operational inspection. Socket and push delivery are
best-effort, at-least-once attempts; neither is a replacement for refetching
the persisted notification state.
