import type { ReactNode } from "react";

import { DollarSign } from "lucide-react";

export interface DepositField {
  name: "amount" | "note";
  label: string;
  type: string;
  placeholder: string;
  leftIcon?: ReactNode;
  valueAsNumber?: boolean;
  showRequiredIndicator?: boolean;
}

export const depositFields: DepositField[] = [
  {
    name: "amount",
    label: "Amount",
    type: "number",
    placeholder: "Enter amount",
    leftIcon: <DollarSign size={18} />,
    valueAsNumber: true,
    showRequiredIndicator: true,
  },
  {
    name: "note",
    label: "Note (Optional)",
    type: "text",
    placeholder: "Deposit note",
  },
];
