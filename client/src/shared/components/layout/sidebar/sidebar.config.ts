import { PERMISSIONS, type Permission } from "@/shared/constants/permissions";
import { ROUTES } from "@/shared/constants/routes";
import type { LucideIcon } from "lucide-react";

import {
  Calculator,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Crown,
  HandCoins,
  House,
  Key,
  LayoutDashboard,
  Puzzle,
  Receipt,
  ReceiptText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  Utensils,
  Wallet,
  Activity,
} from "lucide-react";
import type { TimelineTone } from "../../ui/Timeline";

export interface ISidebarItem {
  title: string;
  path: string;
  icon: LucideIcon;
  permission?: Permission;
  /**
   * Mobile bottom navigation
   *
   * primary -> show directly in bottom nav
   * more    -> show inside More menu
   */
  mobile?: "primary" | "more";
  desktop?: "primary" | "more";
  sessionVisibility?: "always" | "open" | "closed";
  tone: TimelineTone;
}
export const getSidebarItems = (isSessionClosed?: boolean) => {
  const sidebarItems: ISidebarItem[] = [
    {
      title: "Dashboard",
      path: ROUTES.DASHBOARD,
      icon: LayoutDashboard,
      permission: PERMISSIONS.USER_VIEW,
      mobile: "primary",
      desktop: "primary",
      tone: "primary",
    },

    {
      title: "Plans",
      path: ROUTES.PLANS,
      icon: Crown,
      permission: PERMISSIONS.PLAN_VIEW,
      mobile: "primary",
      desktop: "primary",
      tone: "success",
    },

    {
      title: "Features",
      path: ROUTES.FEATURE,
      icon: Puzzle,
      permission: PERMISSIONS.FEATURE_VIEW,
      mobile: "primary",
      desktop: "primary",
      tone: "info",
    },

    {
      title: "Plan Features",
      path: ROUTES.PLAN_FEATURE,
      icon: SlidersHorizontal,
      permission: PERMISSIONS.PLAN_FEATURE_VIEW,
      mobile: "primary",
      desktop: "primary",
      tone: "purple",
    },

    {
      title: "Request",
      path: ROUTES.PREFERENCE,
      icon: Utensils,
      permission: PERMISSIONS.MEAL_PREFERENCE_VIEW,
      mobile: "primary",
      desktop: "primary",
      sessionVisibility: "open",
      tone: "success",
    },
    {
      title: "Planning",
      path: ROUTES.MEAL_PLANNING,
      icon: ClipboardList,
      permission: PERMISSIONS.MEAL_PLANNING_VIEW,
      mobile: "primary",
      desktop: "primary",
      sessionVisibility: "open",
      tone: "purple",
    },

    {
      title: "Expense",
      path: ROUTES.EXPENSE,
      icon: Receipt,
      permission: PERMISSIONS.EXPENSE_VIEW,
      mobile: "primary",
      desktop: "primary",
      tone: "info",
    },

    {
      title: "Deposit",
      path: ROUTES.DEPOSIT,
      icon: Wallet,
      permission: PERMISSIONS.DEPOSIT_VIEW,
      mobile: "more",
      desktop: "primary",
      tone: "primary",
    },
    {
      title: "Current-bill",
      path: ROUTES.CURRENT_BILL,
      icon: ReceiptText,
      permission: PERMISSIONS.CURRENT_BILL_VIEW,
      mobile: "more",
      desktop: "primary",
      tone: "warning",
    },
    {
      title: "Khala-bill",
      path: ROUTES.KHALA_BILL,
      icon: House,
      permission: PERMISSIONS.KHALA_BILL_VIEW,
      mobile: "more",
      desktop: "primary",
      tone: "warning",
    },
    {
      title: "Meal Entry",
      path: ROUTES.MEAL_ENTRY,
      icon: ClipboardList,
      permission: PERMISSIONS.MEAL_ENTRY_VIEW,
      mobile: isSessionClosed ? "primary" : "more",
      desktop: isSessionClosed ? "primary" : "primary",
      tone: "secondary",
    },
    {
      title: "Members",
      path: ROUTES.USERS,
      icon: Users,
      permission: PERMISSIONS.USER_VIEW,
      mobile: "more",
      desktop: "primary",
      tone: "success",
    },

    {
      title: `${isSessionClosed ? "Calculation" : "Monthly Calculation"}`,
      path: ROUTES.MONTHLY_CALCULATION,
      icon: Calculator,
      permission: PERMISSIONS.MONTHLY_CALCULATION_VIEW,
      mobile: isSessionClosed ? "primary" : "more",
      desktop: isSessionClosed ? "primary" : "primary",
      tone: "accent",
    },
    {
      title: "Settlement",
      path: ROUTES.SETTLEMENT,
      icon: HandCoins,
      permission: PERMISSIONS.SETTLEMENT_VIEW,
      mobile: "more",
      desktop: "primary",
      sessionVisibility: "closed",
      tone: "warning",
    },
    {
      title: "Confirm Settlement",
      path: ROUTES.SETTLEMENT_CONFIRMATION,
      icon: ClipboardCheck,
      permission: PERMISSIONS.SETTLEMENT_VIEW,
      mobile: "more",
      desktop: "primary",
      sessionVisibility: "closed",
      tone: "success",
    },

    {
      title: "Subscription",
      path: ROUTES.SUBSCRIPTION,
      icon: CreditCard,
      permission: PERMISSIONS.SUBSCRIPTION_MANAGE,
      mobile: "more",
      desktop: "primary",
      sessionVisibility: "open",
      tone: "danger",
    },

    {
      title: "Payment",
      path: ROUTES.PAYMENT,
      icon: HandCoins,
      permission: PERMISSIONS.SUBSCRIPTION_MANAGE,
      mobile: "more",
      desktop: "primary",
      sessionVisibility: "open",
      tone: "info",
    },

    {
      title: "Audit Log",
      path: ROUTES.AUDIT_LOG,
      icon: ShieldCheck,
      permission: PERMISSIONS.AUDIT_LOG_VIEW,
      mobile: "more",
      desktop: "primary",
      sessionVisibility: "closed",
      tone: "info",
    },
    {
      title: "Module Access",
      path: ROUTES.MODULE_ACCESS,
      icon: Key,
      permission: PERMISSIONS.SYSTEM_MANAGE,
      mobile: "primary",
      desktop: "primary",
      tone: "success",
    },
    {
      title: "Monitoring",
      path: ROUTES.SYSTEM_MONITORING,
      icon: Activity,
      permission: PERMISSIONS.SYSTEM_MANAGE,
      mobile: "primary",
      desktop: "primary",
      tone: "info",
    },
    {
      title: "Settings",
      path: ROUTES.SETTINGS,
      icon: Settings,
      permission: PERMISSIONS.SETTINGS_VIEW,
      mobile: "more",
      desktop: "primary",
      tone: "danger",
    },
  ];

  return sidebarItems;
};
