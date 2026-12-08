import { Badge } from "@/shared/components/ui/Badge";
import { DateCell } from "@/shared/components/ui/DateCell";
import type { TableColumn } from "@/shared/components/ui/Table";
import { formatTaka } from "@/shared/utils/format.utils";

interface IDepositHistory {
  id: number;
  amount: number;
  paymentMethod: string;
  depositDate?: string;
  trxId?: string | null;
  createdAt: string;
}

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Cash",
  bkash: "bKash",
  nagad: "Nagad",
  rocket: "Rocket",
};

const getPaymentMethodLabel = (method?: string | null): string => {
  if (!method) return "-";
  return PAYMENT_METHOD_LABELS[method.toLowerCase()] ?? method;
};

export const useDepositHistoryColumns = (): TableColumn<IDepositHistory>[] => {
  return [
    {
      key: "createdAt",
      title: "Date",
      render: (deposit) => (
        <DateCell date={deposit.depositDate ?? deposit.createdAt} />
      ),
    },
    {
      key: "amount",
      title: "Amount",
      render: (deposit) => formatTaka(deposit.amount),
    },
    {
      key: "paymentMethod",
      title: "Payment Method",
      render: (deposit) => (
        <>
          <Badge size="sm" variant="soft-secondary">
            {getPaymentMethodLabel(deposit.paymentMethod)}
          </Badge>
        </>
      ),
    },
    {
      key: "trxId",
      title: "Trx ID",
      render: (deposit) => deposit.trxId || "-",
    },
  ];
};
