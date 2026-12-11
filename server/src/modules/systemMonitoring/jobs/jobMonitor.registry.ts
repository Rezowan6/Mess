import type { JobSource } from "../systemMonitoring.interface.js";
import { currentBillBulkAdapter } from "./adapters/currentBillBulk.adapter.js";
import { currentBillBulkOutboxAdapter } from "../adapters/currentBillBulkOutbox.adapter.js";
import { mealNotificationOutboxAdapter } from "./adapters/mealNotificationOutbox.adapter.js";
import { mealRequestApprovalAdapter } from "./adapters/mealRequestApproval.adapter.js";
import { mealRequestGenerationAdapter } from "./adapters/mealRequestGeneration.adapter.js";
import { notificationOutboxAdapter } from "./adapters/notificationOutbox.adapter.js";
import type { JobMonitorAdapter } from "./jobMonitor.interface.js";

export const jobMonitorAdapters: JobMonitorAdapter[] = [
  mealRequestGenerationAdapter,
  mealRequestApprovalAdapter,
  currentBillBulkAdapter,
  mealNotificationOutboxAdapter,
  notificationOutboxAdapter,
  currentBillBulkOutboxAdapter,
];

export const adapterBySource = (source: JobSource) =>
  jobMonitorAdapters.find((adapter) => adapter.source === source) ?? null;
