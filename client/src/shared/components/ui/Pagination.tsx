interface Props {
  page?: number;
  totalPages?: number;
  onChange?: (page: number) => void;

  hasPrevious?: boolean;
  hasNext?: boolean;
  onPrevious?: () => void;
  onNext?: () => void;

  loading?: boolean;
}

export const Pagination = ({
  page,
  totalPages,
  onChange,

  hasPrevious,
  hasNext,
  onPrevious,
  onNext,

  loading = false,
}: Props) => {
  const isCursorMode = onPrevious !== undefined && onNext !== undefined;

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        disabled={loading || (isCursorMode ? !hasPrevious : page === 1)}
        onClick={() => (isCursorMode ? onPrevious?.() : onChange?.(page! - 1))}
        className="inline-flex h-9 items-center justify-center rounded-theme-md border border-theme-border bg-theme-info-soft px-4 text-sm font-medium text-theme-text shadow-theme-sm transition-colors duration-200 hover:bg-theme-brand-subtle hover:text-theme-accent disabled:pointer-events-none disabled:opacity-40"
      >
        Prev
      </button>

      {!isCursorMode && (
        <span className="text-sm text-theme-text-secondary">
          {page}/{totalPages}
        </span>
      )}

      <button
        type="button"
        disabled={loading || (isCursorMode ? !hasNext : page === totalPages)}
        onClick={() => (isCursorMode ? onNext?.() : onChange?.(page! + 1))}
        className="inline-flex h-9 items-center justify-center rounded-theme-md border border-theme-border bg-theme-info-soft px-4 text-sm font-medium text-theme-text shadow-theme-sm transition-colors duration-200 hover:bg-theme-brand-subtle hover:text-theme-accent disabled:pointer-events-none disabled:opacity-40"
      >
        Next
      </button>
    </div>
  );
};
