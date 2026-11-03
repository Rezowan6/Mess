import { Hash } from "lucide-react";

import { CopyBadge } from "@/shared/components/ui/CopyBadge";
import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";

import type { IAuditLogRecord } from "../../types/auditLog.types";

interface Props {
  record: IAuditLogRecord;
}

export const AuditLogActorCard = ({ record }: Props) => {
  // No actor means the system did it (for example a job that runs on its own)
  const isSystem = record.actorId === null;

  const name = isSystem
    ? "System"
    : (record.actor?.name ?? `User #${record.actorId}`);

  const email = isSystem
    ? "Automated action"
    : (record.actor?.email ?? "Email unavailable");

  return (
    <div className="flex items-center gap-3 rounded-theme-lg border border-theme-border bg-theme-surface p-4">
      <MemberAvatar name={name} avatar={record.actor?.avatar} />

      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-theme-text">{name}</p>
        <p className="truncate text-xs text-theme-text-muted">{email}</p>
      </div>

      {!isSystem && (
        <CopyBadge
          value={record.actorId}
          label={`Copy ${name}'s ID`}
          leftIcon={<Hash />}
        >
          {record.actorId}
        </CopyBadge>
      )}
    </div>
  );
};
