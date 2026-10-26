import { BellRing, BellOff } from "lucide-react";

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
        Notifications are blocked in browser settings. Allow notifications for this site in your browser settings, then reload.
      </p>
    );
  }

  return (
    <section className="mb-4 flex flex-col gap-3 rounded-theme-lg border border-theme-border bg-theme-card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-semibold text-theme-text">Browser push notifications</h2>
        <p className="mt-1 text-sm text-theme-text-muted">
          Receive updates when Mess Management is not open in your active tab.
        </p>
      </div>
      {state === "enabled" ? (
        <button
          type="button"
          onClick={disable}
          disabled={isPending}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-theme-md border border-theme-border px-4 py-2 text-sm font-medium text-theme-text hover:bg-theme-card-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          <BellOff size={16} />
          {isPending ? "Updating…" : "Disable"}
        </button>
      ) : (
        <button
          type="button"
          onClick={enable}
          disabled={isPending}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-theme-md bg-theme-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <BellRing size={16} />
          {isPending ? "Enabling…" : "Enable notifications"}
        </button>
      )}
    </section>
  );
};
