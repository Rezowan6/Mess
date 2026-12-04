import { getTenantContext } from "@/helpers/getTenantContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { getClientIp } from "@/utils/getClient.ip.js";
import { ApiError } from "@/utils/ApiError.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import type { Request, Response } from "express";
import type {
  IMySettlementListQuery,
  ISettlementContext,
  ISettlementListQuery,
  ISettlementSummaryQuery,
} from "./settlement.interface.js";
import { settlementService } from "./settlement.service.js";
import {
  cancelSettlementSchema,
  createSettlementFromCalculationSchema,
  createSettlementSchema,
  resolveSettlementDisputeSchema,
  settlementIdParamSchema,
  settlementListQuerySchema,
  settlementSummaryQuerySchema,
  updateSettlementSchema,
  escalateSettlementDisputeSchema,
  newSettlementAttemptSchema,
  mySettlementListQuerySchema,
} from "./settlement.validation.js";

class SettlementController {
  private getContext(req: Request): ISettlementContext {
    const context = getTenantContext(req);
    if (!context.session) {
      throw new ApiError(400, "Meal session context not found.");
    }

    const requestId = req.get("x-request-id");
    const userAgent = req.get("user-agent");
    const clientIp = getClientIp(req);

    return {
      tenantId: context.tenantId,
      mealSessionId: context.mealSessionId,
      session: context.session,
      userId: context.userId,
      role: context.role,
      requestId: requestId ? requestId.slice(0, 100) : null,
      ipAddress:
        typeof clientIp === "string" && clientIp.length <= 45 ? clientIp : null,
      userAgent: userAgent ? userAgent.slice(0, 65_535) : null,
    };
  }

  private getScope(req: Request) {
    const { tenantId, mealSessionId } = getTenantContext(req);
    return { tenantId, mealSessionId };
  }
  private getViewer(req: Request) {
    const { userId, role } = getTenantContext(req);
    return { userId, role };
  }

  create = asyncHandler(async (req: Request, res: Response) => {
    const body = createSettlementSchema.parse(req.body);
    const input = {
      memberId: body.memberId,
      payerId: body.payerId,
      payeeId: body.payeeId,
      paymentMethod: body.paymentMethod,
      ...(body.amount !== undefined && { amount: body.amount }),
      ...(body.currency !== undefined && { currency: body.currency }),
      ...(body.paymentMethodId !== undefined && {
        paymentMethodId: body.paymentMethodId,
      }),
      ...(body.transactionReference !== undefined && {
        transactionReference: body.transactionReference,
      }),
      ...(body.note !== undefined && { note: body.note }),
      ...(body.idempotencyKey !== undefined && {
        idempotencyKey: body.idempotencyKey,
      }),
    };
    const result = await settlementService.createSettlement(
      input,
      this.getContext(req),
    );

    return sendResponse(res, {
      statusCode: result.created ? 201 : 200,
      message: result.created
        ? "Settlement created successfully."
        : "Existing settlement returned for this idempotency key.",
      data: result.settlement,
    });
  });
  createSelfService = asyncHandler(async (req: Request, res: Response) => {
    const body = createSettlementFromCalculationSchema.parse(req.body);

    const input = {
      memberId: body.memberId,
      payerId: body.payerId,
      payeeId: body.payeeId,
      paymentMethod: body.paymentMethod,
      ...(body.paymentMethodId !== undefined && {
        paymentMethodId: body.paymentMethodId,
      }),
      ...(body.transactionReference !== undefined && {
        transactionReference: body.transactionReference,
      }),
      ...(body.note !== undefined && {
        note: body.note,
      }),
      ...(body.idempotencyKey !== undefined && {
        idempotencyKey: body.idempotencyKey,
      }),
    };

    const result = await settlementService.createSelfServiceSettlement(
      input,
      this.getContext(req),
    );

    return sendResponse(res, {
      statusCode: result.created ? 201 : 200,
      message: result.created
        ? "Settlement created successfully."
        : "Existing settlement returned for this idempotency key.",
      data: result.settlement,
    });
  });

  createFromCalculation = asyncHandler(async (req: Request, res: Response) => {
    const body = createSettlementFromCalculationSchema.parse(req.body);
    const input = {
      memberId: body.memberId,
      payerId: body.payerId,
      payeeId: body.payeeId,
      paymentMethod: body.paymentMethod,
      ...(body.paymentMethodId !== undefined && {
        paymentMethodId: body.paymentMethodId,
      }),
      ...(body.transactionReference !== undefined && {
        transactionReference: body.transactionReference,
      }),
      ...(body.note !== undefined && { note: body.note }),
      ...(body.idempotencyKey !== undefined && {
        idempotencyKey: body.idempotencyKey,
      }),
    };
    const result = await settlementService.createSettlementFromCalculation(
      input,
      this.getContext(req),
    );

    return sendResponse(res, {
      statusCode: result.created ? 201 : 200,
      message: result.created
        ? "Settlement created from monthly calculation."
        : "Existing settlement returned for this idempotency key.",
      data: result.settlement,
    });
  });

  getMy = asyncHandler(async (req: Request, res: Response) => {
    const query = mySettlementListQuerySchema.parse(req.query);
    const listQuery: IMySettlementListQuery = {
      page: query.page,
      limit: query.limit,
      sortOrder: query.sortOrder,
      ...(query.status && { status: query.status }),
    };
    const result = await settlementService.getMySettlements(
      this.getScope(req),
      this.getViewer(req),
      listQuery,
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Your settlements fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  });

  getAll = asyncHandler(async (req: Request, res: Response) => {
    const query = settlementListQuerySchema.parse(req.query);
    const listQuery: ISettlementListQuery = {
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      ...(query.search && { search: query.search }),
      ...(query.status && { status: query.status }),
      ...(query.memberId !== undefined && { memberId: query.memberId }),
      ...(query.payerId !== undefined && { payerId: query.payerId }),
      ...(query.payeeId !== undefined && { payeeId: query.payeeId }),
      ...(query.paymentMethod && { paymentMethod: query.paymentMethod }),
      ...(query.startDate && { startDate: query.startDate }),
      ...(query.endDate && { endDate: query.endDate }),
    };
    const result = await settlementService.getSettlements(
      this.getScope(req),
      listQuery,
      this.getViewer(req),
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Settlements fetched successfully.",
      data: result.data,
      meta: result.meta,
    });
  });

  getSummary = asyncHandler(async (req: Request, res: Response) => {
    const query = settlementSummaryQuerySchema.parse(req.query);
    const summaryQuery: ISettlementSummaryQuery = {
      ...(query.status && { status: query.status }),
      ...(query.memberId !== undefined && { memberId: query.memberId }),
      ...(query.payerId !== undefined && { payerId: query.payerId }),
      ...(query.payeeId !== undefined && { payeeId: query.payeeId }),
      ...(query.paymentMethod && { paymentMethod: query.paymentMethod }),
      ...(query.startDate && { startDate: query.startDate }),
      ...(query.endDate && { endDate: query.endDate }),
    };
    const summary = await settlementService.getSettlementSummary(
      this.getScope(req),
      summaryQuery,
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Settlement summary fetched successfully.",
      data: summary,
    });
  });

  getById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = settlementIdParamSchema.parse(req.params);
    const settlement = await settlementService.getSettlementById(
      id,
      this.getScope(req),
      this.getViewer(req),
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Settlement fetched successfully.",
      data: settlement,
    });
  });

  update = asyncHandler(async (req: Request, res: Response) => {
    const { id } = settlementIdParamSchema.parse(req.params);
    const body = updateSettlementSchema.parse(req.body);
    const input = {
      ...(body.transactionReference !== undefined && {
        transactionReference: body.transactionReference,
      }),
      ...(body.note !== undefined && { note: body.note }),
    };
    const settlement = await settlementService.updateSettlement(
      id,
      input,
      this.getContext(req),
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Settlement updated successfully.",
      data: settlement,
    });
  });

  cancel = asyncHandler(async (req: Request, res: Response) => {
    const { id } = settlementIdParamSchema.parse(req.params);
    const { reason } = cancelSettlementSchema.parse(req.body);
    const settlement = await settlementService.cancelSettlement(
      id,
      reason,
      this.getContext(req),
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Settlement cancelled successfully.",
      data: settlement,
    });
  });

  resolveDispute = asyncHandler(async (req: Request, res: Response) => {
    const { id } = settlementIdParamSchema.parse(req.params);
    const body = resolveSettlementDisputeSchema.parse(req.body);
    const settlement = await settlementService.resolveSettlementDispute(
      id,
      {
        outcome: body.outcome,
        reason: body.reason,
        ...(body.reference !== undefined && { reference: body.reference }),
      },
      this.getContext(req),
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Settlement dispute resolved successfully.",
      data: settlement,
    });
  });

  escalateDispute = asyncHandler(async (req: Request, res: Response) => {
    const { id } = settlementIdParamSchema.parse(req.params);
    const { reason } = escalateSettlementDisputeSchema.parse(req.body);
    const settlement = await settlementService.escalateSettlementDispute(
      id,
      reason,
      this.getContext(req),
    );

    return sendResponse(res, {
      statusCode: 200,
      message: "Settlement dispute escalated for manual review.",
      data: settlement,
    });
  });

  createNewAttempt = asyncHandler(async (req: Request, res: Response) => {
    const { id } = settlementIdParamSchema.parse(req.params);
    const body = newSettlementAttemptSchema.parse(req.body);
    const input = {
      ...(body.paymentMethod !== undefined && {
        paymentMethod: body.paymentMethod,
      }),
      ...(body.paymentMethodId !== undefined && {
        paymentMethodId: body.paymentMethodId,
      }),
      ...(body.note !== undefined && { note: body.note }),
      ...(body.idempotencyKey !== undefined && {
        idempotencyKey: body.idempotencyKey,
      }),
    };
    const result = await settlementService.createNewAttempt(
      id,
      input,
      this.getContext(req),
    );

    return sendResponse(res, {
      statusCode: result.created ? 201 : 200,
      message: result.created
        ? "New settlement attempt created successfully."
        : "Existing settlement returned for this idempotency key.",
      data: result.settlement,
    });
  });

  delete = asyncHandler(async (req: Request, _res: Response) => {
    const { id } = settlementIdParamSchema.parse(req.params);
    await settlementService.deleteSettlement(id, this.getContext(req));
  });
}

export const settlementController = new SettlementController();
