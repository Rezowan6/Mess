import { Pagination } from "@/shared/components/ui/Pagination";
import { SearchInput } from "@/shared/components/ui/SearchInput";
import { Table } from "@/shared/components/ui/Table";

import { useMemberColumns } from "../configs/member.columns";
import { MEMBER_MESSAGES } from "../configs/member.messages";

import { useTableSearchParams } from "@/shared/hooks/useTableSearchParams";
import { useMembers } from "../hooks/useMembers";
import { MembersTableSkeleton } from "./MembersTableSkeleton";

const SEARCH_PLACEHOLDERS = ["member name", "role", "email"];

export const MembersTable = () => {
  const { page, search, handleSearch, handlePage } = useTableSearchParams();

  const { data, isPending, isFetching, isError, refetch } = useMembers({
    page,
    limit: 10,
    search,
  });

  const members = data?.data ?? [];

  const meta = data?.meta;

  const columns = useMemberColumns();

  return (
    <div className="space-y-4">
      <SearchInput
        value={search}
        onChange={handleSearch}
        placeholderTexts={SEARCH_PLACEHOLDERS}
      />

      <div
        className="min-h-[30em]"
        aria-busy={isFetching && !isPending}
      >
        {isPending && members.length === 0 ? (
          <MembersTableSkeleton />
        ) : (
          <Table
            columns={columns}
            data={members}
            error={isError}
            updating={isFetching && !isPending}
            message={MEMBER_MESSAGES}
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
