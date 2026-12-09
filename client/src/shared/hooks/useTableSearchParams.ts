import { useCallback, useEffect } from "react";
import { useLocation, useSearchParams } from "react-router-dom";

interface UseTableSearchParamsOptions {
  defaultPage?: number;
  resetPageOnMount?: boolean;
  preserveLocationState?: boolean;
}

export const useTableSearchParams = (
  options: UseTableSearchParamsOptions = {},
) => {
  const {
    defaultPage = 1,
    resetPageOnMount = true,
    preserveLocationState = false,
  } = options;

  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  /**
   * URL Query Params
   */
  const rawPage = Number(searchParams.get("page"));

  // Accept only positive whole numbers
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : defaultPage;

  const search = searchParams.get("search") || "";

  /**
   * Search (keeps other params, goes back to the first page)
   */
  const handleSearch = useCallback(
    (value: string) => {
      const normalized = value.trim();
      const currentSearch = searchParams.get("search");

      if (
        (currentSearch || "").trim() === normalized &&
        (normalized !== "" || currentSearch === null) &&
        searchParams.get("page") === String(defaultPage)
      ) {
        return;
      }

      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const previousSearch = next.get("search");
          const current = (previousSearch || "").trim();

          if (
            current === normalized &&
            (normalized !== "" || previousSearch === null) &&
            next.get("page") === String(defaultPage)
          ) {
            return prev;
          }

          next.set("page", String(defaultPage));

          if (normalized) {
            next.set("search", normalized);
          } else {
            next.delete("search");
          }

          return next;
        },
        {
          replace: true,
          ...(preserveLocationState ? { state: location.state } : {}),
        },
      );
    },
    [
      defaultPage,
      location.state,
      preserveLocationState,
      searchParams,
      setSearchParams,
    ],
  );

  /**
   * Pagination (keeps other params)
   */
  const handlePage = useCallback(
    (nextPage: number) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);

          next.set("page", String(nextPage));

          return next;
        },
        {
          ...(preserveLocationState ? { state: location.state } : {}),
        },
      );
    },
    [location.state, preserveLocationState, setSearchParams],
  );

  /**
   * Reset page on mount
   */
  useEffect(() => {
    if (!resetPageOnMount || page === defaultPage) {
      return;
    }

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);

        next.set("page", String(defaultPage));

        return next;
      },
      {
        replace: true,
        ...(preserveLocationState ? { state: location.state } : {}),
      },
    );
    // Intentionally runs only once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    page,
    search,
    handleSearch,
    handlePage,
  };
};
