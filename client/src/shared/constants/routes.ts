export const ROUTES = {
  HOME: "/home",

  LOGIN: "/login",
  FORBIDDEN: "/403",
  VERIFY_EMAIL: "/verify-email/:token",

  INVITES_ACCEPT: "/invite/accept/:token",

  REGISTER: "/register",

  DASHBOARD: "/dashboard",

  MY_PROFILE: "/my-profile",

  TENANT: "/create-mess",

  USERS: "/users",

  PREFERENCE: "/preferences",

  MEAL_SESSION: "/meal-sessions",

  MEAL_ENTRY: "/meal-entries",

  MEAL_REQUEST: "/meal-request",

  MEAL_PLANNING: "/meal-planning",

  NOTIFICATIONS: "/notifications",
  NOTICE: "/notices",

  EXPENSE: "/expenses",

  PARTY_EXPENSE: "/party-expenses",

  DEPOSIT: "/deposits",

  MONTHLY_CALCULATION: "/monthly-calculation",

  PLANS: "/plans",
  FEATURE: "/features",
  PLAN_FEATURE: "/plan-features",
  SUBSCRIPTION: "/subscription",

  PAYMENT: "/payments",

  SETTINGS: "/settings",

  PAYMENT_METHOD: "/payment-methods",

  AUDIT_LOG: "/audit-logs",

  SETTLEMENT: "/settlements",
  SETTLEMENT_CONFIRMATION: "/settlement-confirmations",

  CURRENT_BILL: "/current-bills",

  KHALA_BILL: "/khala-bills",
  MODULE_ACCESS: "/module-access",

  SYSTEM_MONITORING: "/system-monitoring",
  SYSTEM_MONITORING_WORKERS: "/system-monitoring/workers",
  SYSTEM_MONITORING_JOBS: "/system-monitoring/jobs",
  SYSTEM_MONITORING_ALERTS: "/system-monitoring/alerts",
  SYSTEM_MONITORING_NOTIFICATIONS: "/system-monitoring/notifications",
  SYSTEM_MONITORING_BILLING: "/system-monitoring/billing",
  SYSTEM_MONITORING_BILLING_PAYMENTS: "/system-monitoring/billing/payments",
  SYSTEM_MONITORING_BILLING_SUBSCRIPTIONS:
    "/system-monitoring/billing/subscriptions",
  SYSTEM_MONITORING_BILLING_MODULE_ACCESS:
    "/system-monitoring/billing/module-access",
  SYSTEM_MONITORING_BILLING_JOBS: "/system-monitoring/billing/jobs",
} as const;
