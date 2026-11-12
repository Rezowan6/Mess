import { z } from "zod";

export const mealRequestApprovalRangeSchema = z.strictObject({
  fromDate: z.coerce.date(),
  toDate: z.coerce.date(),
});

export const mealRequestApprovalJobIdSchema = z.object({
  jobId: z.coerce.number().int().positive(),
});
