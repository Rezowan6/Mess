import { ROLES } from "./roles";

import type { SelectOption } from "@/shared/components/ui/Select";

export const ROLE_OPTIONS: SelectOption[] = [
  {
    label: "Manager",
    value: ROLES.MANAGER,
  },
  {
    label: "Member",
    value: ROLES.MEMBER,
  },
  {
    label: "MessMalik",
    value: ROLES.MESS_MALIK,
  },
  {
    label: "Khala Bill Manager",
    value: ROLES.KHALA_BILL_MANAGER,
  },
  {
    label: "Current Bill Manager",
    value: ROLES.CURRENT_BILL_MANAGER,
  },
];
