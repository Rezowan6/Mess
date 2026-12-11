import { getNotificationUrl } from "./notificationUrl.logic.js";

export { getNotificationUrl };

export const getNotificationSourceEventKey = (outboxId: number): string =>
  `notification-outbox:${outboxId}`;

export const getNotificationErrorMessage = (error: unknown): string => {
  const message =
    error instanceof Error
      ? error.message.trim()
      : typeof error === "string"
        ? error.trim()
        : "";

  if (message) return message.slice(0, 4_000);
  if (error instanceof Error) {
    return `${error.name || "Error"} with an empty message`;
  }
  return "Unknown notification worker error";
};

export const getNotificationRetryDelayMs = (
  attempt: number,
  random: () => number = Math.random,
): number => {
  const maximumDelayMs = 15 * 60 * 1_000;
  const exponent = Math.max(0, attempt - 1);
  const delay = Math.min(1_000 * 2 ** exponent, maximumDelayMs);
  return Math.floor(delay * (0.5 + random()));
};

export const shouldRetryNotificationPush = (result: {
  failed: number;
}): boolean => result.failed > 0;

export const runWithConcurrency = async <T>(
  items: readonly T[],
  concurrency: number,
  task: (item: T) => Promise<void>,
): Promise<void> => {
  for (let offset = 0; offset < items.length; offset += concurrency) {
    const results = await Promise.allSettled(
      items.slice(offset, offset + concurrency).map(task),
    );
    const errors = results.flatMap((result) =>
      result.status === "rejected" ? [result.reason] : [],
    );

    if (errors.length > 0) {
      throw new AggregateError(
        errors,
        `${errors.length} notification tasks failed.`,
      );
    }
  }
};

export const supportsNotificationOutboxDatabase = (
  version: string,
): boolean => {
  const isMariaDb = version.toLowerCase().includes("mariadb");
  const parsed = isMariaDb
    ? (version.match(/(\d+)\.(\d+)\.(\d+)-MariaDB/i) ??
      version.match(/(\d+)\.(\d+)\.(\d+)/))
    : version.match(/(\d+)\.(\d+)\.(\d+)/);
  if (!parsed) return false;

  const major = Number(parsed[1]);
  const minor = Number(parsed[2]);
  return isMariaDb ? major > 10 || (major === 10 && minor >= 6) : major >= 8;
};
