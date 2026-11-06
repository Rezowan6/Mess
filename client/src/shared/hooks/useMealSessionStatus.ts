import { useSelectedMealSession } from "@/modules/dashboard/hooks/useSelectedMealSession";

export const useMealSessionStatus = () => {
  const { session, mealSessionId, status, isLoading, isError } =
    useSelectedMealSession();

  // Normalize status to support OPEN, Open, open, etc.
  const normalizedStatus = status?.toLowerCase();

  const isOpen = normalizedStatus === "open";
  const isClosed = normalizedStatus === "closed";

  // Prevent incorrect UI decisions before status is available.
  const isStatusKnown = isOpen || isClosed;

  return {
    session,
    mealSessionId,
    status: normalizedStatus,

    isOpen,
    isClosed,
    isStatusKnown,
    isUnknown: !isStatusKnown,

    isLoading,
    isError,
  };
};
