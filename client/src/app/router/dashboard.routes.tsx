import { auditLogRoutes } from "@/modules/audit-log/routes/auditLog.routes";
import { currentBillRoutes } from "@/modules/current-bill/routes/currentBill.routes";
import { dashboardModuleRoutes } from "@/modules/dashboard/routes/dashboard.routes";
import { depositRoutes } from "@/modules/deposit/routes/deposit.routes";
import { expenseRoutes } from "@/modules/expense/routes/expense.routes";
import { featureRoutes } from "@/modules/feature/routes/feature.routes";
import { homeRoutes } from "@/modules/home/routes/home.routes";
import { khalaBillRoutes } from "@/modules/khala-bill/routes/khalaBill.routes";
import { mealEntryRoutes } from "@/modules/meal-entry/routes/mealEntry.routes";
import { mealPlanningRoutes } from "@/modules/meal-planning/routes/mealPlanning.routes";
import { mealPreferenceRoutes } from "@/modules/meal-preference/routes/mealPreference.routes";
import { mealRequestRoutes } from "@/modules/meal-request/routes/mealRequest.routes";
import { monthlyCalculationRoutes } from "@/modules/monthly-calculation/routes/monthlyCalculation.routes";
import { myProfileRoutes } from "@/modules/my-profile/routes/myProfile.routes";
import { noticeRoutes } from "@/modules/notice/routes/notice.routes";
import { notificationRoutes } from "@/modules/notification/routes/notification.routes";
import { paymentMethodRoutes } from "@/modules/payment-method/routes/paymentMethodRoutes";
import { paymentRoutes } from "@/modules/payment/routes/payment.routes";
import { planFeatureRoutes } from "@/modules/plan-feature/routes/planFeature.routes";
import { planRoutes } from "@/modules/plan/routes/plan.routes";
import { settingRoutes } from "@/modules/settings/routes/setting.routes";
import { settlementConfirmationRoutes } from "@/modules/settlement-confirmation/routes/settlementConfirmation.routes";
import { settlementRoutes } from "@/modules/settlement/routes/settlement.routes";
import { subscriptionRoutes } from "@/modules/subscription/routes/subscription.routes";
import { tenantRoutes } from "@/modules/tenant/routes/tenant.routes";
import { userManagementRoutes } from "@/modules/user-management/routes/userManagement.routes";
import { moduleAccessRoutes } from "@/modules/module-access/routes/moduleAccess.routes";
import { systemMonitoringRoutes } from "@/modules/system-monitoring/routes/systemMonitoring.routes";

export const dashboardRoutes = [
  systemMonitoringRoutes,
  auditLogRoutes,
  settlementRoutes,
  settlementConfirmationRoutes,
  paymentMethodRoutes,

  khalaBillRoutes,
  currentBillRoutes,
  noticeRoutes,
  mealRequestRoutes,
  depositRoutes,
  expenseRoutes,
  mealEntryRoutes,
  subscriptionRoutes,
  paymentRoutes,
  mealPlanningRoutes,
  monthlyCalculationRoutes,
  tenantRoutes,
  settingRoutes,
  myProfileRoutes,
  notificationRoutes,
  planRoutes,
  featureRoutes,
  planFeatureRoutes,
  mealPreferenceRoutes,
  userManagementRoutes,
  dashboardModuleRoutes,
  homeRoutes,
  moduleAccessRoutes,
];
