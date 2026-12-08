import { useCallback, useEffect, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { queryKeys } from "@/shared/constants/queryKeys";
import { useCurrentTenantId } from "@/shared/hooks/useCurrentTenantId";
import { useDebouncedSearch } from "@/shared/hooks/useDebouncedSearch";

import { userManagementApi } from "../api/userManagement.api";

import type { ITenantMember } from "../types/userManagement.types";
import type { ApiResponse } from "@/shared/types/api.types";

const MIN_REMOTE_SEARCH_LENGTH = 2;
const EMPTY_MEMBERS: ITenantMember[] = [];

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
  const {
    search: remoteSearch,
    normalizedSearch: currentSearch,
    isDebouncing,
  } =
    useDebouncedSearch(normalizedSearch);

  const allMembersKey = useMemo(
    () => queryKeys.tenants.allMembers(tenantId),
    [tenantId],
  );
  const memberSearchKey = useMemo(
    () => queryKeys.tenants.memberSearch(tenantId, currentSearch),
    [tenantId, currentSearch],
  );

  // 1. Complete tenant member dataset
  const membersQuery = useQuery({
    queryKey: allMembersKey,
    queryFn: ({ signal }) => userManagementApi.getAllMembers(undefined, signal),

    enabled: Boolean(tenantId),
    staleTime: 1000 * 60 * 5,
  });

  // 2. Background server search
  const remoteSearchQuery = useQuery({
    queryKey: memberSearchKey,
    queryFn: ({ signal }) =>
      userManagementApi.getAllMembers(remoteSearch, signal),

    enabled:
      Boolean(tenantId) &&
      !isDebouncing &&
      remoteSearch.length >= MIN_REMOTE_SEARCH_LENGTH,
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
    retry: false,
  });

  const cachedMembers = membersQuery.data?.data ?? EMPTY_MEMBERS;

  const remoteResponse = remoteSearchQuery.data;
  const remoteMembers = useMemo(
    () =>
      remoteSearchQuery.isError ? [] : (remoteResponse?.data ?? []),
    [remoteResponse, remoteSearchQuery.isError],
  );

  // 3. Enrich or seed the shared cache with successful search results.
  useEffect(() => {
    if (
      !tenantId ||
      !remoteResponse ||
      remoteSearchQuery.isFetching ||
      remoteSearchQuery.isError ||
      remoteMembers.length === 0
    ) {
      return;
    }

    let seededCache = false;

    queryClient.setQueryData<ApiResponse<ITenantMember[]>>(
      allMembersKey,
      (current) => {
        if (!current) {
          seededCache = true;
          return remoteResponse;
        }

        return {
          ...current,
          data: mergeMembers(current.data ?? [], remoteMembers),
        };
      },
    );

    if (
      seededCache &&
      queryClient.getQueryState(allMembersKey)?.fetchStatus !== "fetching"
    ) {
      void queryClient.invalidateQueries({
        queryKey: allMembersKey,
        exact: true,
      });
    }
  }, [
    tenantId,
    remoteResponse,
    remoteSearchQuery.isFetching,
    remoteSearchQuery.isError,
    remoteMembers,
    queryClient,
    allMembersKey,
  ]);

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

  const membersIsError = membersQuery.isError;
  const refetchMembers = membersQuery.refetch;
  const remoteSearchIsError = remoteSearchQuery.isError;
  const refetchRemoteSearch = remoteSearchQuery.refetch;
  const refetch = useCallback(() => {
    if (membersIsError) {
      void refetchMembers();
    }

    if (remoteSearchIsError) {
      void refetchRemoteSearch();
    }
  }, [membersIsError, refetchMembers, remoteSearchIsError, refetchRemoteSearch]);

  return {
    members,

    isInitialLoading:
      membersQuery.isPending && cachedMembers.length === 0 && members.length === 0,

    isError: membersQuery.isError || remoteSearchQuery.isError,
    refetch,
    isFetching: membersQuery.isFetching || remoteSearchQuery.isFetching,
    isFetchingInBackground:
      isDebouncing ||
      remoteSearchQuery.isFetching ||
      (membersQuery.isFetching && !membersQuery.isPending),
    hasCachedData: cachedMembers.length > 0 || remoteMembers.length > 0,
  };
};
