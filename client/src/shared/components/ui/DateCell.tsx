import { formatDate } from "@/shared/utils/date.utils";

interface DateCellProps {
  date: string | null | Date;
}

export const DateCell = ({ date }: DateCellProps) => (
  <span className="text-theme-text-muted">{formatDate(date)}</span>
);
