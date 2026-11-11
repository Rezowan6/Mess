import { ToneNotice } from "@/shared/components/ui/ToneNotice";

import type { ISettlement } from "../../types/settlement.types";
import { getStatusNotice } from "../../utils/settlement.details";

interface Props {
  settlement: ISettlement;
}

export const SettlementStatusNotice = ({ settlement }: Props) => (
  <ToneNotice {...getStatusNotice(settlement)} />
);
