import type { ISettlementConfirmationRecord } from "../../types/settlementConfirmation.types";
import { ConfirmationTimelineItem } from "./ConfirmationTimelineItem";

interface Props {
  /** From the first step to the latest one */
  records: ISettlementConfirmationRecord[];
}

export const ConfirmationTimeline = ({ records }: Props) => (
  <ol className="ml-1.5 space-y-4 border-l border-theme-border">
    {records.map((record, index) => (
      <ConfirmationTimelineItem
        key={record.id}
        record={record}
        isLatest={index === records.length - 1}
      />
    ))}
  </ol>
);
