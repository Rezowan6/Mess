/**
 * Database concurrency helpers for settlement transactions. Pure functions:
 * no database and no HTTP, so they are easy to test.
 */

export type ConcurrencyErrorKind =
  | "DEADLOCK"
  | "LOCK_TIMEOUT"
  | "DUPLICATE"
  | null;

interface IErrorShape {
  name?: string;
  code?: string;
  errno?: number;
  parent?: { code?: string; errno?: number };
  original?: { code?: string; errno?: number };
}

const matches = (error: IErrorShape, code: string, errno: number): boolean =>
  [error, error.parent, error.original].some(
    (source) => source?.code === code || source?.errno === errno,
  );

export const classifyConcurrencyError = (
  error: unknown,
): ConcurrencyErrorKind => {
  if (typeof error !== "object" || error === null) return null;
  const shape = error as IErrorShape;

  if (matches(shape, "ER_LOCK_DEADLOCK", 1213)) return "DEADLOCK";
  if (matches(shape, "ER_LOCK_WAIT_TIMEOUT", 1205)) return "LOCK_TIMEOUT";
  if (
    shape.name === "SequelizeUniqueConstraintError" ||
    matches(shape, "ER_DUP_ENTRY", 1062)
  ) {
    return "DUPLICATE";
  }
  return null;
};

export interface IConcurrencyResponse {
  status: 409 | 503;
  message: string;
}

export const describeConcurrencyError = (
  error: unknown,
): IConcurrencyResponse | null => {
  switch (classifyConcurrencyError(error)) {
    case "DEADLOCK":
    case "LOCK_TIMEOUT":
      return {
        status: 503,
        message:
          "The system is busy with another update. Please try again in a moment.",
      };
    case "DUPLICATE":
      return {
        status: 409,
        message:
          "This request conflicts with another one that was just processed.",
      };
    default:
      return null;
  }
};

export interface IRetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
  sleep?: (milliseconds: number) => Promise<void>;
  random?: () => number;
}

const defaultSleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

/**
 * Retries only after a deadlock: MySQL has already rolled the whole
 * transaction back, so running it again is safe as long as the operation
 * keeps its side effects (notifications, sockets) until after the commit.
 * A lock wait timeout is not retried, because it means the system is
 * already busy. The number of attempts is bounded.
 */
export const withConcurrencyRetry = async <T>(
  operation: () => Promise<T>,
  options: IRetryOptions = {},
): Promise<T> => {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 25;
  const sleep = options.sleep ?? defaultSleep;
  const random = options.random ?? Math.random;

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      if (
        classifyConcurrencyError(error) !== "DEADLOCK" ||
        attempt >= maxAttempts
      ) {
        throw error;
      }

      await sleep(
        baseDelayMs * 2 ** (attempt - 1) + Math.floor(random() * baseDelayMs),
      );
    }
  }
};
