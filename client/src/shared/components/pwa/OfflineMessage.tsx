import { useOnlineStatus } from "@/shared/hooks/useOnlineStatus";
import { WifiOff } from "lucide-react";

export const OfflineMessage = () => {
  const { isOffline } = useOnlineStatus();

  if (!isOffline) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center bg-theme-background px-6">
      <div className="flex max-w-md flex-col items-center text-center">
        <div className="mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-theme-secondary-soft">
          <WifiOff size={38} />
        </div>

        <h2 className="text-2xl font-bold">You're Offline</h2>

        <p className="mt-2 text-theme-text-muted">
          Please check your internet connection and try again.
        </p>
      </div>
    </div>
  );
};
