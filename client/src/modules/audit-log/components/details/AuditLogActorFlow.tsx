import { ArrowDown, ArrowRight, Bot, Hash, Layers } from "lucide-react";

import { Avatar } from "@/shared/components/ui/Avatar";
import { CopyBadge } from "@/shared/components/ui/CopyBadge";
import { getAvatarInitial } from "@/shared/utils/getAvatarInitial";
import { formatStatusLabel } from "@/shared/utils/status.utils";

import type { IAuditLogRecord } from "../../types/auditLog.types";

const CARD =
  "flex min-w-0 items-center gap-3 rounded-theme-lg border border-theme-border bg-theme-surface p-3.5";

const ICON_CIRCLE =
  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-theme-brand-soft text-theme-brand";

interface Props {
  record: IAuditLogRecord;
}

const ActorCard = ({ record }: Props) => {
  // No actor means the system did it (for example a job that runs on its own)
  if (record.actorId === null) {
    return (
      <div className={CARD}>
        <span aria-hidden="true" className={ICON_CIRCLE}>
          <Bot size={20} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-xs text-theme-text-muted">Performed by</p>
          <p className="truncate text-sm font-semibold text-theme-text">
            System
          </p>
          <p className="truncate text-xs text-theme-text-muted">
            Automated action
          </p>
        </div>
      </div>
    );
  }

  const name = record.actor?.name ?? `User #${record.actorId}`;

  return (
    <div className={CARD}>
      <Avatar
        src={record.actor?.avatar}
        alt={name}
        size="md"
        fallback={getAvatarInitial(name)}
      />

      <div className="min-w-0 flex-1">
        <p className="text-xs text-theme-text-muted">Performed by</p>
        <p className="truncate text-sm font-semibold text-theme-text">{name}</p>
        <p className="truncate text-xs text-theme-text-muted">
          {record.actor?.email ?? "Email unavailable"}
        </p>
      </div>

      <CopyBadge
        value={record.actorId}
        label={`Copy ${name}'s ID`}
        leftIcon={<Hash />}
      >
        {record.actorId}
      </CopyBadge>
    </div>
  );
};

const EntityCard = ({ record }: Props) => (
  <div className={CARD}>
    <span aria-hidden="true" className={ICON_CIRCLE}>
      <Layers size={20} />
    </span>

    <div className="min-w-0 flex-1">
      <p className="text-xs text-theme-text-muted">Affected record</p>
      <p className="truncate text-sm font-semibold text-theme-text">
        {formatStatusLabel(record.entityType)}
      </p>
      <p className="text-xs tabular-nums text-theme-text-muted">
        #{record.entityId}
      </p>
    </div>
  </div>
);

export const AuditLogActorFlow = ({ record }: Props) => (
  <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr] sm:gap-3">
    <ActorCard record={record} />

    <span
      aria-hidden="true"
      className="flex justify-center text-theme-text-muted"
    >
      <ArrowDown size={18} className="sm:hidden" />
      <ArrowRight size={18} className="hidden sm:block" />
    </span>

    <EntityCard record={record} />
  </div>
);
