import authRouter from "@/modules/auth/auth.routes.js";
import auditLogRouter from "@/modules/auditLog/auditLog.route.js";
import currentBillRouter from "@/modules/currentBill/currentBill.route.js";
import dashboardRouter from "@/modules/dashboard/dashboard.route.js";
import depositRouter from "@/modules/deposit/deposit.route.js";
import eggRouter from "@/modules/egg/egg.route.js";
import eggRateRouter from "@/modules/eggRates/eggRate.route.js";
import expensesRouter from "@/modules/expenses/expenses.route.js";
import featureRouter from "@/modules/feature/feature.route.js";
import invitesRouter from "@/modules/invite/invite.route.js";
import khalaBillRouter from "@/modules/khalaBill/khalaBill.route.js";
import mealEntriesRouter from "@/modules/mealEntry/mealEntry.route.js";
import mealPlanningRouter from "@/modules/mealPlanning/mealPlanning.route.js";
import mealPreferenceRouter from "@/modules/MealPreference/mealPreference.route.js";
import mealRequestRouter from "@/modules/mealRequest/mealRequest.route.js";
import mealSessionRouter from "@/modules/mealSession/mealSession.route.js";
import mealSettingRouter from "@/modules/mealSetting/mealSetting.route.js";
import monthlyChargeRouter from "@/modules/monthlyCharge/monthlyCharge.route.js";
import monthlyCalculationRouter from "@/modules/monthlyCalculation/monthlyCalculation.route.js";
import myProfileRouter from "@/modules/myProfile/myProfile.route.js";
import noticesRouter from "@/modules/notice/notice.route.js";
import notificationRouter from "@/modules/notification/notification.route.js";
import partyExpenseRouter from "@/modules/PartyExpense/partyExpense.route.js";
import paymentRouter from "@/modules/payment/payment.route.js";
import paymentMethodRouter from "@/modules/paymentMethod/paymentMethod.route.js";
import planRouter from "@/modules/plan/plan.route.js";
import planFeatureRouter from "@/modules/planFeature/planFeature.route.js";
import riceRouter from "@/modules/rice/rice.route.js";
import ricePaymentRouter from "@/modules/ricePayment/ricePayment.route.js";
import settlementRouter from "@/modules/settlement/settlement.route.js";
import settlementConfirmationRouter from "@/modules/settlementConfirmation/settlementConfirmation.route.js";
import soldProductRouter from "@/modules/soldProduct/soldProduct.route.js";
import subscriptionRouter from "@/modules/subscription/subscription.route.js";
import tenantRoute from "@/modules/tenant/tenant.route.js";
import tenantMembershipRouter from "@/modules/tenantMembership/tenantMembership.route.js";
import pushSubscriptionRouter from "@/modules/pushSubscription/pushSubscription.route.js";
import moduleAccessRouter from "@/modules/moduleAccess/moduleAccess.route.js";
import notificationMonitoringRouter from "@/modules/notificationMonitoring/notificationMonitoring.route.js";
import systemMonitoringRouter from "@/modules/systemMonitoring/systemMonitoring.route.js";

export {
  notificationMonitoringRouter,
  systemMonitoringRouter,
  moduleAccessRouter,
  auditLogRouter,
  pushSubscriptionRouter,
  authRouter,
  currentBillRouter,
  dashboardRouter,
  depositRouter,
  eggRateRouter,
  eggRouter,
  expensesRouter,
  featureRouter,
  invitesRouter,
  khalaBillRouter,
  mealEntriesRouter,
  mealPlanningRouter,
  mealPreferenceRouter,
  mealRequestRouter,
  mealSessionRouter,
  mealSettingRouter,
  monthlyChargeRouter,
  monthlyCalculationRouter,
  myProfileRouter,
  noticesRouter,
  notificationRouter,
  partyExpenseRouter,
  paymentMethodRouter,
  paymentRouter,
  planFeatureRouter,
  planRouter,
  ricePaymentRouter,
  riceRouter,
  settlementRouter,
  settlementConfirmationRouter,
  soldProductRouter,
  subscriptionRouter,
  tenantMembershipRouter,
  tenantRoute,
};
