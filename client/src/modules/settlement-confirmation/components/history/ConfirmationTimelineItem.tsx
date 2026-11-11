import { Badge } from "@/shared/components/ui/Badge";
import { TONE_STYLES } from "@/shared/constants/tone.constants";
import { cn } from "@/shared/utils/cn";
import { getAvatarInitial } from "@/shared/utils/getAvatarInitial";
import { formatStatusLabel } from "@/shared/utils/status.utils";
import { formatDateTime } from "@/shared/utils/time";

import type { ISettlementConfirmationRecord } from "../../types/settlementConfirmation.types";
import {
  formatSettlementConfirmationAction,
  formatSettlementConfirmationStatus,
  getSettlementConfirmationActionVariant,
  getSettlementConfirmationStatusVariant,
  getSettlementConfirmationTone,
} from "../../utils/settlementConfirmation.utils";

interface Props {
  record: ISettlementConfirmationRecord;
  isLatest: boolean;
}

export const ConfirmationTimelineItem = ({ record, isLatest }: Props) => {
  const name = record.user?.name ?? "Unknown member";
  const tone = getSettlementConfirmationTone(record.action);

  return (
    <li className="relative pl-6">
      <span
        aria-hidden="true"
        className={cn(
          "absolute -left-1.75 top-4 h-3.5 w-3.5 rounded-full border-2 border-theme-card",
          TONE_STYLES[tone].dot,
        )}
      />

      <article className="space-y-3 rounded-theme-lg border border-theme-border bg-theme-surface p-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-theme-brand-soft text-sm font-bold text-theme-brand"
            >
              {getAvatarInitial(name)}
            </span>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-theme-text">
                {name}
              </p>

              {record.user?.email && (
                <p className="truncate text-xs text-theme-text-muted">
                  {record.user.email}
                </p>
              )}
            </div>
          </div>

          <time
            dateTime={record.createdAt}
            className="text-xs text-theme-text-muted"
          >
            {formatDateTime(record.createdAt)}
          </time>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <Badge size="sm" variant="neutral">
            {formatStatusLabel(record.partyRole)}
          </Badge>

          <Badge
            size="sm"
            variant={getSettlementConfirmationActionVariant(record.action)}
          >
            {formatSettlementConfirmationAction(record.action)}
          </Badge>

          <Badge
            size="sm"
            variant={getSettlementConfirmationStatusVariant(record.status)}
          >
            {formatSettlementConfirmationStatus(record.status)}
          </Badge>

          {isLatest && (
            <Badge size="sm" variant="soft-info">
              Latest
            </Badge>
          )}
        </div>

        {record.note && (
          <p className="wrap-break-word rounded-theme-md bg-theme-surface-hover p-3 text-sm text-theme-text">
            {record.note}
          </p>
        )}
      </article>
    </li>
  );
};
