import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import type { ApiResponse } from "@/shared/types/api.types";

import type {
  INotification,
  INotificationResponse,
  IUnreadNotificationSummary,
} from "../types/notification.types";

const seenNotificationKeys = new Set<string>();
const MAX_SEEN_NOTIFICATIONS = 2_000;

const isValidNotification = (value: unknown): value is INotification => {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Partial<INotification>;
  return (
    Number.isSafeInteger(item.id) &&
    Number(item.id) > 0 &&
    typeof item.title === "string" &&
    typeof item.message === "string" &&
    typeof item.type === "string" &&
    typeof item.isRead === "boolean" &&
    typeof item.createdAt === "string"
  );
};

export const addNotificationToCache = (
  queryClient: QueryClient,
  notification: INotification,
  tenantId: number,
  mealSessionId: number,
) => {
  if (!isValidNotification(notification) || notification.isRead) return;

  const context = { tenantId, mealSessionId };
  const eventKey = `${tenantId}:${mealSessionId}:${notification.id}`;
  const listQueries = queryClient.getQueriesData<INotificationResponse>({
    queryKey: queryKeys.notifications.all(context),
    predicate: (query) => query.queryKey[3] === "list",
  });

  const alreadyCached = listQueries.some(([, cached]) =>
    cached?.data.some((item) => item.id === notification.id),
  );

  if (seenNotificationKeys.has(eventKey)) return;

  seenNotificationKeys.add(eventKey);
  if (alreadyCached) {
    // The list may have been refetched before this socket event arrived.
    // Refresh the count instead of incrementing it a second time.
    void queryClient.invalidateQueries({
      queryKey: queryKeys.notifications.count(context),
    });
    return;
  }
  if (seenNotificationKeys.size > MAX_SEEN_NOTIFICATIONS) {
    const oldestKey = seenNotificationKeys.values().next().value;
    if (oldestKey) seenNotificationKeys.delete(oldestKey);
  }

  for (const [queryKey, old] of listQueries) {
    if (!old || old.data.some((item) => item.id === notification.id)) continue;

    const params = queryKey[4] as { page?: number; limit?: number } | undefined;
    const page = params?.page ?? 1;
    const limit = params?.limit;
    const total = (old.meta?.total ?? 0) + 1;

    // New notifications belong at the top of page one; later pages only
    // update their total so they don't display an item from the wrong page.
    if (page !== 1) {
      queryClient.setQueryData<INotificationResponse>(queryKey, {
        ...old,
        ...(old.meta ? { meta: { ...old.meta, total } } : {}),
      });
      continue;
    }

    const data = [notification, ...old.data];
    if (typeof limit === "number" && limit > 0) data.splice(limit);

    queryClient.setQueryData<INotificationResponse>(queryKey, {
      ...old,
      data,
      ...(old.meta ? { meta: { ...old.meta, total } } : {}),
    });
  }

  queryClient.setQueryData(
    queryKeys.notifications.count(context),
    (old: ApiResponse<IUnreadNotificationSummary> | undefined) => {
      if (!old) return old;

      const previousLatestId = old.data.latestUnreadNotificationId ?? 0;

      // Ignore duplicate or already-accounted notification events.
      if (notification.id <= previousLatestId) {
        return old;
      }

      return {
        ...old,
        data: {
          count: old.data.count + 1,
          latestUnreadNotificationId: notification.id,
        },
      };
    },
  );
};
