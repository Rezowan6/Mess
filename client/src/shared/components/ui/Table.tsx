import clsx from "clsx";
import { Loader2 } from "lucide-react";
import type { ReactNode } from "react";

import { EmptyState } from "../feedback/EmptyState";
import { ErrorState } from "../feedback/ErrorState";
import { TableLoadingState } from "../feedback/TableLoadingState";
import { Button } from "./Button";

const ALIGN_CLASS = {
  left: "text-left",
  center: "text-center",
  right: "text-right tabular-nums",
} as const;

export interface TableColumn<T> {
  key: keyof T | string;
  title: ReactNode;
  className?: string;
  hideOnMobile?: boolean;
  /** Alignment of the header and the cells (default: left). Use "right" for money. */
  align?: "left" | "center" | "right";
  /** Keeps the column visible while the table scrolls sideways. Use it for the first column. */
  sticky?: boolean;
  /** Long text (notes, descriptions) may wrap onto several lines */
  wrap?: boolean;
  render?: (row: T, index: number, actions?: TableActions<T>) => ReactNode;
}

interface TableActions<T> {
  onAddDeposit?: (deposit: T, amount: number) => void;
}

interface TableProps<T> {
  columns: TableColumn<T>[];
  data: T[];
  actions?: TableActions<T>;
  loading?: boolean;
  updating?: boolean;
  error?: boolean;
  /** Keeps the header visible while the rows scroll (the table gets a maximum height) */
  stickyHeader?: boolean;
  /** Slightly different colour on every second row (default: true) */
  striped?: boolean;
  message?: {
    empty: {
      title: string;
      description: string;
    };
    error: {
      title: string;
      description: string;
    };
  };
  refetch?: () => void;
  action?: ReactNode;
  rowKey?: keyof T | ((row: T) => React.Key);
  className?: string;
}

export function Table<T>({
  columns,
  data,
  actions,
  loading = false,
  updating = false,
  error = false,
  stickyHeader = false,
  striped = true,
  message,
  refetch,
  action,
  rowKey = "id" as keyof T,
  className,
}: TableProps<T>) {
  const getColumnClass = (column: TableColumn<T>) =>
    clsx(
      ALIGN_CLASS[column.align ?? "left"],
      column.hideOnMobile && "hidden md:table-cell",
      column.className,
    );

  if (loading && data.length === 0) {
    return <TableLoadingState rows={6} columns={columns.length} />;
  }

  if (error && data.length === 0) {
    return (
      <ErrorState
        title={message?.error.title}
        description={message?.error.description}
        onRetry={refetch}
      />
    );
  }

  if (!data.length) {
    return (
      <EmptyState
        title={message?.empty.title}
        description={message?.empty.description}
        action={action}
      />
    );
  }

  const isUpdating = updating || loading;

  return (
    <div
      // Focusable, so keyboard users can scroll the table sideways
      tabIndex={0}
      className={clsx(
        "relative overflow-x-auto rounded-theme-lg border border-theme-table-border bg-theme-card shadow-theme-sm",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-theme-info/40",
        stickyHeader && "max-h-[70vh] overflow-y-auto",
        className,
      )}
      aria-busy={isUpdating}
    >
      {error && (
        <div
          className="flex items-center justify-between gap-3 rounded-theme-lg border border-theme-danger/20 bg-theme-danger-soft p-3"
          role="alert"
        >
          <div className="min-w-0">
            <p className="text-sm font-semibold text-theme-danger">
              {message?.error.title ?? "Something went wrong"}
            </p>
            <p className="mt-0.5 text-sm text-theme-text-muted">
              {message?.error.description ??
                "We couldn't refresh the data. Existing rows are still shown."}
            </p>
          </div>
          {refetch && (
            <Button
              variant="error"
              onClick={refetch}
              loading={isUpdating}
              loadingText="Retrying..."
              className="shrink-0"
            >
              Try Again
            </Button>
          )}
        </div>
      )}

      {isUpdating && !error && (
        <div
          className="absolute right-3 top-2 z-20 inline-flex items-center gap-2 rounded-full bg-theme-card/95 px-2.5 py-1 text-xs text-theme-text-muted shadow-theme-sm"
          role="status"
          aria-live="polite"
        >
          <Loader2 size={14} className="animate-spin" />
          Updating
        </div>
      )}
      {/* The text size grows with the screen: 14px, 16px on large and 18px on very large screens */}
      <table className="w-full min-w-max border-separate border-spacing-0 text-left text-sm lg:text-base 2xl:text-lg">
        <thead>
          <tr>
            {columns.map((column) => (
              <th
                key={String(column.key)}
                scope="col"
                className={clsx(
                  "whitespace-nowrap border-b border-theme-table-border bg-theme-table-header px-3 py-3 text-xs font-semibold tracking-wide text-theme-table-header-text",
                  "sm:px-4 lg:px-5 lg:py-3.5 lg:text-[0.8125rem] xl:text-[0.9rem] 2xl:px-6 2xl:text-2xl",
                  stickyHeader && "sticky top-0 z-10",
                  column.sticky && "md:sticky md:left-0 md:z-20",
                  getColumnClass(column),
                )}
              >
                {column.title}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {data.map((row, index) => {
            const key =
              typeof rowKey === "function"
                ? rowKey(row)
                : (row[rowKey] as React.Key);

            return (
              <tr
                key={key}
                className={clsx(
                  "bg-theme-table-row transition-colors hover:bg-theme-table-row-hover",
                  "[&:last-child>td]:border-b-0",
                  striped && "even:bg-theme-table-row-alt",
                )}
              >
                {columns.map((column) => (
                  <td
                    key={String(column.key)}
                    className={clsx(
                      "border-b border-theme-table-border px-3 py-2.5 text-theme-text",
                      "sm:px-4 sm:py-3 lg:px-5 lg:py-3.5 2xl:px-6 2xl:py-4",
                      column.wrap
                        ? "whitespace-normal wrap-break-word"
                        : "whitespace-nowrap",
                      // bg-inherit: the sticky cell takes the colour of its row (striped or hovered)
                      column.sticky && "md:sticky md:left-0 md:z-10 bg-inherit",
                      getColumnClass(column),
                    )}
                  >
                    {column.render
                      ? column.render(row, index, actions)
                      : String(row[column.key as keyof T] ?? "—")}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
