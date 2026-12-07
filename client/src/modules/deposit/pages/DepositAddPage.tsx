import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table } from "@/shared/components/ui/Table";

import { DepositTableSkeleton } from "../components/DepositTableSkeleton";
import { useDepositAddColumns } from "../configs/deposit.add.columns";

import { useMembers } from "@/modules/user-management/hooks/useMembers";
import type { ITenantMember } from "@/modules/user-management/types/userManagement.types";

import { RecordDeleteMessage } from "@/shared/data-display/RecordDeleteMessage";
import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";
import { useConfirmStore } from "@/shared/store/confirm.store";
import { DEPOSIT_ADD_MESSAGES } from "../configs/depositAdd.messages";
import { useCreateDeposit } from "../hooks/useCreateDeposit";

export const DepositAddPage = () => {
  const { page, search, handleSearch, handlePage } = useTableSearchParams();

  const openConfirm = useConfirmStore((state) => state.openConfirm);
  const setLoading = useConfirmStore((state) => state.setLoading);

  const quickDepositMutation = useCreateDeposit();

  const { data, isPending, isFetching, isError, refetch } = useMembers({
    page,
    limit: 10,
    search,
  });

  const members = data?.data ?? [];

  const meta = data?.meta;
  const messages = {
    empty: search
      ? DEPOSIT_ADD_MESSAGES.emptySearch
      : DEPOSIT_ADD_MESSAGES.empty,
    error: DEPOSIT_ADD_MESSAGES.error,
  };

  const handleQuickDeposit = async (member: ITenantMember, amount: number) => {
    const quickDepositMsg = (
      <RecordDeleteMessage
        description="Are you sure you want to add this deposit?"
        details={[
          {
            label: "Member",
            value: member.user.name,
            highlight: true,
          },
          {
            label: "Amount",
            value: amount,
            highlight: true,
          },
          {
            label: "Payment Method",
            value: "Cash",
          },
        ]}
      />
    );
    openConfirm({
      title: "Add Deposit",
      message: quickDepositMsg,

      onConfirm: async () => {
        try {
          setLoading(true);

          await quickDepositMutation.mutateAsync({
            memberId: member.user.id,
            amount,
            paymentMethod: "Cash",
            note: "",
          });
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const columns = useDepositAddColumns();

  return (
    <div className="space-y-4">
      <SearchInput value={search} onChange={handleSearch} />

      <div
        className="min-h-[30em]"
        aria-busy={isFetching && !isPending}
      >
        {isPending && !data ? (
          <DepositTableSkeleton />
        ) : (
          <Table
            columns={columns}
            data={members}
            actions={{
              onAddDeposit: handleQuickDeposit,
            }}
            error={isError}
            updating={isFetching && !isPending}
            message={messages}
            refetch={refetch}
          />
        )}
      </div>

      <div className="flex min-h-12 items-center justify-center">
        {meta && (
          <Pagination
            page={page}
            totalPages={meta.totalPages}
            onChange={handlePage}
          />
        )}
      </div>
    </div>
  );
};
