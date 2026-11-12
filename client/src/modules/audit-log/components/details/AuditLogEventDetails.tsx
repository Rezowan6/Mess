import { Building2, Fingerprint, Globe, Hash } from "lucide-react";
import type { ReactNode } from "react";

import { CopyBadge } from "@/shared/components/ui/CopyBadge";
import { DetailRow } from "@/shared/data-display/DetailRow";

import { formatIpAddress } from "../../configs/auditLog.display";
import type { IAuditLogRecord } from "../../types/auditLog.types";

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
