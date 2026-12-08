import { useDebounce } from "./useDebounce";

export const SEARCH_DEBOUNCE_MS = 350;

export const useDebouncedSearch = (
  value: string,
  delay = SEARCH_DEBOUNCE_MS,
) => {
  const debouncedValue = useDebounce(value, delay).trim();
  const normalizedValue = value.trim();

  return {
    search: debouncedValue,
    normalizedSearch: normalizedValue,
    isDebouncing: normalizedValue !== debouncedValue,
  };
};
