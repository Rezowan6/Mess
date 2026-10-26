import { BellOff, BellRing, X } from "lucide-react";

import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { useDismissedFlag } from "@/shared/hooks/useDismissedFlag";

import {
  requiresIOSHomeScreenInstall,
  usePushNotifications,
} from "../hooks/usePushNotifications";

interface Props {
  /** banner: a slim prompt for the notification page. card: full control for the settings page. */
  variant?: "banner" | "card";
}

const BANNER_DISMISS_KEY = "push-notification-banner-dismissed";

export const PushNotificationSettings = ({ variant = "card" }: Props) => {
  const { state, isPending, isChecking, enable, disable } =
    usePushNotifications();

  const { dismissed, dismiss } = useDismissedFlag(BANNER_DISMISS_KEY);

  if (isChecking) return null;

  if (variant === "banner") {
    if (
      state === "unsupported" ||
      state === "denied" ||
      state === "enabled" ||
      dismissed
    ) {
      return null;
    }

    return (
      <section
        aria-label="Push notifications"
        className="flex items-center gap-3 rounded-theme-lg border border-theme-info/20 bg-theme-info-soft p-3"
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-theme-md bg-theme-info/10 text-theme-info"
        >
          <BellRing size={18} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-theme-text">
            Turn on notifications
          </p>
          <p className="text-xs text-theme-text-muted">
            Get updates even when this tab is closed.
          </p>
        </div>

        <Button
          onClick={() => enable()}
          loading={isPending}
          disabled={isPending}
          className="shrink-0"
        >
          Enable
        </Button>

        <button
          type="button"
          aria-label="Dismiss"
          onClick={dismiss}
          className="shrink-0 rounded-theme-sm p-1 text-theme-text-muted transition-colors hover:bg-theme-surface-hover hover:text-theme-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-info/40"
        >
          <X size={16} />
        </button>
      </section>
    );
  }

  if (state === "unsupported") {
    const needsHomeScreenInstall = requiresIOSHomeScreenInstall();

    return (
      <div
        role="status"
        className="rounded-theme-md border border-theme-border p-3 text-sm text-theme-text-muted"
      >
        {needsHomeScreenInstall ? (
          <>
            <p className="font-medium text-theme-text">
              Add Mess Management to your Home Screen
            </p>

            <p className="mt-2">
              On supported iPhone and iPad versions, web push notifications work
              when this app is installed on your Home Screen, not from an
              ordinary Safari tab.
            </p>

            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Open this website in Safari.</li>
              <li>Tap the Share button.</li>
              <li>Select “Add to Home Screen”.</li>
              <li>Open Mess Management from the new Home Screen icon.</li>
              <li>Return here and enable push notifications.</li>
            </ol>
          </>
        ) : (
          <p>
            This browser or device does not support web push notifications. Try
            a supported browser on a secure HTTPS connection.
          </p>
        )}
      </div>
    );
  }

  if (state === "denied") {
    return (
      <p className="rounded-theme-md border border-theme-border p-3 text-sm text-theme-text-muted">
        Notifications are blocked in browser settings. Allow notifications for
        this site in your browser settings, then reload.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3 rounded-theme-md border border-theme-border p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h3 className="font-medium text-theme-text">
            Browser push notifications
          </h3>

          {state === "enabled" && (
            <Badge size="sm" variant="soft-success">
              Enabled
            </Badge>
          )}
        </div>

        <p className="mt-1 text-sm leading-5 text-theme-text-muted">
          Receive updates when Mess Management is not open in your active tab.
        </p>
      </div>

      {state === "enabled" ? (
        <Button
          variant="warning"
          leftIcon={<BellOff size={16} />}
          onClick={() => disable()}
          loading={isPending}
          disabled={isPending}
          className="shrink-0"
        >
          Disable
        </Button>
      ) : (
        <Button
          variant="success"
          leftIcon={<BellRing size={16} />}
          onClick={() => enable()}
          loading={isPending}
          disabled={isPending}
          className="shrink-0"
        >
          Enable notifications
        </Button>
      )}
    </div>
  );
};
