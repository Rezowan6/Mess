import { PlanForm } from "./PlanForm";

import type { IPlan } from "../types/plan.types";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  plan?: IPlan | null;
}

export const PlanFormModal = ({ isOpen, onClose, plan = null }: Props) => (
  <PlanForm isOpen={isOpen} onClose={onClose} plan={plan} />
);
