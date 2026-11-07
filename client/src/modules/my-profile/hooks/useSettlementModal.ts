import { useCallback, useEffect, useState } from "react";

import type { ProfileSettlementModal } from "../configs/myProfile.settlement.config";

// Keeps the open modal and closes it when the settlement state no longer allows it
// (for example right after a successful payment). Without this, the old modal could
// open again later by itself.
export const useSettlementModal = (
  allowedModals: readonly ProfileSettlementModal[],
) => {
  const [activeModal, setActiveModal] = useState<ProfileSettlementModal | null>(
    null,
  );

  const isAllowed = activeModal !== null && allowedModals.includes(activeModal);

  useEffect(() => {
    if (activeModal && !isAllowed) {
      setActiveModal(null);
    }
  }, [activeModal, isAllowed]);

  const close = useCallback(() => setActiveModal(null), []);

  return {
    // A stale modal is never reported as open, even for one frame
    activeModal: isAllowed ? activeModal : null,
    open: setActiveModal,
    close,
  };
};
