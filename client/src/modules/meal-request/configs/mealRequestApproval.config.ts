import {
  CalendarRange,
  Check,
  CheckCheck,
  type LucideIcon,
} from "lucide-react";

export type ApprovalActionKey = "eligible" | "today" | "range";

interface ApprovalActionConfig {
  menuLabel: string;
  icon: LucideIcon;
  title: string;
  description: string;
}

export const APPROVAL_ACTIONS: Record<ApprovalActionKey, ApprovalActionConfig> =
  {
    eligible: {
      menuLabel: "Approve All Eligible",
      icon: CheckCheck,
      title: "Queue Eligible Meal Request Approvals",
      description:
        "Queue approval for eligible pending meal requests up to today?",
    },
    today: {
      menuLabel: "Approve Today",
      icon: Check,
      title: "Queue Today's Meal Request Approvals",
      description: "Queue approval for pending meal requests dated today?",
    },
    range: {
      menuLabel: "Approve Date Range",
      icon: CalendarRange,
      title: "Queue Date-Range Meal Request Approvals",
      description:
        "Queue approval for pending meal requests in this date range?",
    },
  };

// The order of the items in the page menu
export const APPROVAL_MENU_ORDER: ApprovalActionKey[] = [
  "eligible",
  "today",
  "range",
];
