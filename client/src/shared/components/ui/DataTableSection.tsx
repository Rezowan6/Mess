import type { ReactNode } from "react";

import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table, type TableColumn } from "@/shared/components/ui/Table";
import { SummaryStat } from "./SummaryStat";

interface DataTableSummary {
  label: string;
  amount: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  duration?: number;
  className?: string;
}

interface DataTableMeta {
  page: number;
  totalPages: number;
}

interface DataTableSectionProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  meta?: DataTableMeta | undefined;

  isPending: boolean;
  isFetching?: boolean;
  isError: boolean;
  refetch: () => void;

  /** Shown while the first load is running */
  skeleton: ReactNode;
  /** Passed to Table (empty / error texts) */
  message: Parameters<typeof Table>[0]["message"];

  search: string;
  onSearch: (value: string) => void;
  searchDebounce?: boolean;
  searchPlaceholder?: string | undefined;
  placeholderTexts?: string[] | undefined;
  onPageChange?: ((page: number) => void) | undefined;

  /** Optional total box next to the search input */
  summary?: DataTableSummary | undefined;

  /** Modals or anything else that should render after the table */
  children?: ReactNode;
}

export const DataTableSection = <T,>({
  columns,
  data,
  meta,
  isPending,
  isFetching = false,
  isError,
  refetch,
  skeleton,
  message,
  search,
  searchPlaceholder,
  searchDebounce = true,
  placeholderTexts,
  onSearch,
  onPageChange,
  summary,
  children,
}: DataTableSectionProps<T>) => {
  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {/* Always rendered, so typing never loses focus */}
        <div className="flex-1">
          <SearchInput
            value={search}
            onChange={onSearch}
            debounce={searchDebounce}
            placeholder={searchPlaceholder}
            placeholderTexts={placeholderTexts}
          />
        </div>

        {summary && (
          <SummaryStat
            label={summary.label}
            amount={summary.amount}
            prefix={summary.prefix}
            tone="success"
            decimals={summary.decimals}
            duration={summary.duration}
            layout="inline"
            className={summary.className}
          />
        )}
      </div>

      <div className="min-h-80" aria-busy={isFetching && !isPending}>
        {isPending && data.length === 0 ? (
          skeleton
        ) : (
          <Table
            columns={columns}
            data={data}
            error={isError}
            updating={isFetching && !isPending}
            message={message}
            refetch={refetch}
            stickyHeader
          />
        )}
      </div>

      <div className="flex min-h-12 items-center justify-center">
        {meta && onPageChange && meta.totalPages > 1 && (
          <Pagination
            page={meta.page}
            totalPages={meta.totalPages}
            onChange={onPageChange}
          />
        )}
      </div>

      {children}
    </div>
  );
};
