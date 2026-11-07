export const ROLES = {
  SYSTEM_OWNER: "systemOwner",
  ADMIN: "admin",
  MANAGER: "manager",
  MEMBER: "member",
  MESS_MALIK: "messMalik",
  KHALA_BILL_MANAGER: "khalaBillManager",
  CURRENT_BILL_MANAGER: "currentBillManager",
} as const;

export type Role = (typeof ROLES)[keyof typeof ROLES];
