import { z } from "zod";
import {
  JOB_SOURCES,
  NORMALIZED_JOB_STATUSES,
} from "./systemMonitoring.interface.js";

export const monitoringListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  source: z.enum(JOB_SOURCES).optional(),
  status: z.enum(NORMALIZED_JOB_STATUSES).optional(),
  tenantId: z.string().regex(/^\d+$/).optional(),
});

export const monitoringJobParamSchema = z.object({
  source: z.enum(JOB_SOURCES),
  jobId: z.string().regex(/^\d+$/),
});

export const alertListQuerySchema = z.object({
  state: z.enum(["open", "acknowledged", "resolved"]).optional(),
  category: z.enum(["billing"]).optional(),
});

export const alertIdParamSchema = z.object({
  id: z.string().uuid(),
});
