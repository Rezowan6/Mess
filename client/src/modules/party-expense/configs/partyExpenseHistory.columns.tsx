import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import { formatTaka } from "@/shared/utils/format.utils";
import type { IPartyExpense } from "../types/partyExpense.types";

export const partyExpenseHistoryColumns = () => {
  const columns = [
    {
      key: "member",
      title: "Member",
      render: (item: IPartyExpense["members"][number]) => (
        <MemberAvatar avatar={item.member.avatar} name={item.member.name} />
      ),
    },
    {
      key: "amount",
      title: "Share Amount",
      render: (item: IPartyExpense["members"][number]) =>
        formatTaka(item.amount),
    },
  ];

  return columns;
};
