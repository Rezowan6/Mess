import type { UseQueryResult } from "@tanstack/react-query";

export const withSearchQueryState = <TData, TError>(
  query: UseQueryResult<TData, TError>,
  isDebouncing: boolean,
) => {
  const hasCachedData = query.data !== undefined;

  return {
    ...query,
    isDebouncing,
    isInitialLoading: query.isPending && !hasCachedData,
    isFetchingInBackground: isDebouncing || (query.isFetching && hasCachedData),
    hasCachedData,
  };
};
