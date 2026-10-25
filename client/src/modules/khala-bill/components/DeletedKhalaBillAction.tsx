import { RotateCcw } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { TOOLTIP_TEXT } from "@/shared/constants/tooltip.config";
import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { formatMonthName, isRecordLocked } from "@/shared/utils/date.utils";
import { formatTaka } from "@/shared/utils/format.utils";
import { KHALA_BILL_MESSAGES } from "../configs/khalaBill.messages";
import { useRestoreKhalaBill } from "../hooks/useRestoreKhalaBill";
import type { IKhalaBill } from "../types/khalaBill.types";

export const DeletedKhalaBillAction = ({ khalaBill }: { khalaBill: IKhalaBill }) => {
  const mutation = useRestoreKhalaBill();
  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setLoading = useConfirmStore((state) => state.setLoading);
  const locked = isRecordLocked(khalaBill.createdAt);
  const restore = KHALA_BILL_MESSAGES.deleted.restore;

  const handleRestore = () => openConfirm({
    title: restore.title,
    confirmText: restore.confirmText,
    message: (
      <RecordDeleteMessage
        description={restore.description}
        details={[
          { label: "Member", value: khalaBill.member?.name ?? `Member #${khalaBill.userId}`, highlight: true },
          { label: "Amount", value: formatTaka(Number(khalaBill.amount)) },
          { label: "Month", value: `${formatMonthName(khalaBill.month)}/${khalaBill.year}` },
        ]}
      />
    ),
    onConfirm: async () => {
      try {
        setLoading(true);
        await mutation.mutateAsync(khalaBill.id);
      } finally {
        setLoading(false);
      }
    },
  });

  return (
    <Button
      unstyled
      aria-label="Restore Khala bill"
      disabled={locked || mutation.isPending}
      tooltip={locked ? TOOLTIP_TEXT.LOCKED_AFTER_24H : undefined}
      leftIcon={<RotateCcw />}
      className="text-theme-success"
      onClick={handleRestore}
    />
  );
};
