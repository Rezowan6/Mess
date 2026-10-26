import { BellOff, BellRing } from "lucide-react";

import { Button } from "@/shared/components/ui/Button";

import { usePushNotifications } from "../hooks/usePushNotifications";

export const PushNotificationSettings = () => {
  const { state, isPending, enable, disable } = usePushNotifications();

  if (state === "unsupported") {
    return (
      <p className="rounded-theme-md border border-theme-border p-3 text-sm text-theme-text-muted">
        This browser does not support web push notifications.
      </p>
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
    <section className="mb-4 flex flex-col gap-3 rounded-theme-lg border border-theme-border bg-theme-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-semibold text-theme-text">
          Browser push notifications
        </h2>

        <p className="mt-1 text-sm text-theme-text-muted">
          Receive updates when Mess Management is not open in your active tab.
        </p>
      </div>

      {state === "enabled" ? (
        <Button
          variant="outline"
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
          leftIcon={<BellRing size={16} />}
          onClick={() => enable()}
          loading={isPending}
          disabled={isPending}
          className="shrink-0"
        >
          Enable notifications
        </Button>
      )}
    </section>
  );
};
