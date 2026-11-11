const BLOCK = "animate-pulse rounded-theme-lg bg-theme-surface-hover";

export const ConfirmationHistorySkeleton = () => (
  <div
    role="status"
    aria-busy="true"
    aria-label="Loading confirmation history"
    className="space-y-6"
  >
    <div className={`h-24 ${BLOCK}`} />
    <div className={`h-16 ${BLOCK}`} />

    <div className="space-y-4">
      <div className={`h-28 ${BLOCK}`} />
      <div className={`h-28 ${BLOCK}`} />
    </div>
  </div>
);
