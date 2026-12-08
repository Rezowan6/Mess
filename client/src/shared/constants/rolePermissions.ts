import { PERMISSIONS } from "./permissions";
import { ROLES, type Role } from "./roles";

/*
 * ============================================================================
 * CLIENT ROLE -> PERMISSION MAPPING (UI-ONLY)
 * ============================================================================
 * This mapping mirrors the SERVER authorization policy defined in
 * `server/src/helpers/permission.ts`. The server is authoritative; this
 * mapping exists solely to hide/disable UI elements the active role
 * cannot use.
 *
 * Alignment rules (must match server policy):
 *   - TENANT_CREATE: any authenticated user may create a tenant
 *     (server: `tenantCreateAccess = [auth]`), so every role has it.
 *   - CURRENT_BILL_VIEW / KHALA_BILL_VIEW: every tenant member can view
 *     bills (server: `currentBillReadAccess` / `khalaBillReadAccess`).
 *     Management (create/update/delete) is restricted to the
 *     corresponding bill-manager role.
 *   - PAYMENT_METHOD_VIEW: every tenant member (billing flows need it);
 *     create/update/delete is manager-only on the server.
 * ============================================================================
 */

export const ROLE_PERMISSIONS: Record<Role, string[]> = {
  [ROLES.SYSTEM_OWNER]: [
    // ? plan
    PERMISSIONS.PLAN_VIEW,
    PERMISSIONS.PLAN_CREATE,
    PERMISSIONS.PLAN_UPDATE,
    PERMISSIONS.PLAN_DELETE,

    // ? feature
    PERMISSIONS.FEATURE_VIEW,
    PERMISSIONS.FEATURE_CREATE,
    PERMISSIONS.FEATURE_UPDATE,
    PERMISSIONS.FEATURE_DELETE,

    // ? plan_feature
    PERMISSIONS.PLAN_FEATURE_VIEW,
    PERMISSIONS.PLAN_FEATURE_CREATE,
    PERMISSIONS.PLAN_FEATURE_UPDATE,
    PERMISSIONS.PLAN_FEATURE_DELETE,

    // ? setting
    PERMISSIONS.SETTINGS_VIEW,

    // ? audit log
    PERMISSIONS.AUDIT_LOG_VIEW,

    // todo: system management but not used mone hoy.
    PERMISSIONS.SYSTEM_MANAGE,
  ],

  [ROLES.ADMIN]: [
    // ? user
    PERMISSIONS.USER_VIEW,
    PERMISSIONS.USER_CREATE,
    PERMISSIONS.USER_UPDATE,
    PERMISSIONS.USER_DELETE,
    PERMISSIONS.USER_INVITE,

    // ? meal setting
    PERMISSIONS.MEAL_SETTING_VIEW,

    // ? meal_request
    PERMISSIONS.MEAL_REQUEST_CREATE,

    // ? meal preference
    PERMISSIONS.MEAL_PREFERENCE_UPDATE,
    PERMISSIONS.MEAL_PREFERENCE_VIEW,

    // ? meal session
    PERMISSIONS.MEAL_SESSION_VIEW,

    // ? meal entry
    PERMISSIONS.MEAL_ENTRY_VIEW,

    // ? expense
    PERMISSIONS.EXPENSE_VIEW,

    // ? deposit
    PERMISSIONS.DEPOSIT_VIEW,

    // ? notice
    PERMISSIONS.NOTICE_VIEW,
    PERMISSIONS.NOTICE_CREATE,
    PERMISSIONS.NOTICE_UPDATE,
    PERMISSIONS.NOTICE_DELETE,

    // ? setting
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_UPDATE,

    // ? subcripton
    PERMISSIONS.SUBSCRIPTION_VIEW,
    PERMISSIONS.SUBSCRIPTION_CREATE,
    PERMISSIONS.SUBSCRIPTION_MANAGE,

    // ? payment method (view only — server policy: manager-only CRUD)
    PERMISSIONS.PAYMENT_METHOD_VIEW,

    // ? bills (view-only — server: all tenant members can read)
    // PERMISSIONS.CURRENT_BILL_VIEW,
    // PERMISSIONS.KHALA_BILL_VIEW,

    // ? audit log
    PERMISSIONS.AUDIT_LOG_VIEW,

    // ? settlement
    PERMISSIONS.SETTLEMENT_VIEW,
  ],

  [ROLES.MANAGER]: [
    // ? subscription
    PERMISSIONS.SUBSCRIPTION_VIEW,
    PERMISSIONS.SUBSCRIPTION_CREATE,
    PERMISSIONS.SUBSCRIPTION_MANAGE,

    // ? meal_request
    PERMISSIONS.MEAL_REQUEST_CREATE,

    // ? tenant
    PERMISSIONS.TENANT_CREATE,

    // ? monthly calculation
    PERMISSIONS.MONTHLY_CALCULATION_VIEW,

    // ? user
    PERMISSIONS.USER_VIEW,

    // ? meal preference
    PERMISSIONS.MEAL_PREFERENCE_VIEW,
    PERMISSIONS.MEAL_PREFERENCE_UPDATE,

    // ? meal session
    PERMISSIONS.MEAL_SESSION_VIEW,
    PERMISSIONS.MEAL_SESSION_OPEN,
    PERMISSIONS.MEAL_SESSION_CLOSE,
    PERMISSIONS.MEAL_SESSION_UPDATE,

    // ? meal planning
    PERMISSIONS.MEAL_PLANNING_VIEW,
    PERMISSIONS.MEAL_PLANNING_CREATE,
    PERMISSIONS.MEAL_PLANNING_DELETE,
    PERMISSIONS.MEAL_PLANNING_UPDATE,

    // ? mela entry
    PERMISSIONS.MEAL_ENTRY_VIEW,
    PERMISSIONS.MEAL_ENTRY_CREATE,
    PERMISSIONS.MEAL_ENTRY_UPDATE,

    // ? meal setting
    PERMISSIONS.MEAL_SETTING_VIEW,
    PERMISSIONS.MEAL_SETTING_CREATE,
    PERMISSIONS.MEAL_SETTING_UPDATE,
    PERMISSIONS.MEAL_SETTING_DELETE,

    // ? expense
    PERMISSIONS.EXPENSE_VIEW,
    PERMISSIONS.EXPENSE_CREATE,
    PERMISSIONS.EXPENSE_UPDATE,
    PERMISSIONS.EXPENSE_DELETE,

    // ? deposit
    PERMISSIONS.DEPOSIT_VIEW,
    PERMISSIONS.DEPOSIT_CREATE,
    PERMISSIONS.DEPOSIT_UPDATE,
    PERMISSIONS.DEPOSIT_DELETE,

    //  ? notice
    PERMISSIONS.NOTICE_VIEW,
    PERMISSIONS.NOTICE_CREATE,
    PERMISSIONS.NOTICE_UPDATE,

    // ? settings
    PERMISSIONS.SETTINGS_VIEW,

    // ? payment method
    PERMISSIONS.PAYMENT_METHOD_CREATE,
    PERMISSIONS.PAYMENT_METHOD_UPDATE,
    PERMISSIONS.PAYMENT_METHOD_VIEW,

    // ? audit log
    PERMISSIONS.AUDIT_LOG_VIEW,

    // ? settlement
    PERMISSIONS.SETTLEMENT_VIEW,
    PERMISSIONS.SETTLEMENT_CREATE,
    PERMISSIONS.SETTLEMENT_UPDATE,

    // ? bills (view-only — server: all tenant members can read)
    PERMISSIONS.CURRENT_BILL_VIEW,
    PERMISSIONS.KHALA_BILL_VIEW,
  ],

  [ROLES.MEMBER]: [
    // ? user
    PERMISSIONS.USER_VIEW,

    // ? meal request
    PERMISSIONS.MEAL_REQUEST_CREATE,

    // ? meal setting
    PERMISSIONS.MEAL_SETTING_VIEW,

    // ? meal preference
    PERMISSIONS.MEAL_PREFERENCE_UPDATE,
    PERMISSIONS.MEAL_PREFERENCE_VIEW,

    // ? meal session
    PERMISSIONS.MEAL_SESSION_VIEW,

    // ? expense
    PERMISSIONS.EXPENSE_VIEW,

    // ? notice
    PERMISSIONS.NOTICE_VIEW,

    // ? settings
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_UPDATE,

    // ? tenant
    PERMISSIONS.TENANT_CREATE,

    // ? payment method (view only — server policy: manager-only CRUD)
    PERMISSIONS.PAYMENT_METHOD_VIEW,

    // ? bills (view-only — server: all tenant members can read)
    PERMISSIONS.CURRENT_BILL_VIEW,
    PERMISSIONS.KHALA_BILL_VIEW,
  ],

  [ROLES.MESS_MALIK]: [
    // ? user
    PERMISSIONS.USER_VIEW,

    // ? setting
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_UPDATE,
    PERMISSIONS.MEAL_SETTING_VIEW,

    // ? payment method (view only — server policy: manager-only CRUD)
    PERMISSIONS.PAYMENT_METHOD_VIEW,

    // ? bills (view-only — server: all tenant members can read)
    PERMISSIONS.CURRENT_BILL_VIEW,
    PERMISSIONS.KHALA_BILL_VIEW,
  ],

  [ROLES.KHALA_BILL_MANAGER]: [
    // ? user
    PERMISSIONS.USER_VIEW,

    // ? meal request
    PERMISSIONS.MEAL_REQUEST_CREATE,

    // ? meal setting
    PERMISSIONS.MEAL_SETTING_VIEW,

    // ? meal preference
    PERMISSIONS.MEAL_PREFERENCE_UPDATE,
    PERMISSIONS.MEAL_PREFERENCE_VIEW,

    // ? meal session
    PERMISSIONS.MEAL_SESSION_VIEW,

    // ? expense
    PERMISSIONS.EXPENSE_VIEW,

    // ? notice
    PERMISSIONS.NOTICE_VIEW,

    // ? settings
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_UPDATE,

    // ? tenant
    PERMISSIONS.TENANT_CREATE,

    // ? payment method
    PERMISSIONS.PAYMENT_METHOD_CREATE,
    PERMISSIONS.PAYMENT_METHOD_UPDATE,
    PERMISSIONS.PAYMENT_METHOD_VIEW,

    // ? Khala Bill - Full CRUD
    PERMISSIONS.KHALA_BILL_VIEW,
    PERMISSIONS.KHALA_BILL_CREATE,
    PERMISSIONS.KHALA_BILL_UPDATE,
    PERMISSIONS.KHALA_BILL_DELETE,

    // ? current bill (view-only — server: all tenant members can read)
    PERMISSIONS.CURRENT_BILL_VIEW,
  ],

  [ROLES.CURRENT_BILL_MANAGER]: [
    // ? user
    PERMISSIONS.USER_VIEW,

    // ? meal request
    PERMISSIONS.MEAL_REQUEST_CREATE,

    // ? meal setting
    PERMISSIONS.MEAL_SETTING_VIEW,

    // ? meal preference
    PERMISSIONS.MEAL_PREFERENCE_UPDATE,
    PERMISSIONS.MEAL_PREFERENCE_VIEW,

    // ? meal session
    PERMISSIONS.MEAL_SESSION_VIEW,

    // ? expense
    PERMISSIONS.EXPENSE_VIEW,

    // ? notice
    PERMISSIONS.NOTICE_VIEW,

    // ? settings
    PERMISSIONS.SETTINGS_VIEW,
    PERMISSIONS.SETTINGS_UPDATE,

    // ? tenant
    PERMISSIONS.TENANT_CREATE,

    // ? payment method (view only — server policy: manager-only CRUD)
    PERMISSIONS.PAYMENT_METHOD_VIEW,

    // ? Current Bill - Full CRUD
    PERMISSIONS.CURRENT_BILL_VIEW,
    PERMISSIONS.CURRENT_BILL_CREATE,
    PERMISSIONS.CURRENT_BILL_UPDATE,
    PERMISSIONS.CURRENT_BILL_DELETE,

    // ? khala bill (view-only — server: all tenant members can read)
    PERMISSIONS.KHALA_BILL_VIEW,
  ],
};
