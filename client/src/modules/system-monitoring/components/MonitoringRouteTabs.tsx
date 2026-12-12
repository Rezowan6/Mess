import { RouteTabs } from "@/shared/components/ui/RouteTabs";

import { monitoringRouteTabs } from "../configs/monitoring.tabs.config";

export const MonitoringRouteTabs = () => {
  return <RouteTabs tabs={monitoringRouteTabs} />;
};
