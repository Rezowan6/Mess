import { ApiError } from "@/utils/ApiError.js";
import { LAST_ERROR_MAX_LENGTH } from "../systemMonitoring.interface.js";
import type { JobSource } from "../systemMonitoring.interface.js";
import { adapterBySource, jobMonitorAdapters } from "./jobMonitor.registry.js";
import type { JobListQuery } from "./jobMonitor.interface.js";
import { isLeaseStuck, toPaginationMeta } from "../systemMonitoring.rules.js";

const clean = (value: string | null) =>
  value ? value.replace(/\s+/g, " ").slice(0, LAST_ERROR_MAX_LENGTH) : null;

const present = <
  T extends {
    lastError: string | null;
    leaseExpiresAt: Date | null;
    status: string;
  },
>(
  row: T,
) => ({
  ...row,
  lastError: clean(row.lastError),
  isStuck: isLeaseStuck(row.status, row.leaseExpiresAt),
});

export const jobMonitorService = {
  async overview() {
    const sources = await Promise.all(
      jobMonitorAdapters.map(async (adapter) => ({
        source: adapter.source,
        ...(await adapter.summary()),
      })),
    );
    return { sources };
  },

  async list(query: JobListQuery) {
    const adapters = query.source
      ? [adapterBySource(query.source)].filter((adapter) => adapter !== null)
      : jobMonitorAdapters;
    const pages = await Promise.all(
      adapters.map((adapter) => adapter.list(query)),
    );
    const rows = pages
      .flatMap((page) => page.rows)
      .map(present)
      .filter((row) =>
        query.status
          ? row.status === query.status ||
            (query.status === "stuck" && row.isStuck)
          : true,
      );
    const total = rows.length;
    const start = (query.page - 1) * query.limit;
    return {
      data: rows.slice(start, start + query.limit),
      meta: toPaginationMeta(query.page, query.limit, total),
    };
  },

  async detail(source: JobSource, jobId: string) {
    const adapter = adapterBySource(source);
    if (!adapter) throw new ApiError(400, "Unsupported job source.");
    const row = await adapter.detail(jobId);
    if (!row) throw new ApiError(404, "Job not found.");
    return present(row);
  },
};
