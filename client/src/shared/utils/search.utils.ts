export const filterBySearch = <TItem>(
  items: TItem[],
  search: string,
  getSearchableValues: (item: TItem) => unknown[],
) => {
  const normalizedSearch = search.trim().toLowerCase();

  if (!normalizedSearch) {
    return items;
  }

  return items.filter((item) =>
    getSearchableValues(item).some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(normalizedSearch),
    ),
  );
};
