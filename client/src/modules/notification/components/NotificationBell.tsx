import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { Link } from "react-router-dom";

import { ROUTES } from "@/shared/constants/routes";
import { useAuthStore } from "@/modules/auth/store/auth.store";
import { useCurrentTenantContext } from "@/shared/hooks/useCurrentTenantContext";
import { useUnreadCount } from "../hooks/useUnreadCount";

interface DismissedBadgeState {
  key: string;
  count: number;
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
    "v1",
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
    // Storage may be unavailable.
    // The component will still work for the current session.
  }
};

export const NotificationBell = () => {
  const { data, isSuccess } = useUnreadCount();

  const userId = useAuthStore((state) => state.user?.id);

  const { tenantId, mealSessionId } = useCurrentTenantContext();

  const count = normalizeCount(data?.data?.count);

  const dismissedKey = getDismissedKey(userId, tenantId, mealSessionId);

  const [dismissed, setDismissed] = useState<DismissedBadgeState | null>(null);

  // Initialize dismissed count whenever the active scope changes.
  useEffect(() => {
    if (!dismissedKey) {
      setDismissed(null);
      return;
    }

    setDismissed({
      key: dismissedKey,
      count: readDismissedCount(dismissedKey),
    });
  }, [dismissedKey]);

  // Use persisted state immediately when the scope changes.
  // This prevents a dismissed badge from briefly reappearing
  // while the initialization effect is running.
  const dismissedCount =
    dismissed?.key === dismissedKey
      ? dismissed.count
      : dismissedKey
        ? readDismissedCount(dismissedKey)
        : 0;

  // Rebase dismissed count when unread notifications decrease.
  useEffect(() => {
    if (!dismissedKey || !isSuccess) return;

    if (count < dismissedCount) {
      saveDismissedCount(dismissedKey, count);

      setDismissed({
        key: dismissedKey,
        count,
      });
    }
  }, [count, dismissedCount, dismissedKey, isSuccess]);

  // Synchronize dismissal changes made in another browser tab.
  useEffect(() => {
    if (!dismissedKey) return;

    const handleStorageChange = (event: StorageEvent) => {
      if (event.key !== dismissedKey && event.key !== null) {
        return;
      }

      setDismissed({
        key: dismissedKey,
        count: readDismissedCount(dismissedKey),
      });
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [dismissedKey]);

  const handleNotificationClick = () => {
    if (!dismissedKey || !isSuccess) return;

    saveDismissedCount(dismissedKey, count);

    setDismissed({
      key: dismissedKey,
      count,
    });
  };

  const showBadge =
    Boolean(dismissedKey) && isSuccess && count > dismissedCount;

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
