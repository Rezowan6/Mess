import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { ROUTES } from "@/shared/constants/routes";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";

import { useUnreadCount } from "../hooks/useUnreadCount";

interface IDismissedBadgeState {
  scope: string;
  count: number;
}

const getDismissedKey = (
  userId?: number,
  tenantId?: number,
  mealSessionId?: number,
): string | null => {
  if (!userId || !tenantId || !mealSessionId) return null;

  return `notification-badge-dismissed:v1:${userId}:${tenantId}:${mealSessionId}`;
};

const readDismissedCount = (key: string): number => {
  try {
    const value = window.localStorage.getItem(key);

    if (value === null) return 0;

    const count = Number(value);

    return Number.isSafeInteger(count) && count >= 0 ? count : 0;
  } catch {
    return 0;
  }
};

const saveDismissedCount = (key: string, count: number): void => {
  try {
    window.localStorage.setItem(key, String(count));
  } catch {
    // Keep the current UI functional if browser storage is unavailable.
  }
};

export const NotificationBell = () => {
  const { data, isSuccess } = useUnreadCount();

  const userId = useAuthStore((state) => state.user?.id);

  const { tenantId, mealSessionId } = useCurrentTenantContext();

  const count = Math.max(0, data?.data?.count ?? 0);

  const dismissedKey = getDismissedKey(userId, tenantId, mealSessionId);

  const [dismissedState, setDismissedState] =
    useState<IDismissedBadgeState | null>(null);

  const dismissedCount = dismissedKey
    ? dismissedState?.scope === dismissedKey
      ? dismissedState.count
      : readDismissedCount(dismissedKey)
    : 0;

  // Rebase the dismissed count when notifications are read elsewhere.
  // This allows a later increase in unread count to show the badge again.
  useEffect(() => {
    if (!dismissedKey || !isSuccess) return;

    const savedCount = readDismissedCount(dismissedKey);

    if (count < savedCount) {
      saveDismissedCount(dismissedKey, count);

      setDismissedState({
        scope: dismissedKey,
        count,
      });
    }
  }, [count, dismissedKey, isSuccess]);

  const handleNotificationClick = () => {
    if (!dismissedKey || !isSuccess) return;

    saveDismissedCount(dismissedKey, count);

    setDismissedState({
      scope: dismissedKey,
      count,
    });
  };

  const showBadge = isSuccess && count > dismissedCount;

  return (
    <div className="static sm:relative">
      <Link
        to={ROUTES.NOTIFICATIONS}
        onClick={handleNotificationClick}
        aria-label={
          count > 0 ? `Notifications, ${count} unread` : "Notifications"
        }
        className="relative flex h-8 w-8 items-center justify-center cursor-pointer transition-all duration-300 text-theme-text"
      >
        <Bell size={22} />

        {showBadge && (
          <span
            aria-label={`${count} unread notifications`}
            className="absolute -top-2 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-theme-danger px-1 text-[10px] font-bold text-white"
          >
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    </div>
  );
};
