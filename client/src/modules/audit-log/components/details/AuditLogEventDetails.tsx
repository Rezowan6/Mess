import { Building2, Fingerprint, Globe, Hash } from "lucide-react";
import type { ReactNode } from "react";

import { Badge } from "@/shared/components/ui/Badge";
import { CopyBadge } from "@/shared/components/ui/CopyBadge";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import { formatIpAddress } from "../../configs/auditLog.display";
import type { IAuditLogRecord } from "../../types/auditLog.types";

interface DetailRowProps {
  label: string;
  children: ReactNode;
}

const DetailRow = ({ label, children }: DetailRowProps) => (
  <div className="min-w-0 space-y-1.5 rounded-theme-md border border-theme-border bg-theme-surface p-3.5">
    <dt className="text-xs font-medium text-theme-text-muted">{label}</dt>
    <dd className="min-w-0 text-sm font-medium text-theme-text">{children}</dd>
  </div>
);

interface CopyValueProps {
  label: string;
  value: string | number | null | undefined;
  icon: ReactNode;
  /** What is shown. The copied text is always `value`. */
  display?: ReactNode;
}

const CopyValue = ({ label, value, icon, display }: CopyValueProps) => {
  if (value === null || value === undefined || value === "") {
    return <span className="text-theme-text-muted">—</span>;
  }

  return (
    <CopyBadge value={value} label={`Copy ${label}`} leftIcon={icon}>
      {display ?? value}
    </CopyBadge>
  );
};

interface Props {
  record: IAuditLogRecord;
}

export const AuditLogEventDetails = ({ record }: Props) => (
  <dl className="grid gap-3 sm:grid-cols-2">
    <DetailRow label="Entity Type">
      <Badge variant="soft-warning" size="sm">
        {formatStatusLabel(record.entityType)}
      </Badge>
    </DetailRow>

    <DetailRow label="Entity ID">
      <CopyValue label="Entity ID" value={record.entityId} icon={<Hash />} />
    </DetailRow>

    <DetailRow label="Tenant ID">
      <CopyValue
        label="Tenant ID"
        value={record.tenantId}
        icon={<Building2 />}
      />
    </DetailRow>

    <DetailRow label="Request ID">
      <CopyValue
        label="Request ID"
        value={record.requestId}
        icon={<Fingerprint />}
      />
    </DetailRow>

    <DetailRow label="IP Address">
      <CopyValue
        label="IP Address"
        value={record.ipAddress}
        icon={<Globe />}
        display={record.ipAddress ? formatIpAddress(record.ipAddress) : null}
      />
    </DetailRow>
  </dl>
);
