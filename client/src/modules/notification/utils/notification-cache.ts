import type { QueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import type { ApiResponse } from "@/shared/types/api.types";

import type {
  INotification,
  INotificationResponse,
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

  if (seenNotificationKeys.has(eventKey) || alreadyCached) {
    seenNotificationKeys.add(eventKey);
    return;
  }

  seenNotificationKeys.add(eventKey);
  if (seenNotificationKeys.size > MAX_SEEN_NOTIFICATIONS) {
    const oldestKey = seenNotificationKeys.values().next().value;
    if (oldestKey) seenNotificationKeys.delete(oldestKey);
  }

  queryClient.setQueriesData<INotificationResponse>(
    {
      queryKey: queryKeys.notifications.all(context),
      predicate: (query) => query.queryKey[3] === "list",
    },
    (old, query) => {
      if (!old || old.data.some((item) => item.id === notification.id)) {
        return old;
      }

      const params = query.queryKey[4] as
        | { page?: number; limit?: number }
        | undefined;
      const page = params?.page ?? 1;
      const limit = params?.limit;

      // Only the first page should receive a newly created notification.
      if (page !== 1) {
        return old.meta
          ? { ...old, meta: { ...old.meta, total: (old.meta.total ?? 0) + 1 } }
          : old;
      }

      const data = [notification, ...old.data];
      if (typeof limit === "number" && limit > 0) data.length = Math.min(data.length, limit);

      return {
        ...old,
        data,
        ...(old.meta
          ? { meta: { ...old.meta, total: (old.meta.total ?? 0) + 1 } }
          : {}),
      };
    },
  );

  queryClient.setQueryData(
    queryKeys.notifications.count(context),
    (old: ApiResponse<{ count: number }> | undefined) =>
      old
        ? { ...old, data: { count: old.data.count + 1 } }
        : old,
  );
};
