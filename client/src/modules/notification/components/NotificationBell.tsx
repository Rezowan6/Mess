import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { ROUTES } from "@/shared/constants/routes";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useUnreadCount } from "../hooks/useUnreadCount";

interface DismissedBadgeState {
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
    // Storage unavailable — UI still works
  }
};

export const NotificationBell = () => {
  const { data, isSuccess } = useUnreadCount();
  const userId = useAuthStore((state) => state.user?.id);
  const { tenantId, mealSessionId } = useCurrentTenantContext();

  const count = Math.max(0, data?.data?.count ?? 0);
  const dismissedKey = getDismissedKey(userId, tenantId, mealSessionId);

  const [dismissed, setDismissed] = useState<DismissedBadgeState | null>(null);

  // Sync state when key changes or on first load
  useEffect(() => {
    if (!dismissedKey) {
      setDismissed(null);
      return;
    }

    // Only read from storage if scope changed or state is empty
    if (!dismissed || dismissed.scope !== dismissedKey) {
      setDismissed({
        scope: dismissedKey,
        count: readDismissedCount(dismissedKey),
      });
    }
  }, [dismissedKey]); // intentionally only depend on key

  // Rebase dismissed count when unread count decreases
  // (notifications were read from another place)
  useEffect(() => {
    if (!dismissedKey || !isSuccess || !dismissed) return;
    if (dismissed.scope !== dismissedKey) return;

    if (count < dismissed.count) {
      saveDismissedCount(dismissedKey, count);
      setDismissed({ scope: dismissedKey, count });
    }
  }, [count, dismissedKey, isSuccess, dismissed]);

  const handleNotificationClick = () => {
    if (!dismissedKey || !isSuccess) return;

    saveDismissedCount(dismissedKey, count);
    setDismissed({ scope: dismissedKey, count });
  };

  const dismissedCount =
    dismissed?.scope === dismissedKey ? dismissed.count : 0;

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
