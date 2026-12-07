import { useCallback } from "react";
import { useSearchParams } from "react-router-dom";

interface UseSearchParamsOnlyOptions {
  key?: string;
}

export const useSearchParamsOnly = ({
  key = "search",
}: UseSearchParamsOnlyOptions = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get(key) || "";

  const handleSearch = useCallback(
    (value: string) => {
      const normalized = value.trim();
      const currentValue = searchParams.get(key);

      if (
        (currentValue || "").trim() === normalized &&
        (normalized !== "" || currentValue === null)
      ) {
        return;
      }

      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          const previousValue = next.get(key);
          const current = (previousValue || "").trim();

          if (
            current === normalized &&
            (normalized !== "" || previousValue === null)
          ) {
            return prev;
          }

          if (normalized) {
            next.set(key, normalized);
          } else {
            next.delete(key);
          }

          return next;
        },
        { replace: true },
      );
    },
    [key, searchParams, setSearchParams],
  );

  return {
    search,
    handleSearch,
  };
};
