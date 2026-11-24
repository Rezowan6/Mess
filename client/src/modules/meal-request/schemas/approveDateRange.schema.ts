import { z } from "zod";

import { isValidDateString } from "@/shared/utils/date.utils";

const dateField = z
  .string()
  .min(1, "Date is required")
  .refine(isValidDateString, "Enter a valid date");

export const approveDateRangeSchema = z
  .object({
    fromDate: dateField,
    toDate: dateField,
  })
  // YYYY-MM-DD strings compare correctly as text
  .refine((values) => values.fromDate <= values.toDate, {
    path: ["toDate"],
    message: "To date must be on or after the from date",
  });

export type ApproveDateRangeValues = z.infer<typeof approveDateRangeSchema>;
