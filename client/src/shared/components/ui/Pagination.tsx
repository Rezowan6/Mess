import { Button } from "./Button";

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
      <Button
        variant="accent"
        disabled={loading || (isCursorMode ? !hasPrevious : page === 1)}
        onClick={() => (isCursorMode ? onPrevious?.() : onChange?.(page! - 1))}
      >
        Prev
      </Button>

      {!isCursorMode && (
        <span className="text-sm text-theme-text-secondary">
          {page}/{totalPages}
        </span>
      )}

      <Button
        variant="accent"
        disabled={loading || (isCursorMode ? !hasNext : page === totalPages)}
        onClick={() => (isCursorMode ? onNext?.() : onChange?.(page! + 1))}
      >
        Next
      </Button>
    </div>
  );
};
