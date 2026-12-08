import { getNotificationUrl } from "./notificationUrl.logic.js";

export { getNotificationUrl };

export const getNotificationSourceEventKey = (outboxId: number): string =>
  `notification-outbox:${outboxId}`;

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
