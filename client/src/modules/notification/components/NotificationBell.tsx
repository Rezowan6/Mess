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
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return 0;
  return Math.max(0, value);
};

const normalizeNotificationId = (value: unknown): number => {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) return 0;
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
    // Storage unavailable — UI state can still update.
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

  // Load persisted dismissal when scope changes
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

  // Sync across browser tabs
  useEffect(() => {
    if (!dismissedKey) return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== dismissedKey) return;

      setDismissed({
        key: dismissedKey,
        notificationId: readDismissedId(dismissedKey),
      });
    };

    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, [dismissedKey]);

  const dismissedNotificationId =
    dismissed?.key === dismissedKey ? dismissed.notificationId : 0;

  const handleNotificationClick = () => {
    if (!dismissedKey || !isSuccess) return;

    // Save the latest ID we have seen
    saveDismissedId(dismissedKey, latestUnreadNotificationId);

    setDismissed({
      key: dismissedKey,
      notificationId: latestUnreadNotificationId,
    });
  };

  // Show badge only when:
  // 1. We have a valid scope
  // 2. API succeeded
  // 3. There is at least 1 unread
  // 4. There is a newer notification than what we last dismissed
  const showBadge =
    Boolean(dismissedKey) &&
    isSuccess &&
    count > 0 &&
    latestUnreadNotificationId > dismissedNotificationId;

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
