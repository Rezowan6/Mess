import { ManagementPage } from "@/shared/components/layout/pages/ManagementPage";
import { TableLoadingState } from "@/shared/components/feedback/TableLoadingState";
import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { useNotificationMonitoringOverview } from "../hooks/useNotificationMonitoringOverview";

export const NotificationMonitoringPage = () => {
  const { data, isLoading, isError, refetch } =
    useNotificationMonitoringOverview();

  if (isLoading) {
    return (
      <ManagementPage
        title="Notification Monitoring"
        description="Monitor general and meal notification pipelines health and delivery stages."
      >
        <TableLoadingState />
      </ManagementPage>
    );
  }

  if (isError) {
    return (
      <ManagementPage
        title="Notification Monitoring"
        description="Monitor general and meal notification pipelines health and delivery stages."
      >
        <ErrorState
          onRetry={refetch}
          description="Failed to load notification overview."
        />
      </ManagementPage>
    );
  }

  return (
    <ManagementPage
      title="Notification Monitoring"
      description="Monitor general and meal notification pipelines health and delivery stages."
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="card bg-base-200 p-4">
          <h3 className="text-sm font-semibold text-base-content/70">
            Total Source Events
          </h3>
          <p className="text-2xl font-bold">{data?.totals.sourceEvents ?? 0}</p>
        </div>
        <div className="card bg-base-200 p-4">
          <h3 className="text-sm font-semibold text-base-content/70">
            Persisted Notifications
          </h3>
          <p className="text-2xl font-bold">
            {data?.totals.persistedNotifications ?? 0}
          </p>
        </div>
        <div className="card bg-base-200 p-4">
          <h3 className="text-sm font-semibold text-base-content/70">
            Stuck Events
          </h3>
          <p className="text-2xl font-bold text-error">
            {data?.totals.stuck ?? 0}
          </p>
        </div>
        <div className="card bg-base-200 p-4">
          <h3 className="text-sm font-semibold text-base-content/70">
            General Fanout Pending
          </h3>
          <p className="text-2xl font-bold text-warning">
            {data?.bySource.general.fanout.pending ?? 0}
          </p>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        <h3 className="text-lg font-semibold">Source Breakdown</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="card bg-base-100 border p-4">
            <h4 className="font-bold mb-3 text-primary">
              General Notifications
            </h4>
            <div className="space-y-1 text-sm">
              <p>
                Source Events:{" "}
                <span className="font-semibold">
                  {data?.bySource.general.sourceEvents ?? 0}
                </span>
              </p>
              <p>
                Persisted:{" "}
                <span className="font-semibold">
                  {data?.bySource.general.persistedNotifications ?? 0}
                </span>
              </p>
              <p>
                Realtime Completed:{" "}
                <span className="font-semibold">
                  {data?.bySource.general.realtime.completed ?? 0}
                </span>
              </p>
              <p>
                Push Completed:{" "}
                <span className="font-semibold">
                  {data?.bySource.general.push.completed ?? 0}
                </span>
              </p>
            </div>
          </div>
          <div className="card bg-base-100 border p-4">
            <h4 className="font-bold mb-3 text-secondary">
              Meal Notifications
            </h4>
            <div className="space-y-1 text-sm">
              <p>
                Source Events:{" "}
                <span className="font-semibold">
                  {data?.bySource.meal.sourceEvents ?? 0}
                </span>
              </p>
              <p>
                Persisted:{" "}
                <span className="font-semibold">
                  {data?.bySource.meal.persistedNotifications ?? 0}
                </span>
              </p>
              <p>
                Realtime Completed:{" "}
                <span className="font-semibold">
                  {data?.bySource.meal.realtime.completed ?? 0}
                </span>
              </p>
              <p>
                Push Completed:{" "}
                <span className="font-semibold">
                  {data?.bySource.meal.push.completed ?? 0}
                </span>
              </p>
            </div>
          </div>
        </div>
      </div>
    </ManagementPage>
  );
};
