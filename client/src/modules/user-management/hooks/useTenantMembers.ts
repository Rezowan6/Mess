import { useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";

import { userManagementApi } from "../api/userManagement.api";

import type { ITenantMember } from "../types/userManagement.types";
import type { ApiResponse } from "@/shared/types/api.types";

const normalize = (value: string) => value.trim().toLowerCase();

const mergeMembers = (
  existing: ITenantMember[],
  incoming: ITenantMember[],
): ITenantMember[] => {
  const memberMap = new Map<number, ITenantMember>();

  existing.forEach((member) => {
    memberMap.set(member.id, member);
  });

  incoming.forEach((member) => {
    const previous = memberMap.get(member.id);

    memberMap.set(member.id, {
      ...previous,
      ...member,
      user: {
        ...previous?.user,
        ...member.user,
      },
    });
  });

  return Array.from(memberMap.values());
};

export const useTenantMembers = (search = "") => {
  const tenantId = useCurrentTenantId();
  const queryClient = useQueryClient();

  const normalizedSearch = normalize(search);

  const allMembersKey = queryKeys.tenants.allMembers(tenantId);

  // 1. Complete tenant member dataset
  const membersQuery = useQuery({
    queryKey: allMembersKey,
    queryFn: () => userManagementApi.getAllMembers(),

    enabled: Boolean(tenantId),
    staleTime: 1000 * 60 * 5,
  });

  // 2. Background server search
  const remoteSearchQuery = useQuery({
    queryKey: queryKeys.tenants.memberSearch(tenantId, normalizedSearch),
    queryFn: ({ signal }) =>
      userManagementApi.getAllMembers(normalizedSearch, signal),

    enabled: Boolean(tenantId) && normalizedSearch.length >= 2,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
    retry: false,
  });

  const cachedMembers = membersQuery.data?.data ?? [];

  const remoteMembers = remoteSearchQuery.data?.data ?? [];

  // 3. Merge remote results into local cache
  useEffect(() => {
    if (!tenantId || remoteMembers.length === 0) {
      return;
    }

    queryClient.setQueryData<ApiResponse<ITenantMember[]>>(
      allMembersKey,
      (current) => {
        if (!current) return current;

        return {
          ...current,
          data: mergeMembers(current.data ?? [], remoteMembers),
        };
      },
    );
  }, [tenantId, remoteMembers, queryClient, allMembersKey]);

  // 4. Immediate local filtering
  const members = useMemo(() => {
    const merged = mergeMembers(cachedMembers, remoteMembers);

    if (!normalizedSearch) {
      return merged;
    }

    return merged.filter((member) => {
      const name = normalize(member.user.name);
      const email = normalize(member.user.email);
      const role = normalize(member.role);

      return (
        name.includes(normalizedSearch) ||
        email.includes(normalizedSearch) ||
        role.includes(normalizedSearch)
      );
    });
  }, [cachedMembers, remoteMembers, normalizedSearch]);

  return {
    members,

    // Initial background data state only.
    // Do not use this to block the search UI.
    isInitialLoading: membersQuery.isPending,

    isFetchingInBackground: remoteSearchQuery.isFetching,
  };
};
