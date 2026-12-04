import type { ProfileSettlementState } from "../utils/myProfile.settlement";

export type ProfileSettlementModal =
  | "pay"
  | "mark-paid"
  | "confirm"
  | "admin-approval"
  | "escalate"
  | "new-attempt";

// The modal that each settlement state is allowed to open.
// Anything that is not listed here can open no modal.
export const MODAL_FOR_STATE: Partial<
  Record<ProfileSettlementState["kind"], ProfileSettlementModal>
> = {
  "can-pay": "pay",
  "can-mark-paid": "mark-paid",
  "can-confirm": "confirm",
  // "Pay Again" after a cancelled settlement opens the same pay modal
  cancelled: "new-attempt",
};
