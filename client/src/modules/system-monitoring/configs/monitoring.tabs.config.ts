import { ROUTES } from "@/shared/constants/routes";

export const monitoringRouteTabs = [
  {
    key: "overview",
    label: "Overview",
    path: ROUTES.SYSTEM_MONITORING,
  },
  {
    key: "workers",
    label: "Workers",
    path: ROUTES.SYSTEM_MONITORING_WORKERS,
  },
  {
    key: "jobs",
    label: "Jobs",
    path: ROUTES.SYSTEM_MONITORING_JOBS,
  },
  {
    key: "alerts",
    label: "Alerts",
    path: ROUTES.SYSTEM_MONITORING_ALERTS,
  },
  {
    key: "billing",
    label: "Billing",
    path: ROUTES.SYSTEM_MONITORING_BILLING,
  },
  {
    key: "billing-payments",
    label: "Payments",
    path: ROUTES.SYSTEM_MONITORING_BILLING_PAYMENTS,
  },
  {
    key: "billing-subscriptions",
    label: "Subscriptions",
    path: ROUTES.SYSTEM_MONITORING_BILLING_SUBSCRIPTIONS,
  },
  {
    key: "billing-module-access",
    label: "Module access",
    path: ROUTES.SYSTEM_MONITORING_BILLING_MODULE_ACCESS,
  },
  {
    key: "billing-jobs",
    label: "Recon jobs",
    path: ROUTES.SYSTEM_MONITORING_BILLING_JOBS,
  },
] as const;
