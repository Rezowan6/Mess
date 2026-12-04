import { useMemo } from "react";

import { cn } from "@/shared/utils/cn";
import { formatDateTime } from "@/shared/utils/time";

import { TONE_STYLES } from "@/shared/constants/tone.constants";
import type { ISettlement } from "../../types/settlement.types";
import { buildSettlementEvents } from "../../utils/settlement.details";
import { Button } from "@/shared/components/ui/Button";

interface Props {
  settlement: ISettlement;
  onNavigateAttempt?: (settlementId: string) => void;
}

export const SettlementTimeline = ({
  settlement,
  onNavigateAttempt,
}: Props) => {
  const events = useMemo(() => buildSettlementEvents(settlement), [settlement]);

  return (
    <ol className="ml-1.5 space-y-4 border-l border-theme-border">
      {settlement.attemptNumber > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-xs text-theme-text-muted">
            Attempt {settlement.attemptNumber}
          </p>
          {settlement.previousAttemptId && (
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                onNavigateAttempt?.(settlement.previousAttemptId as string)
              }
            >
              Previous #{settlement.previousAttemptId}
            </Button>
          )}
          {settlement.rootSettlementId && (
            <Button
              type="button"
              variant="ghost"
              onClick={() =>
                onNavigateAttempt?.(settlement.rootSettlementId as string)
              }
            >
              Root #{settlement.rootSettlementId}
            </Button>
          )}
        </div>
      )}
      {events.map((event) => (
        <li key={event.key} className="relative pl-6">
          <span
            aria-hidden="true"
            className={cn(
              "absolute -left-1.75 top-1.5 h-3.5 w-3.5 rounded-full border-2 border-theme-card",
              TONE_STYLES[event.tone].dot,
            )}
          />

          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
            <p className="text-sm font-semibold text-theme-text">
              {event.title}
            </p>

            <time dateTime={event.at} className="text-xs text-theme-text-muted">
              {formatDateTime(event.at)}
            </time>
          </div>

          {event.by && (
            <p className="text-xs text-theme-text-muted">by {event.by}</p>
          )}

          {event.note && (
            <p className="mt-1.5 wrap-break-word rounded-theme-md bg-theme-surface-hover p-2.5 text-sm text-theme-text">
              {event.note}
            </p>
          )}
        </li>
      ))}
    </ol>
  );
};
