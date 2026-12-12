export const API_ENDPOINTS = {
  AUTH: {
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    REFRESH: "/auth/refresh",
    LOGOUT: "/auth/logout",
    ME: "/auth/me",
    VERIFY_EMAIL_BASE: "/auth/verify-email",
    VERIFY_EMAIL: (token: string) =>
      `/auth/verify-email/${encodeURIComponent(token)}`,
  },

  TENANT: {
    CREATE: "/tenants",
  },

  DASHBOARD: {
    STATS: "dashboards/stats",
    MEAL_TREND: "dashboards/meal-trend",
  },

  PLAN: {
    LIST: "/plans",
    ACTIVE: "/plans/active",
    BY_ID: (id: number) => `/plans/${id}`,
    CREATE: "/plans",
    UPDATE: (id: number) => `/plans/${id}`,
    DELETE: (id: number) => `/plans/${id}`,
  },
  NOTICE: {
    LIST: "/notices",
    BY_ID: (id: number) => `/notices/${id}`,
    CREATE: "/notices",
    UPDATE: (id: number) => `/notices/${id}`,
    DELETE: (id: number) => `/notices/${id}`,
  },
  FEATURE: {
    LIST: "/features",
    ACTIVE: "/features/active",
    BY_ID: (id: number) => `/features/${id}`,
    CREATE: "/features",
    UPDATE: (id: number) => `/features/${id}`,
    DELETE: (id: number) => `/features/${id}`,
  },
  PLAN_FEATURE: {
    LIST: "/plan-features",
    BY_ID: (id: number) => `/plan-features/${id}`,
    BY_PLAN_ID: (planId: number) => `/plan-features/plan/${planId}`,
    CREATE: "/plan-features",
    UPDATE: (id: number) => `/plan-features/${id}`,
    DELETE: (id: number) => `/plan-features/${id}`,
  },
  SUBSCRIPTION: {
    CREATE: "/subscriptions",
    CURRENT: "/subscriptions/current",
    MY_SUBSCRIPTIONS: "/subscriptions/my-subscriptions",
    ACCESS: "/subscriptions/access",
    BY_ID: (id: number) => `/subscriptions/${id}`,
    ACTIVATE: (id: number) => `/subscriptions/${id}/activate`,
    CANCEL: (id: number) => `/subscriptions/${id}/cancel`,
    RENEW: (id: number) => `/subscriptions/${id}/renew`,
    CHANGE_PLAN: (id: number) => `/subscriptions/${id}/change-plan`,
  },
  PAYMENT: {
    CREATE: "/payments",
    LIST: "/payments/my-payments",
    BY_ID: (id: number) => `/payments/${id}`,
    BY_SUBSCRIPTION_ID: (subscriptionId: number) =>
      `/payments/subscription/${subscriptionId}`,
    VERIFY: (id: number) => `/payments/${id}/verify`,
  },
  MY_PROFILE: {
    INFO: "/my-profile/info",
    ALL: "/my-profile",
    AVATAR: "my-profile/avatar",
  },
  MONTHLY_CALCULATION: {
    CURRENT: "/monthly-calculations/current",
  },
  TENANT_MEMBERSHIP: {
    INVITES: "/invites",
    LIST: "/tenant-memberships",
    ALL: "/tenant-memberships/all",

    UPDATE_ROLE: (id: number) => `/tenant-memberships/${id}/role`,

    REMOVE: (id: number) => `/tenant-memberships/${id}`,
  },

  INVITE: {
    ACCEPT: "/invites/accept",
  },
  NOTIFICATION: {
    LIST: "/notifications",
    UNREAD_COUNT: "/notifications/unread-count",
    MARK_AS_READ: (id: number) => `/notifications/${id}/read`,
    DELETE: (id: number) => `/notifications/${id}`,
  },

  MODULE_ACCESS: {
    LIST: "/module-access",
    BY_MODULE_KEY: (moduleKey: string) =>
      `/module-access/${encodeURIComponent(moduleKey)}`,
    UPDATE_ACCESS_MODE: (moduleKey: string) =>
      `/module-access/${encodeURIComponent(moduleKey)}`,
  },

  MEAL_ENTRY: {
    LIST: "meal-entries",
    MY: "/meal-entries/my",
    TODAY_MEALS: "/meal-entries/today-meals",
    MEMBERS_MEAL_SUMMARY: "/meal-entries/members-meal-summary",
    CREATE: "/meal-entries",
    UPDATE: (id: number) => `/meal-entries/${id}`,
    DELETE: (id: number) => `/meal-entries/${id}`,
  },

  MEAL_REQUEST: {
    CREATE: "/meal-requests",
    CREATE_BY_DATE: "/meal-requests/create-by-date",
    MY_PENDING_REQ: "/meal-requests/pending/my",

    ALL_PENDING_REQ: "/meal-requests/pending-all",
    APPROVE_ALL: "/meal-requests/approve-all",
    APPROVE_ALL_ELIGIBLE: "/meal-requests/approve-all-eligible",
    APPROVE_RANGE: "/meal-requests/approve-range",
    APPROVAL_JOB_PROGRESS: (jobId: number) =>
      `/meal-requests/approval-jobs/${jobId}`,
    RETRY_APPROVAL_JOB: (jobId: number) =>
      `/meal-requests/approval-jobs/${jobId}/retry`,

    APPROVED_PENDING_REQ: (id: number) => `/meal-requests/approve/${id}`,
    REJECT_PENDING_REQ: (id: number) => `/meal-requests/reject/${id}`,
    PARMANENT_DELETE_REQ: (id: number) => `/meal-requests/${id}`,
  },

  MEAL_SETTING: {
    CURRENT: "/meal-settings",
    CREATE: "/meal-settings",
    UPDATE: "/meal-settings",
    DELETE: `/meal-settings`,
  },

  MEAL_PREFERENCE: {
    LIST_ME: "meal-preferences/me",
    UPSERT: "/meal-preferences",
  },

  MEAL_SESSION: {
    GET_OPEN: "/meal-sessions",
    OPEN: "/meal-sessions",
    CLOSE: (id: number) => `/meal-sessions/${id}/close`,
    GET_COMPLETED: `/meal-sessions/completed`,
  },
  MEAL_PLANNING: {
    DAILY: "/meal-plannings/daily",
    REJECT: "/meal-plannings",
  },

  EXPENSE: {
    GET_ALL: "/expenses",
    CREATE: "/expenses",
    SUMMARY: "/expenses/summary",
    GET_BY_ID: (id: number) => `/expenses/${id}`,
    UPDATE: (id: number) => `/expenses/${id}`,
    DELETE: (id: number) => `/expenses/${id}`,
  },
  PARTY_EXPENSE: {
    LIST: "/party-expenses",
    CREATE: "/party-expenses",
    MEMBERS: (id: number) => `/party-expenses/${id}/members`,
  },
  RICE: {
    LIST: "/rices",
    SUMMARY: "/rices/summary",
    BY_ID: (id: number) => `/rices/${id}`,
    DUE: (id: number) => `/rices/${id}/due`,
    CREATE: "/rices",
    UPDATE: (id: number) => `/rices/${id}`,
    DELETE: (id: number) => `/rices/${id}`,
  },

  RICE_PAYMENT: {
    CREATE: "/rice-payments",
    //server site use of rice route
    BULK_SETTLE: "/rices/bulk-settle",
    LIST: (riceId: number) => `/rice-payments/${riceId}`,
    TOTAL_PAID: (riceId: number) => `/rice-payments/${riceId}/total-paid`,
    DUE: (riceId: number) => `/rice-payments/${riceId}/due`,
    BY_ID: (riceId: number, id: number) => `/rice-payments/${riceId}/${id}`,
    UPDATE: (riceId: number, id: number) => `/rice-payments/${riceId}/${id}`,
    DELETE: (riceId: number, id: number) => `/rice-payments/${riceId}/${id}`,
  },
  DEPOSIT: {
    GET_ALL: "/deposits",
    MEMBER_DEPOSIT_SUMMARY: "/deposits/member-summary",
    SUMMARY: "/deposits/summary",
    CREATE: "/deposits",
    UPDATE: (id: number) => `/deposits/${id}`,
    DELETE: (id: number) => `/deposits/${id}`,
  },

  EGG_RATE: {
    CREATE: "/egg-rates",
    GET: "/egg-rates",
    UPDATE: "/egg-rates",
    DELETE: "/egg-rates",
  },

  SOLD_PRODUCT: {
    CREATE: "/sold-products",
    GET: "/sold-products",
    UPDATE: "/sold-products",
    DELETE: "/sold-products",
  },
  EGG: {
    CREATE: "/eggs",
    GET_ALL: "/eggs",
    GET_SUMMARY: "/eggs/summary",
    UPDATE: (id: number) => `/eggs/${id}`,
    DELETE: (id: number) => `/eggs/${id}`,
  },

  PAYMENT_METHOD: {
    GET_ALL: "/payment-methods",
    CREATE: "/payment-methods",
    UPDATE: (id: number) => `/payment-methods/${id}`,
    DELETE: (id: number) => `/payment-methods/${id}`,
  },

  AUDIT_LOG: {
    LIST: "/audit-logs",
    BY_ID: (id: string) => `/audit-logs/${encodeURIComponent(id)}`,
    ENTITY: (entityType: string, entityId: string | number) =>
      `/audit-logs/entity/${encodeURIComponent(entityType)}/${encodeURIComponent(String(entityId))}`,
    ACTOR: (actorId: number) => `/audit-logs/actor/${actorId}`,
  },

  SETTLEMENT: {
    LIST: "/settlements",
    MY: "/settlements/my",
    SUMMARY: "/settlements/summary",
    FROM_CALCULATION: "/settlements/from-calculation",
    CREATE: "/settlements",
    BY_ID: (id: string | number) =>
      `/settlements/${encodeURIComponent(String(id))}`,
    UPDATE: (id: string | number) =>
      `/settlements/${encodeURIComponent(String(id))}`,
    DELETE: (id: string | number) =>
      `/settlements/${encodeURIComponent(String(id))}`,
    CANCEL: (id: string | number) =>
      `/settlements/${encodeURIComponent(String(id))}/cancel`,
    RESOLVE_DISPUTE: (id: string | number) =>
      `/settlements/${encodeURIComponent(String(id))}/resolve-dispute`,
    ESCALATE_DISPUTE: (id: string | number) =>
      `/settlements/${encodeURIComponent(String(id))}/escalate-dispute`,
    SELF_SERVICE_FROM_CALCULATION: "/settlements/self-service/from-calculation",
    NEW_ATTEMPT: (id: string | number) =>
      `/settlements/${encodeURIComponent(String(id))}/new-attempt`,
  },
  SETTLEMENT_CONFIRMATION: {
    MY: "/settlement-confirmations/my",
    BY_ID: (id: string | number) =>
      `/settlement-confirmations/confirmation/${encodeURIComponent(String(id))}`,
    HISTORY: (settlementId: string | number) =>
      `/settlement-confirmations/${encodeURIComponent(String(settlementId))}/history`,
    MARK_PAID: (settlementId: string | number) =>
      `/settlement-confirmations/${encodeURIComponent(String(settlementId))}/mark-paid`,
    CONFIRM_RECEIVED: (settlementId: string | number) =>
      `/settlement-confirmations/${encodeURIComponent(String(settlementId))}/confirm-received`,
    APPROVE_MANAGER_PAYMENT: (settlementId: string | number) =>
      `/settlement-confirmations/${encodeURIComponent(String(settlementId))}/approve-manager-payment`,
    REJECT: (settlementId: string | number) =>
      `/settlement-confirmations/${encodeURIComponent(String(settlementId))}/reject`,
    DISPUTE: (settlementId: string | number) =>
      `/settlement-confirmations/${encodeURIComponent(String(settlementId))}/dispute`,
  },
  KHALA_BILL: {
    CREATE: "/khala-bills",
    GET_ALL: "/khala-bills",
    GET_BY_ID: (id: number) => `/khala-bills/${id}`,
    GET_DELETED: "/khala-bills/deleted",
    UPDATE: (id: number) => `/khala-bills/${id}`,
    DELETE: (id: number) => `/khala-bills/${id}`,
    RESTORE: (id: number) => `/khala-bills/${id}/restore`,
  },
  MONTHLY_CHARGE: {
    GET_ALL: "/monthly-charges",
    CREATE: "/monthly-charges",
    UPDATE: (id: number) => `/monthly-charges/${id}`,
  },
  CURRENT_BILL: {
    CREATE: "/current-bills",
    GET_ALL: "/current-bills",
    GET_BY_ID: (id: number) => `/current-bills/${id}`,
    UPDATE: (id: number) => `/current-bills/${id}`,
    DELETE: (id: number) => `/current-bills/${id}`,
    GET_DELETED: "/current-bills/deleted",
    RESTORE: (id: number) => `/current-bills/${id}/restore`,
  },
  PUSH_SUBSCRIPTION: {
    CREATE: "/push-subscriptions",
    ME: "/push-subscriptions/me",
    DELETE: "/push-subscriptions",
  },

  SYSTEM_MONITORING: {
    OVERVIEW: "/system-monitoring/overview",
    WORKERS: "/system-monitoring/workers",
    JOBS: "/system-monitoring/jobs",
    JOB: (source: string, jobId: string) =>
      `/system-monitoring/jobs/${encodeURIComponent(source)}/${encodeURIComponent(jobId)}`,
    ALERTS: "/system-monitoring/alerts",
    ACKNOWLEDGE_ALERT: (id: string) =>
      `/system-monitoring/alerts/${encodeURIComponent(id)}/acknowledge`,

    // --- Billing Monitoring Endpoints ---
    RECONCILE_PAYMENT: (paymentId: string) =>
      `/system-monitoring/billing/payments/${encodeURIComponent(paymentId)}/reconcile`,

    RETRY_SUBSCRIPTION_ACTIVATION: (subscriptionId: string) =>
      `/system-monitoring/billing/subscriptions/${encodeURIComponent(subscriptionId)}/retry-activation`,

    // Billing overview and operational lists
    BILLING_OVERVIEW: "/system-monitoring/billing/overview",
    BILLING_PAYMENTS: "/system-monitoring/billing/payments",
    BILLING_PAYMENT_DETAILS: (paymentId: string) =>
      `/system-monitoring/billing/payments/${encodeURIComponent(paymentId)}`,
    BILLING_SUBSCRIPTIONS: "/system-monitoring/billing/subscriptions",
    BILLING_SUBSCRIPTION_DIAGNOSTICS: (subscriptionId: string) =>
      `/system-monitoring/billing/subscriptions/${encodeURIComponent(subscriptionId)}/diagnostics`,
    BILLING_TENANT_MODULE_ACCESS: (tenantId: string) =>
      `/system-monitoring/billing/tenants/${encodeURIComponent(tenantId)}/module-access`,
    RECHECK_TENANT_MODULE_ACCESS: (tenantId: string) =>
      `/system-monitoring/billing/tenants/${encodeURIComponent(tenantId)}/module-access/recheck`,

    DIAGNOSE_TENANT_MODULE_ACCESS:
      "/system-monitoring/billing/tenants/module-access/diagnose",

    BILLING_RECONCILIATION_JOBS:
      "/system-monitoring/billing/reconciliation-jobs",
    BILLING_RECONCILIATION_JOB_DETAILS: (jobId: string) =>
      `/system-monitoring/billing/reconciliation-jobs/${encodeURIComponent(jobId)}`,

    RETRY_RECONCILIATION_JOB: (jobId: string) =>
      `/system-monitoring/billing/reconciliation-jobs/${encodeURIComponent(jobId)}/retry`,
  },

  NOTIFICATION_MONITORING: {
    // <-- NEW
    OVERVIEW: "/system-owner/notification-monitoring/overview",
    NOTIFICATIONS: "/system-owner/notification-monitoring/notifications",
    NOTIFICATION: (source: string, sourceEventId: string) =>
      `/system-owner/notification-monitoring/notifications/${encodeURIComponent(source)}/${encodeURIComponent(sourceEventId)}`,
    TENANTS: "/system-owner/notification-monitoring/tenants",
    TENANT: (tenantId: number) =>
      `/system-owner/notification-monitoring/tenants/${tenantId}`,
    MEMBER: (userId: number) =>
      `/system-owner/notification-monitoring/members/${userId}`,
    RETRY_STAGE: (source: string, sourceEventId: string, stage: string) =>
      `/system-owner/notification-monitoring/notifications/${encodeURIComponent(source)}/${encodeURIComponent(sourceEventId)}/stages/${encodeURIComponent(stage)}/retry`,
    RETRY_BATCH: "/system-owner/notification-monitoring/retry-batch",
  },
};
