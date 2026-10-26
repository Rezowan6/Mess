import { useCallback, useState } from "react";

// Remembers in this browser that the user closed something (a banner, a tip)
export const useDismissedFlag = (key: string) => {
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  });

  const dismiss = useCallback(() => {
    setDismissed(true);

    try {
      localStorage.setItem(key, "1");
    } catch {
      // Storage can be blocked: the banner is hidden for this visit only
    }
  }, [key]);

  return { dismissed, dismiss };
};
