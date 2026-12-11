import { MemberAvatar } from "@/shared/components/ui/MemberAvatar";
import { formatTaka } from "@/shared/utils/format.utils";
import type { IPartyExpenseMember } from "../types/partyExpense.types";

export const partyExpenseHistoryColumns = () => {
  const columns = [
    {
      key: "member",
      title: "Member",
      render: (item: IPartyExpenseMember) => (
        <MemberAvatar avatar={item.member.avatar} name={item.member.name} />
      ),
    },
    {
      key: "amount",
      title: "Share Amount",
      render: (item: IPartyExpenseMember) => formatTaka(item.amount),
    },
  ];

  return columns;
};
