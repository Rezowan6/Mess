import {
  settlementAdminAccess,
  settlementAllAccess,
  settlementManagerAccess,
} from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { settlementConfirmationController } from "./settlementConfirmation.controller.js";
import {
  confirmSettlementReceivedSchema,
  confirmationIdParamSchema,
  disputeSettlementSchema,
  markSettlementPaidSchema,
  rejectSettlementConfirmationSchema,
  settlementConfirmationListQuerySchema,
  settlementIdParamSchema,
} from "./settlementConfirmation.validation.js";

const router = express.Router();

router.get(
  "/my",
  ...settlementAllAccess,
  validate({ query: settlementConfirmationListQuerySchema }),
  settlementConfirmationController.getMySettlementConfirmations,
);

router.get(
  "/confirmation/:id",
  ...settlementAllAccess,
  validate({ params: confirmationIdParamSchema }),
  settlementConfirmationController.getSettlementConfirmationById,
);

router.post(
  "/:settlementId/mark-paid",
  ...settlementAllAccess,
  validate({
    params: settlementIdParamSchema,
    body: markSettlementPaidSchema,
  }),
  settlementConfirmationController.markSettlementAsPaid,
);

router.post(
  "/:settlementId/confirm-received",
  ...settlementAllAccess,
  validate({
    params: settlementIdParamSchema,
    body: confirmSettlementReceivedSchema,
  }),
  settlementConfirmationController.confirmSettlementReceived,
);

router.post(
  "/:settlementId/approve-manager-payment",
  ...settlementAdminAccess,
  validate({
    params: settlementIdParamSchema,
    body: confirmSettlementReceivedSchema,
  }),
  settlementConfirmationController.approveManagerPayment,
);

router.post(
  "/:settlementId/reject",
  ...settlementAllAccess,
  validate({
    params: settlementIdParamSchema,
    body: rejectSettlementConfirmationSchema,
  }),
  settlementConfirmationController.rejectSettlementConfirmation,
);

router.post(
  "/:settlementId/dispute",
  ...settlementAllAccess,
  validate({
    params: settlementIdParamSchema,
    body: disputeSettlementSchema,
  }),
  settlementConfirmationController.disputeSettlement,
);

router.get(
  "/:settlementId/history",
  ...settlementManagerAccess,
  validate({
    params: settlementIdParamSchema,
    query: settlementConfirmationListQuerySchema,
  }),
  settlementConfirmationController.getSettlementConfirmations,
);

router.get(
  "/:settlementId",
  ...settlementManagerAccess,
  validate({
    params: settlementIdParamSchema,
    query: settlementConfirmationListQuerySchema,
  }),
  settlementConfirmationController.getSettlementConfirmations,
);

export default router;
