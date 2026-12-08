/*
 * ============================================================================
 * CLIENT PERMISSION REGISTRY (UI-ONLY)
 * ============================================================================
 * Naming convention: `<resource>.<operation>` — resource in snake_case,
 * operation in lowercase (view | create | update | delete | manage).
 *
 * These identifiers are for UI visibility only. The server
 * (`server/src/helpers/permission.ts`) is the single source of truth for
 * actual authorization — every API call is re-enforced server-side.
 *
 * NOTE: identifier values are NOT sent to the server; renaming them is
 * a client-only refactor and requires no migration, as long as every
 * usage imports from this registry (no raw string literals).
 * ============================================================================
 */
export const PERMISSIONS = {
  // tenant
  TENANT_CREATE: "tenant.create",

  // plan
  PLAN_VIEW: "plan.view",
  PLAN_CREATE: "plan.create",
  PLAN_UPDATE: "plan.update",
  PLAN_DELETE: "plan.delete",

  // feature
  FEATURE_VIEW: "feature.view",
  FEATURE_CREATE: "feature.create",
  FEATURE_UPDATE: "feature.update",
  FEATURE_DELETE: "feature.delete",

  // plan feature
  PLAN_FEATURE_VIEW: "plan_feature.view",
  PLAN_FEATURE_CREATE: "plan_feature.create",
  PLAN_FEATURE_UPDATE: "plan_feature.update",
  PLAN_FEATURE_DELETE: "plan_feature.delete",

  // subscription
  SUBSCRIPTION_VIEW: "subscription.view",
  SUBSCRIPTION_CREATE: "subscription.create",
  SUBSCRIPTION_UPDATE: "subscription.update",
  SUBSCRIPTION_DELETE: "subscription.delete",
  SUBSCRIPTION_MANAGE: "subscription.manage",

  // monthly-calculation
  MONTHLY_CALCULATION_VIEW: "monthly_calculation.view",

  // User
  USER_VIEW: "user.view",
  USER_CREATE: "user.create",
  USER_UPDATE: "user.update",
  USER_DELETE: "user.delete",
  USER_INVITE: "user.invite",

  // meal preference
  MEAL_PREFERENCE_VIEW: "meal_preference.view",
  MEAL_PREFERENCE_UPDATE: "meal_preference.update",

  // Meal Session
  MEAL_SESSION_VIEW: "meal_session.view",
  MEAL_SESSION_OPEN: "meal_session.create",
  MEAL_SESSION_UPDATE: "meal_session.update",
  MEAL_SESSION_CLOSE: "meal_session.close",

  // Meal Entry
  MEAL_ENTRY_VIEW: "meal_entry.view",
  MEAL_ENTRY_CREATE: "meal_entry.create",
  MEAL_ENTRY_UPDATE: "meal_entry.update",

  MEAL_REQUEST_CREATE: "meal_request.create",

  // meal setting
  MEAL_SETTING_VIEW: "meal_setting.view",
  MEAL_SETTING_CREATE: "meal_setting.create",
  MEAL_SETTING_UPDATE: "meal_setting.update",
  MEAL_SETTING_DELETE: "meal_setting.delete",

  // meal planning
  MEAL_PLANNING_VIEW: "meal_planning.view",
  MEAL_PLANNING_CREATE: "meal_planning.create",
  MEAL_PLANNING_UPDATE: "meal_planning.update",
  MEAL_PLANNING_DELETE: "meal_planning.delete",
  MEAL_PLANNING_MANAGE: "meal_planning.manage",

  // Expense
  EXPENSE_VIEW: "expense.view",
  EXPENSE_CREATE: "expense.create",
  EXPENSE_UPDATE: "expense.update",
  EXPENSE_DELETE: "expense.delete",

  // Deposit
  DEPOSIT_VIEW: "deposit.view",
  DEPOSIT_CREATE: "deposit.create",
  DEPOSIT_UPDATE: "deposit.update",
  DEPOSIT_DELETE: "deposit.delete",

  // Calculation
  CALCULATION_VIEW: "calculation.view",
  CALCULATION_RUN: "calculation.run",

  // Notice
  NOTICE_VIEW: "notice.view",
  NOTICE_CREATE: "notice.create",
  NOTICE_UPDATE: "notice.update",
  NOTICE_DELETE: "notice.delete",

  // Settings
  SETTINGS_VIEW: "settings.view",
  SETTINGS_UPDATE: "settings.update",

  PLANS_CREATE: "plan.create",

  // System
  SYSTEM_MANAGE: "system.manage",

  // payment method
  PAYMENT_METHOD_CREATE: "payment_method.create",
  PAYMENT_METHOD_UPDATE: "payment_method.update",
  PAYMENT_METHOD_VIEW: "payment_method.view",

  // Audit Log
  AUDIT_LOG_VIEW: "audit_log.view",

  // Settlement
  SETTLEMENT_VIEW: "settlement.view",
  SETTLEMENT_CREATE: "settlement.create",
  SETTLEMENT_UPDATE: "settlement.update",

  // current bill
  CURRENT_BILL_VIEW: "current_bill.view",
  CURRENT_BILL_CREATE: "current_bill.create",
  CURRENT_BILL_UPDATE: "current_bill.update",
  CURRENT_BILL_DELETE: "current_bill.delete",

  // Khala Bill
  KHALA_BILL_VIEW: "khala_bill.view",
  KHALA_BILL_CREATE: "khala_bill.create",
  KHALA_BILL_UPDATE: "khala_bill.update",
  KHALA_BILL_DELETE: "khala_bill.delete",
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
