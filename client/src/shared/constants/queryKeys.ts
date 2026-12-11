import { auditLogs } from "@/modules/audit-log/query/auditLog.querykey";
import { currentBill } from "@/modules/current-bill/query/currentBill.querykey";
import { deposits } from "@/modules/deposit/query/deposit.querykey";
import { eggRates } from "@/modules/egg-rate/query/eggRate.querykey";
import { eggs } from "@/modules/egg/query/egg.querykey";
import { expenses } from "@/modules/expense/query/expense.querykey";
import { khalaBill } from "@/modules/khala-bill/query/khalaBill.querykey";
import { mealPlannings } from "@/modules/meal-planning/query/mealPlanning.querykey";
import { monthlyCharges } from "@/modules/monthly-charge/query/monthlyCharge.querykey";
import { mealPreferences } from "@/modules/meal-preference/query/mealPrefeerence.querykey";
import { mealRequests } from "@/modules/meal-request/query/mealRequest.querykey";
import { mealSessions } from "@/modules/meal-session/query/mealSession.querykey";
import { mealSettings } from "@/modules/meal-setting/query/mealSetting.query";
import { notices } from "@/modules/notice/query/notice.querykey";
import { notifications } from "@/modules/notification/query/notifications.query";
import { partyExpenses } from "@/modules/party-expense/query/partyExpense.querykey";
import { paymentMethods } from "@/modules/payment-method/query/paymentMethods.querykeys";
import { ricePayments } from "@/modules/rice-payment/query/ricePayment.querykey";
import { rice } from "@/modules/rice/query/rice.querykey";
import { settlementConfirmation } from "@/modules/settlement-confirmation/query/settlementConfirmation.querykey";
import { settlements } from "@/modules/settlement/query/settlement.querykey";
import { soldProducts } from "@/modules/sold-product/query/soldProduct.querykey";
import { tenants } from "@/modules/user-management/query/user.querykey";
import type {
  IMonitoringAlertListParams,
  IMonitoringJobListParams,
  MonitoringJobSource,
} from "@/modules/system-monitoring/types/systemMonitoring.types";

export const queryKeys = {
  // ============================================================
  // AUTH
  // ============================================================
  auth: {
    all: ["auth"] as const,
    me: ["auth", "me"] as const,
  },

  // ============================================================
  // TENANTS
  // ============================================================
  tenants,

  // ============================================================
  // PLANS
  // ============================================================

  plans: {
    all: ["plans"] as const,
    active: ["plans", "active"] as const,
    list: ["plans", "list"] as const,

    byId: (id: number) => ["plans", id] as const,
  },

  // ============================================================
  // FEATURES
  // ============================================================

  features: {
    all: ["features"] as const,

    list: ["features", "list"] as const,

    byId: (id: number) => ["features", "byId", id] as const,
  },

  // ============================================================
  // PLAN FEATURES
  // ============================================================

  planFeatures: {
    all: ["planFeatures"] as const,

    list: ["planFeatures", "list"] as const,

    byId: (id: number) => ["planFeatures", id] as const,

    byPlanId: (planId: number | undefined) =>
      ["planFeatures", "plan", planId] as const,
  },

  // ============================================================
  // SUBSCRIPTIONS
  // Subscription is tenant based, not meal-session based.
  // ============================================================
  subscriptions: {
    all: (tenantId?: number) => ["subscriptions", tenantId] as const,
    access: (tenantId?: number) =>
      ["subscriptions", tenantId, "access"] as const,
    current: (tenantId?: number) =>
      ["subscriptions", tenantId, "current"] as const,

    mySubscriptions: (tenantId?: number) =>
      ["subscriptions", tenantId, "my-subscriptions"] as const,

    byId: (tenantId?: number | undefined, id?: number) =>
      ["subscriptions", tenantId, "byId", id] as const,
  },

  // ============================================================
  // MODULE ACCESS
  // Global configuration,
  // ============================================================

  moduleAccess: {
    all: ["moduleAccess"] as const,

    list: () => ["moduleAccess", "list"] as const,

    detail: (moduleKey: string) =>
      ["moduleAccess", "detail", moduleKey] as const,
  },

  // ============================================================
  // PAYMENTS
  // Payment is tenant/subscription based, not meal-session based.
  // ============================================================
  payments: {
    all: (tenantId?: number) => ["payments", tenantId] as const,

    list: (tenantId?: number) => ["payments", tenantId, "list"] as const,

    byId: (tenantId?: number | undefined, id?: number) =>
      ["payments", tenantId, "byId", id] as const,

    bySubscriptionId: (
      tenantId?: number | undefined,
      subscriptionId?: number,
    ) => ["payments", tenantId, "bySubscriptionId", subscriptionId] as const,
  },

  // ============================================================
  // MONTHLY CALCULATIONS
  // Session based
  // ============================================================

  monthlyCalculations: {
    current: (tenantId?: number, mealSessionId?: number, search = "") =>
      [
        "monthly-calculations",
        tenantId,
        mealSessionId,
        "current",
        search,
      ] as const,
  },

  // ============================================================
  // MY PROFILE
  // Profile is tenant based, meal-session based.
  // ============================================================

  myProfile: {
    current: (tenantId?: number, mealSessionId?: number) =>
      ["my-profile", tenantId, mealSessionId, "current"] as const,
    all: (tenantId?: number, mealSessionId?: number) =>
      ["my-profile", tenantId, mealSessionId, "current"] as const,
  },

  // ============================================================
  // MEAL SESSIONS
  // Session list itself does not need another session ID.
  // ============================================================
  mealSessions,

  // ============================================================
  // MEAL ENTRIES
  // Tenant + Meal Session based
  // ============================================================
  mealEntries: {
    all: (tenantId?: number, mealSessionId?: number) =>
      ["mealEntries", tenantId, mealSessionId] as const,

    membersMealSummary: (tenantId?: number, mealSessionId?: number) =>
      ["mealEntries", tenantId, mealSessionId, "member-meal-summary"] as const,

    list: (tenantId?: number, mealSessionId?: number) =>
      ["mealEntries", tenantId, mealSessionId, "list"] as const,

    my: (tenantId?: number, mealSessionId?: number) =>
      ["mealEntries", tenantId, mealSessionId, "my"] as const,

    todayMeals: (tenantId?: number, mealSessionId?: number) =>
      ["mealEntries", tenantId, mealSessionId, "daily"] as const,

    dailySummary: (tenantId?: number, mealSessionId?: number) =>
      ["mealEntries", tenantId, mealSessionId, "daily-summary"] as const,

    summary: (tenantId?: number, mealSessionId?: number) =>
      ["mealEntries", tenantId, mealSessionId, "summary"] as const,

    memberSummary: (tenantId?: number, mealSessionId?: number) =>
      ["mealEntries", tenantId, mealSessionId, "member-summary"] as const,
  },

  // ============================================================
  // MEAL REQUESTS
  // Tenant + Meal Session based
  // ============================================================
  mealRequests,

  // ============================================================
  // NOTICES
  // Tenant + Meal Session based
  // ============================================================
  notices,

  // ============================================================
  // MEAL PREFERENCE
  // Tenant + Meal Session based
  // ============================================================
  mealPreferences,

  // ============================================================
  // MEAL PLANNING
  // Tenant + Meal Session based
  // ============================================================
  mealPlannings,

  // ============================================================
  // MEAL SETTINGS
  // Tenant + Meal Session based
  // ============================================================

  mealSettings,

  // ============================================================
  // DEPOSITS
  // Tenant + Meal Session based
  // ============================================================
  deposits,
  // ============================================================
  // EGGS
  // Tenant + Meal Session based
  // ============================================================

  eggs,
  // ============================================================
  // EGG RATES
  // Tenant + meal-session based
  // ============================================================

  eggRates,

  // ============================================================
  // SOLD PRODUCTS
  // Tenant + meal-session based
  // ============================================================

  soldProducts,

  // ============================================================
  // DASHBOARD
  // Tenant + Meal Session based
  // ============================================================

  dashboard: {
    all: (tenantId?: number, mealSessionId?: number) =>
      ["dashboard", tenantId, mealSessionId] as const,

    stats: (tenantId?: number, mealSessionId?: number) =>
      ["dashboard", tenantId, mealSessionId, "stats"] as const,

    mealTrend: (tenantId?: number, mealSessionId?: number) =>
      ["dashboard", tenantId, mealSessionId, "meal-trend"] as const,
  },

  // ============================================================
  // EXPENSES
  // Tenant + Meal Session based
  // ============================================================

  expenses,

  // ============================================================
  // RICE
  // Tenant + Meal Session based
  // ============================================================

  rice,

  // ============================================================
  // RICE PAYMENT
  // Tenant + Meal Session + Rice based
  // ============================================================

  ricePayments,
  // ============================================================
  // PARTY EXPENSES
  // Tenant + Meal Session based
  // ============================================================
  partyExpenses,

  // ============================================================
  // NOTIFICATIONS
  // Tenant + Meal Session based
  // ============================================================
  notifications,

  auditLogs,

  paymentMethods,
  // SETTLEMENTS — Tenant + Meal Session based
  settlements,

  settlementConfirmations: settlementConfirmation,

  khalaBill,

  currentBill,

  monthlyCharges,

  // ============================================================
  // SYSTEM MONITORING
  // Global System Owner scope. No tenant or meal session.
  // ============================================================
  systemMonitoring: {
    all: ["system-monitoring"] as const,

    overview: ["system-monitoring", "overview"] as const,

    workers: ["system-monitoring", "workers"] as const,

    jobs: (params?: IMonitoringJobListParams) =>
      ["system-monitoring", "jobs", params ?? {}] as const,

    jobDetails: (source?: MonitoringJobSource, jobId?: string) =>
      ["system-monitoring", "job", source, jobId] as const,

    alerts: (params?: IMonitoringAlertListParams) =>
      ["system-monitoring", "alerts", params ?? {}] as const,
  },
};
