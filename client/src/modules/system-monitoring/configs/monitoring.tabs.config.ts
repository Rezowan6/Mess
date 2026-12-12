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
] as const;
