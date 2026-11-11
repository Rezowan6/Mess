import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { ROUTES } from "@/shared/constants/routes";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useUnreadCount } from "../hooks/useUnreadCount";

interface DismissedBadgeState {
  key: string;
  notificationId: number;
}

const getDismissedKey = (
  userId?: number,
  tenantId?: number,
  mealSessionId?: number,
): string | null => {
  if (userId == null || tenantId == null || mealSessionId == null) {
    return null;
  }

  return [
    "notification-badge-dismissed",
    "v2",
    userId,
    tenantId,
    mealSessionId,
  ].join(":");
};

const normalizeCount = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    return 0;
  }

  return Math.max(0, value);
};

const normalizeNotificationId = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    return 0;
  }

  return Math.max(0, value);
};

const readDismissedId = (key: string): number => {
  try {
    const value = window.localStorage.getItem(key);

    if (value === null) return 0;

    const id = Number(value);

    return Number.isSafeInteger(id) && id >= 0 ? id : 0;
  } catch {
    return 0;
  }
};

const saveDismissedId = (key: string, notificationId: number): void => {
  try {
    window.localStorage.setItem(key, String(notificationId));
  } catch {
    // Storage unavailable — current UI state can still update.
  }
};

export const NotificationBell = () => {
  const { data, isSuccess } = useUnreadCount();

  const userId = useAuthStore((state) => state.user?.id);

  const { tenantId, mealSessionId } = useCurrentTenantContext();

  const count = normalizeCount(data?.data?.count);

  const latestUnreadNotificationId = normalizeNotificationId(
    data?.data?.latestUnreadNotificationId,
  );

  const dismissedKey = getDismissedKey(userId, tenantId, mealSessionId);

  const [dismissed, setDismissed] = useState<DismissedBadgeState | null>(null);

  // Load the persisted dismissal state for the active scope.
  useEffect(() => {
    if (!dismissedKey) {
      setDismissed(null);
      return;
    }

    setDismissed({
      key: dismissedKey,
      notificationId: readDismissedId(dismissedKey),
    });
  }, [dismissedKey]);

  // Avoid showing a previously dismissed badge during scope changes.
  const dismissedNotificationId =
    dismissed?.key === dismissedKey
      ? dismissed.notificationId
      : dismissedKey
        ? readDismissedId(dismissedKey)
        : 0;

  // Synchronize dismissal changes made in another browser tab.
  useEffect(() => {
    if (!dismissedKey) return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== dismissedKey && event.key !== null) {
        return;
      }

      setDismissed({
        key: dismissedKey,
        notificationId: readDismissedId(dismissedKey),
      });
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [dismissedKey]);

  const handleNotificationClick = () => {
    if (!dismissedKey || !isSuccess) return;

    saveDismissedId(dismissedKey, latestUnreadNotificationId);

    setDismissed({
      key: dismissedKey,
      notificationId: latestUnreadNotificationId,
    });
  };

  const showBadge =
    Boolean(dismissedKey) &&
    isSuccess &&
    count > 0 &&
    (latestUnreadNotificationId === 0 ||
      latestUnreadNotificationId > dismissedNotificationId);

  return (
    <div className="static sm:relative">
      <Link
        to={ROUTES.NOTIFICATIONS}
        onClick={handleNotificationClick}
        aria-label={
          count > 0 ? `Notifications, ${count} unread` : "Notifications"
        }
        className="relative flex h-8 w-8 cursor-pointer items-center justify-center text-theme-text transition-all duration-300"
      >
        <Bell size={22} />

        {showBadge && (
          <span
            aria-label={`${count} unread notifications`}
            className="absolute -right-1 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-theme-danger px-1 text-[10px] font-bold text-white"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    </div>
  );
};
