const restorers: Array<() => void> = [];

// Replaces a method on a real object and remembers how to put it back
export const patch = (
  target: object,
  key: string,
  implementation: (...args: never[]) => unknown,
) => {
  const record = target as Record<string, unknown>;
  const original = record[key];
  record[key] = implementation;
  restorers.push(() => {
    record[key] = original;
  });
};

export const restoreAll = () => {
  while (restorers.length > 0) restorers.pop()?.();
};

export const statusOf = (error: unknown): number | undefined => {
  const value = error as { statusCode?: number; status?: number };
  return value.statusCode ?? value.status;
};
