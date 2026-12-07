import { useSearchParams } from "react-router-dom";

interface UseSearchParamsOnlyOptions {
  key?: string;
}

export const useSearchParamsOnly = ({
  key = "search",
}: UseSearchParamsOnlyOptions = {}) => {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get(key) || "";

  const handleSearch = (value: string) => {
    const normalized = value.trim();

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        const current = (next.get(key) || "").trim();

        if (current === normalized) {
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
  };

  return {
    search,
    handleSearch,
  };
};
