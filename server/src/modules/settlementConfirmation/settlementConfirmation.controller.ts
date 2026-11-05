import { getTenantContext } from "@/helpers/getTenantContext.helper.js";
import asyncHandler from "@/middlewares/asyncHandler.js";
import { getClientIp } from "@/utils/getClient.ip.js";
import { sendResponse } from "@/utils/sendResponse.utils.js";
import type { Request, Response } from "express";
import { settlementConfirmationService } from "./settlementConfirmation.service.js";
import {
  confirmSettlementReceivedSchema,
  confirmationIdParamSchema,
  disputeSettlementSchema,
  markSettlementPaidSchema,
  rejectSettlementConfirmationSchema,
  settlementConfirmationListQuerySchema,
  settlementIdParamSchema,
} from "./settlementConfirmation.validation.js";
import type { ISettlementConfirmationContext } from "./settlementConfirmation.interface.js";

class SettlementConfirmationController {
  private getContext(req: Request): ISettlementConfirmationContext {
    const { tenantId, mealSessionId, userId, role } = getTenantContext(req);
    const requestId = req.get("x-request-id");
    const userAgent = req.get("user-agent");
    const clientIp = getClientIp(req);

    return {
      tenantId,
      mealSessionId,
      userId,
      role,
      requestId: requestId ? requestId.slice(0, 100) : null,
      ipAddress:
        typeof clientIp === "string" && clientIp.length <= 45 ? clientIp : null,
      userAgent: userAgent ? userAgent.slice(0, 65_535) : null,
    };
  }

  markSettlementAsPaid = asyncHandler(async (req: Request, res: Response) => {
    const { settlementId } = settlementIdParamSchema.parse(req.params);
    const parsedInput = markSettlementPaidSchema.parse(req.body);
    const input = {
      ...(parsedInput.transactionReference !== undefined && {
        transactionReference: parsedInput.transactionReference,
      }),
      ...(parsedInput.note !== undefined && { note: parsedInput.note }),
    };
    const confirmation =
      await settlementConfirmationService.markSettlementAsPaid(
        settlementId,
        this.getContext(req),
        input,
      );

    return sendResponse(res, {
      statusCode: 201,
      message: "Settlement marked as paid.",
      data: confirmation,
    });
  });

  confirmSettlementReceived = asyncHandler(
    async (req: Request, res: Response) => {
      const { settlementId } = settlementIdParamSchema.parse(req.params);
      const parsedInput = confirmSettlementReceivedSchema.parse(req.body);
      const input = {
        ...(parsedInput.note !== undefined && { note: parsedInput.note }),
      };
      const confirmation =
        await settlementConfirmationService.confirmSettlementReceived(
          settlementId,
          this.getContext(req),
          input,
        );

      return sendResponse(res, {
        statusCode: 201,
        message: "Settlement receipt confirmed.",
        data: confirmation,
      });
    },
  );

  approveManagerPayment = asyncHandler(async (req: Request, res: Response) => {
    const { settlementId } = settlementIdParamSchema.parse(req.params);
    const parsedInput = confirmSettlementReceivedSchema.parse(req.body);
    const input = {
      ...(parsedInput.note !== undefined && { note: parsedInput.note }),
    };
    const confirmation =
      await settlementConfirmationService.approveManagerPayment(
        settlementId,
        this.getContext(req),
        input,
      );

    return sendResponse(res, {
      statusCode: 201,
      message: "Manager payment approved successfully.",
      data: confirmation,
    });
  });

  rejectSettlementConfirmation = asyncHandler(
    async (req: Request, res: Response) => {
      const { settlementId } = settlementIdParamSchema.parse(req.params);
      const input = rejectSettlementConfirmationSchema.parse(req.body);
      const confirmation =
        await settlementConfirmationService.rejectSettlementConfirmation(
          settlementId,
          this.getContext(req),
          input,
        );

      return sendResponse(res, {
        statusCode: 201,
        message: "Settlement confirmation rejected and disputed.",
        data: confirmation,
      });
    },
  );

  disputeSettlement = asyncHandler(async (req: Request, res: Response) => {
    const { settlementId } = settlementIdParamSchema.parse(req.params);
    const input = disputeSettlementSchema.parse(req.body);
    const confirmation = await settlementConfirmationService.disputeSettlement(
      settlementId,
      this.getContext(req),
      input,
    );

    return sendResponse(res, {
      statusCode: 201,
      message: "Settlement disputed.",
      data: confirmation,
    });
  });

  getSettlementConfirmations = asyncHandler(
    async (req: Request, res: Response) => {
      const { settlementId } = settlementIdParamSchema.parse(req.params);
      const pagination = settlementConfirmationListQuerySchema.parse(req.query);
      const result =
        await settlementConfirmationService.getSettlementConfirmations(
          settlementId,
          this.getContext(req),
          pagination,
        );

      return sendResponse(res, {
        statusCode: 200,
        message: "Settlement confirmations fetched successfully.",
        data: result.data,
        meta: result.meta,
      });
    },
  );

  getMySettlementConfirmations = asyncHandler(
    async (req: Request, res: Response) => {
      const pagination = settlementConfirmationListQuerySchema.parse(req.query);
      const result =
        await settlementConfirmationService.getMySettlementConfirmations(
          this.getContext(req),
          pagination,
        );

      return sendResponse(res, {
        statusCode: 200,
        message: "Your settlement confirmations fetched successfully.",
        data: result.data,
        meta: result.meta,
      });
    },
  );

  getSettlementConfirmationById = asyncHandler(
    async (req: Request, res: Response) => {
      const { id } = confirmationIdParamSchema.parse(req.params);
      const confirmation =
        await settlementConfirmationService.getSettlementConfirmationById(
          id,
          this.getContext(req),
        );

      return sendResponse(res, {
        statusCode: 200,
        message: "Settlement confirmation fetched successfully.",
        data: confirmation,
      });
    },
  );
}

export const settlementConfirmationController =
  new SettlementConfirmationController();
