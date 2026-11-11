import { useSelectedMealSession } from "@/modules/dashboard/hooks/useSelectedMealSession";

export const useMealSessionStatus = () => {
  const { session, mealSessionId, status, isLoading, isError } =
    useSelectedMealSession();

  // Normalize once (handles OPEN / Open / open / null / undefined)
  const normalizedStatus = status?.toLowerCase() ?? null;

  const isOpen = normalizedStatus === "open";
  const isClosed = normalizedStatus === "closed";

  // Only true when we *know* the real status
  const isStatusKnown = isOpen || isClosed;

  return {
    session,
    mealSessionId,
    status: normalizedStatus,

    isOpen,
    isClosed,
    isStatusKnown,
    isUnknown: !isStatusKnown,

    // Useful derived flags
    isLoading,
    isError,

    // Convenience: ready to make UI decisions
    canShowOpenOnlyUI: isStatusKnown && isOpen,
  };
};
