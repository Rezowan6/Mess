import { formatDate } from "@/shared/utils/date.utils";
import { formatDateTime } from "@/shared/utils/time";

interface DateCellProps {
  date: string | null | Date;
}

// Date only: 10 Nov 2026
export const DateCell = ({ date }: DateCellProps) => (
  <span className="text-theme-text-muted">{formatDate(date)}</span>
);

// Date + Time: Tue, 10 Nov, 12:30 PM
export const DateTimeCell = ({ date }: DateCellProps) => (
  <span className="text-theme-text-muted text-xs">
    {date ? formatDateTime(String(date)) : "N/A"}
  </span>
);
