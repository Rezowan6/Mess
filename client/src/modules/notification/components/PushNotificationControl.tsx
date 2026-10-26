import { BellOff, BellRing } from "lucide-react";

import { usePushNotifications } from "../hooks/usePushNotifications";

export const PushNotificationControl = () => {
  const { isSupported, permission, isSubscribed, isLoading, enable, disable } =
    usePushNotifications();

  if (!isSupported) return null;

  const blocked = permission === "denied";

  return (
    <button
      type="button"
      onClick={() => {
        if (isSubscribed) {
          void disable();
        } else {
          void enable();
        }
      }}
      disabled={isLoading || blocked}
      aria-pressed={isSubscribed}
      title={
        blocked
          ? "Enable notifications in browser settings"
          : isSubscribed
            ? "Disable push notifications"
            : "Enable push notifications"
      }
      className="inline-flex min-h-9 items-center gap-2 rounded-theme-md border border-theme-border px-3 py-2 text-sm text-theme-text transition-colors hover:bg-theme-card-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-primary disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isSubscribed ? <BellOff size={17} /> : <BellRing size={17} />}

      <span className="hidden sm:inline">
        {blocked
          ? "Notifications blocked"
          : isLoading
            ? "Please wait..."
            : isSubscribed
              ? "Disable notifications"
              : "Enable notifications"}
      </span>
    </button>
  );
};
