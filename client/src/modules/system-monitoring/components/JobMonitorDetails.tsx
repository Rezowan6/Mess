import type { ReactNode } from "react";

import { ErrorState } from "@/shared/components/feedback/ErrorState";
import { Skeleton } from "@/shared/components/feedback/Skeleton";
import { Badge } from "@/shared/components/ui/Badge";
import { Button } from "@/shared/components/ui/Button";
import { DateTimeCell } from "@/shared/components/ui/DateCell";
import { Modal } from "@/shared/components/ui/Modal";
import { Timeline, TimelineItem } from "@/shared/components/ui/Timeline";

import {
  JOB_SOURCE_LABEL,
  JOB_STATUS_BADGE,
} from "../configs/monitoringStatus.config";
import { useMonitoringJobDetails } from "../hooks/useMonitoringJobDetails";
import type {
  IMonitoringJob,
  IMonitoringJobDetail,
  MonitoringJobSource,
} from "../types/systemMonitoring.types";

interface Props {
  job: IMonitoringJob | null;
  isOpen: boolean;
  onClose: () => void;
}
const hasItemFailedCount = (
  detail: IMonitoringJob | IMonitoringJobDetail,
): detail is IMonitoringJobDetail => {
  return "itemFailedCount" in detail;
};

const DetailRow = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <div className="grid grid-cols-[7.5rem_1fr] gap-2 text-sm">
    <span className="text-theme-text-muted">{label}</span>
    <div className="min-w-0 wrap-break-word text-theme-text">{children}</div>
  </div>
);

export const JobMonitorDetails = ({ job, isOpen, onClose }: Props) => {
  const source = job?.source as MonitoringJobSource | undefined;
  const jobId = job?.jobId;
  const { data, isPending, isError, refetch } = useMonitoringJobDetails(
    source,
    jobId,
  );

  const detail = data?.data ?? job;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Job details"
      size="lg"
      footer={
        <Button type="button" variant="ghost" onClick={onClose}>
          Close
        </Button>
      }
    >
      {!job ? null : isPending && !detail ? (
        <div className="space-y-2">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : isError && !detail ? (
        <ErrorState
          title="Failed to load job details"
          description="Could not load the selected job."
          onRetry={() => void refetch()}
        />
      ) : detail ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant={JOB_STATUS_BADGE[detail.status]?.variant ?? "neutral"}
              size="sm"
            >
              {JOB_STATUS_BADGE[detail.status]?.label ?? detail.status}
            </Badge>
            {detail.isStuck ? (
              <Badge variant="error" size="sm">
                Stuck
              </Badge>
            ) : null}
          </div>

          <div className="space-y-2">
            <DetailRow label="Job ID">
              <span className="font-mono text-xs">{detail.jobId}</span>
            </DetailRow>
            <DetailRow label="Source">
              {JOB_SOURCE_LABEL[detail.source] ?? detail.source}
            </DetailRow>
            <DetailRow label="Tenant">
              <span className="font-mono text-xs">
                {detail.tenantId ?? "—"}
              </span>
            </DetailRow>
            <DetailRow label="Attempts">{detail.attempts}</DetailRow>
            <DetailRow label="Started">
              <DateTimeCell date={detail.startedAt} />
            </DetailRow>
            <DetailRow label="Completed">
              <DateTimeCell date={detail.completedAt} />
            </DetailRow>
            <DetailRow label="Heartbeat">
              <DateTimeCell date={detail.lastHeartbeatAt} />
            </DetailRow>
            <DetailRow label="Lease expires">
              <DateTimeCell date={detail.leaseExpiresAt} />
            </DetailRow>
            {hasItemFailedCount(detail) && detail.itemFailedCount !== null ? (
              <DetailRow label="Item failures">
                {detail.itemFailedCount}
              </DetailRow>
            ) : null}
          </div>

          <Timeline>
            <TimelineItem tone={detail.isStuck ? "danger" : "info"}>
              <p className="text-sm font-medium text-theme-text">Status</p>
              <p className="text-xs text-theme-text-muted">
                {detail.status}
                {detail.isStuck ? " · marked stuck by server" : ""}
              </p>
            </TimelineItem>
            {detail.lastError ? (
              <TimelineItem tone="danger">
                <p className="text-sm font-medium text-theme-text">
                  Last error
                </p>
                <p className="mt-1 whitespace-pre-wrap text-xs text-theme-text-muted">
                  {detail.lastError}
                </p>
              </TimelineItem>
            ) : (
              <TimelineItem tone="success">
                <p className="text-sm font-medium text-theme-text">
                  No error recorded
                </p>
              </TimelineItem>
            )}
          </Timeline>
        </div>
      ) : null}
    </Modal>
  );
};
