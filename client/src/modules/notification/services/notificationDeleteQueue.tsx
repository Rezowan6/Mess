import type { QueryKey } from "@tanstack/react-query";
import toast from "react-hot-toast";

import { useDashboardSessionStore } from "@/modules/dashboard/store/dashboardSession.store";
import { useTenantStore } from "@/modules/tenant/store/tenant.store";
import { queryClient } from "@/services/queryClient";
import { queryKeys } from "@/shared/constants/queryKeys";
import { showApiErrorToast, showSuccessToast } from "@/shared/utils/toast";

import { notificationApi } from "../api/notification.api";
import type {
  INotification,
  INotificationResponse,
} from "../types/notification.types";

const DELETE_DELAY_MS = 5_000;

interface NotificationContext {
  tenantId: number;
  mealSessionId: number;
}

interface ListPosition {
  queryKey: QueryKey;
  index: number;
  originalLength: number;
}

interface PendingDelete {
  notification: INotification;
  context: NotificationContext;
  listPositions: ListPosition[];
  timer: ReturnType<typeof setTimeout>;
  toastId: string;
  status: "pending" | "deleting";
}

const pendingDeletes = new Map<string, PendingDelete>();
const schedulingDeletes = new Set<string>();

const getDeleteKey = (
  notificationId: number,
  { tenantId, mealSessionId }: NotificationContext,
) => `${tenantId}:${mealSessionId}:${notificationId}`;

const isSameContext = (
  left: NotificationContext,
  right: NotificationContext,
) =>
  left.tenantId === right.tenantId &&
  left.mealSessionId === right.mealSessionId;

const getCurrentContext = (): NotificationContext | null => {
  const tenantId = useTenantStore.getState().currentTenant?.tenantId;
  const mealSessionId = useDashboardSessionStore.getState().mealSessionId;

  return tenantId && mealSessionId ? { tenantId, mealSessionId } : null;
};

const isNotificationResponse = (
  value: unknown,
): value is INotificationResponse =>
  typeof value === "object" &&
  value !== null &&
  "data" in value &&
  Array.isArray((value as INotificationResponse).data);

const isCountResponse = (
  value: unknown,
): value is { data: { count: number } } =>
  typeof value === "object" &&
  value !== null &&
  "data" in value &&
  typeof (value as { data?: unknown }).data === "object" &&
  (value as { data: { count?: unknown } }).data !== null &&
  typeof (value as { data: { count?: unknown } }).data.count === "number";

const invalidateContext = (context: NotificationContext) => {
  void queryClient.invalidateQueries({
    queryKey: queryKeys.notifications.all(context),
  });
};

const restoreNotification = (pending: PendingDelete) => {
  for (const position of pending.listPositions) {
    queryClient.setQueryData<INotificationResponse>(
      position.queryKey,
      (current) => {
        if (
          !current ||
          !Array.isArray(current.data) ||
          current.data.some(
            (notification) => notification.id === pending.notification.id,
          )
        ) {
          return current;
        }

        const data = [...current.data];
        data.splice(
          Math.min(position.index, data.length),
          0,
          pending.notification,
        );

        // Preserve the original page size after restoring a paginated item.
        if (data.length > position.originalLength) {
          data.length = position.originalLength;
        }

        return { ...current, data };
      },
    );
  }

  if (!pending.notification.isRead) {
    queryClient.setQueriesData<{ data: { count: number } }>(
      {
        queryKey: queryKeys.notifications.all(pending.context),
        predicate: (query) => query.queryKey[3] === "count",
      },
      (current) =>
        current
          ? { ...current, data: { count: current.data.count + 1 } }
          : current,
    );
  }

  invalidateContext(pending.context);
};

const undoPendingDelete = (key: string) => {
  const pending = pendingDeletes.get(key);

  if (!pending || pending.status !== "pending") {
    return;
  }

  clearTimeout(pending.timer);
  pendingDeletes.delete(key);
  toast.dismiss(pending.toastId);
  restoreNotification(pending);
  toast("Notification restored.", { icon: "↩️" });
};

const commitPendingDelete = async (key: string) => {
  const pending = pendingDeletes.get(key);

  if (!pending || pending.status !== "pending") {
    return;
  }

  pending.status = "deleting";
  toast.dismiss(pending.toastId);

  // Never send a delayed request with a different tenant/session context.
  const currentContext = getCurrentContext();
  if (!currentContext || !isSameContext(currentContext, pending.context)) {
    pendingDeletes.delete(key);
    invalidateContext(pending.context);
    return;
  }

  try {
    await notificationApi.delete(pending.notification.id);
    pendingDeletes.delete(key);
    invalidateContext(pending.context);
    showSuccessToast("Notification permanently deleted.");
  } catch (error) {
    pendingDeletes.delete(key);
    restoreNotification(pending);
    showApiErrorToast(error);
  }
};

export const scheduleNotificationDelete = async (
  notification: INotification,
  context: NotificationContext,
) => {
  const key = getDeleteKey(notification.id, context);

  if (pendingDeletes.has(key) || schedulingDeletes.has(key)) {
    return;
  }

  schedulingDeletes.add(key);

  try {
    await queryClient.cancelQueries({
      queryKey: queryKeys.notifications.all(context),
    });

    const currentContext = getCurrentContext();
    if (!currentContext || !isSameContext(currentContext, context)) {
      return;
    }

    const listPositions: ListPosition[] = [];
    const cachedQueries = queryClient.getQueriesData({
      queryKey: queryKeys.notifications.all(context),
    });

    for (const [queryKey, cachedData] of cachedQueries) {
      if (queryKey[3] === "list" && isNotificationResponse(cachedData)) {
        const index = cachedData.data.findIndex(
          (item) => item.id === notification.id,
        );

        if (index >= 0) {
          // Account for earlier pending deletions so Undo preserves list order.
          let originalIndex = index;
          let previousIndex = -1;

          while (previousIndex !== originalIndex) {
            previousIndex = originalIndex;
            const pendingEntries = [...pendingDeletes.values()].filter(
              (entry) =>
                isSameContext(entry.context, context) &&
                entry.listPositions.some(
                  (position) =>
                    JSON.stringify(position.queryKey) ===
                      JSON.stringify(queryKey),
                ),
            );
            const pendingBefore = pendingEntries.filter((entry) =>
              entry.listPositions.some(
                (position) =>
                  JSON.stringify(position.queryKey) ===
                    JSON.stringify(queryKey) &&
                  position.index <= originalIndex,
              ),
            ).length;

            originalIndex = index + pendingBefore;
          }

          const priorPendingCount = [...pendingDeletes.values()].filter(
            (entry) =>
              isSameContext(entry.context, context) &&
              entry.listPositions.some(
                (position) =>
                  JSON.stringify(position.queryKey) ===
                  JSON.stringify(queryKey),
              ),
          ).length;

          listPositions.push({
            queryKey,
            index: originalIndex,
            originalLength: cachedData.data.length + priorPendingCount,
          });
        }

        queryClient.setQueryData<INotificationResponse>(queryKey, {
          ...cachedData,
          data: cachedData.data.filter(
            (item) => item.id !== notification.id,
          ),
        });
      }

      if (
        queryKey[3] === "count" &&
        isCountResponse(cachedData) &&
        !notification.isRead
      ) {
        queryClient.setQueryData(queryKey, {
          ...cachedData,
          data: {
            count: Math.max(0, cachedData.data.count - 1),
          },
        });
      }
    }

    const toastId = `notification-delete:${key}`;
    const timer = setTimeout(() => {
      void commitPendingDelete(key);
    }, DELETE_DELAY_MS);

    pendingDeletes.set(key, {
      notification,
      context,
      listPositions,
      timer,
      toastId,
      status: "pending",
    });

    toast.custom(
      () => (
        <div className="flex items-center gap-4 rounded-theme-md border border-theme-border bg-theme-card px-4 py-3 text-sm text-theme-text shadow-lg">
          <span>Notification removed.</span>
          <button
            type="button"
            className="font-semibold text-theme-primary underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary"
            onClick={() => undoPendingDelete(key)}
          >
            Undo
          </button>
        </div>
      ),
      {
        id: toastId,
        duration: DELETE_DELAY_MS,
      },
    );
  } catch (error) {
    showApiErrorToast(error);
  } finally {
    schedulingDeletes.delete(key);
  }
};
