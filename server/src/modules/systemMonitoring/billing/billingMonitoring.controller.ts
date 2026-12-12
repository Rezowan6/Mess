import { Request, Response } from "express";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import { z } from "zod";
import { billingMonitoringService } from "./billingMonitoring.service.js";
import {
  reconcilePaymentSchema,
  retryActivationSchema,
  recheckModuleAccessSchema,
  jobIdParamSchema,
  paymentIdParamSchema,
  subscriptionIdParamSchema,
  billingListQuerySchema,
} from "./billingMonitoring.validation.js";

export class BillingMonitoringController {
  getOverview = asyncHandler(async (_req: Request, res: Response) => {
    const result = await billingMonitoringService.overview();
    return sendResponse(res, {
      statusCode: 200,
      message: "Billing overview fetched.",
      data: result,
    });
  });

  listPayments = asyncHandler(async (req: Request, res: Response) => {
    const query = billingListQuerySchema.parse(req.query);
    const result = await billingMonitoringService.listPayments(query);
    return sendResponse(res, {
      statusCode: 200,
      message: "Billing payments fetched.",
      data: result.data,
      meta: result.meta,
    });
  });

  listSubscriptions = asyncHandler(async (req: Request, res: Response) => {
    const query = billingListQuerySchema.parse(req.query);
    const result = await billingMonitoringService.listSubscriptions(query);
    return sendResponse(res, {
      statusCode: 200,
      message: "Billing subscriptions fetched.",
      data: result.data,
      meta: result.meta,
    });
  });

  listReconciliationJobs = asyncHandler(async (req: Request, res: Response) => {
    const query = billingListQuerySchema.parse(req.query);
    const result = await billingMonitoringService.listReconciliationJobs(query);
    return sendResponse(res, {
      statusCode: 200,
      message: "Billing reconciliation jobs fetched.",
      data: result.data,
      meta: result.meta,
    });
  });

  reconcilePayment = asyncHandler(async (req: Request, res: Response) => {
    const { paymentId } = paymentIdParamSchema.parse(req.params);
    const { reason, idempotencyKey } = reconcilePaymentSchema.parse(req.body);
    const actor = (req.user as any)?.id
      ? `USER_${(req.user as any).id}`
      : "SYSTEM_OWNER";

    const job = await billingMonitoringService.reconcilePayment(
      paymentId,
      reason,
      actor,
      idempotencyKey,
    );
    sendResponse(res, {
      statusCode: 202,
      message: "Reconciliation job queued.",
      data: job,
    });
  });

  retryActivation = asyncHandler(async (req: Request, res: Response) => {
    const { subscriptionId } = subscriptionIdParamSchema.parse(req.params);
    const { reason, idempotencyKey } = retryActivationSchema.parse(req.body);
    const actor = (req.user as any)?.id
      ? `USER_${(req.user as any).id}`
      : "SYSTEM_OWNER";

    const job = await billingMonitoringService.retrySubscriptionActivation(
      subscriptionId,
      reason,
      actor,
      idempotencyKey,
    );
    sendResponse(res, {
      statusCode: 202,
      message: "Activation retry queued.",
      data: job,
    });
  });

  diagnoseModuleAccess = asyncHandler(async (req: Request, res: Response) => {
    const { tenantId } = recheckModuleAccessSchema.parse(req.body);
    const result =
      await billingMonitoringService.diagnoseModuleAccess(tenantId);
    sendResponse(res, {
      statusCode: 200,
      message: "Module access diagnosed.",
      data: result,
    });
  });

  getJobDetails = asyncHandler(async (req: Request, res: Response) => {
    const { jobId } = jobIdParamSchema.parse(req.params);
    const job =
      await billingMonitoringService.getReconciliationJobDetails(jobId);
    sendResponse(res, {
      statusCode: 200,
      message: "Job details retrieved.",
      data: job,
    });
  });

  retryJob = asyncHandler(async (req: Request, res: Response) => {
    const { jobId } = jobIdParamSchema.parse(req.params);
    const { reason } = z.object({ reason: z.string().min(10) }).parse(req.body);
    const actor = (req.user as any)?.id
      ? `USER_${(req.user as any).id}`
      : "SYSTEM_OWNER";

    const job = await billingMonitoringService.retryFailedJob(
      jobId,
      reason,
      actor,
    );
    sendResponse(res, {
      statusCode: 202,
      message: "Job queued for retry.",
      data: job,
    });
  });
}
