import {
  settlementAllAccess,
  settlementManagerAccess,
  settlementAdminAndManagerAccess,
} from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { settlementController } from "./settlement.controller.js";
import {
  cancelSettlementSchema,
  createSettlementFromCalculationSchema,
  createSettlementSchema,
  escalateSettlementDisputeSchema,
  mySettlementListQuerySchema,
  newSettlementAttemptSchema,
  resolveSettlementDisputeSchema,
  settlementIdParamSchema,
  settlementListQuerySchema,
  settlementSummaryQuerySchema,
  updateSettlementSchema,
} from "./settlement.validation.js";

const router = express.Router();

router.post(
  "/self-service/from-calculation",
  ...settlementAllAccess,
  validate({ body: createSettlementFromCalculationSchema }),
  settlementController.createSelfService,
);

router.post(
  "/from-calculation",
  ...settlementAdminAndManagerAccess,
  validate({ body: createSettlementFromCalculationSchema }),
  settlementController.createFromCalculation,
);

router.get(
  "/summary",
  ...settlementAdminAndManagerAccess,
  validate({ query: settlementSummaryQuerySchema }),
  settlementController.getSummary,
);

router.post(
  "/",
  ...settlementManagerAccess,
  validate({ body: createSettlementSchema }),
  settlementController.create,
);

router.get(
  "/",
  ...settlementAdminAndManagerAccess,
  validate({ query: settlementListQuerySchema }),
  settlementController.getAll,
);

router.post(
  "/:id/cancel",
  ...settlementAdminAndManagerAccess,
  validate({ params: settlementIdParamSchema, body: cancelSettlementSchema }),
  settlementController.cancel,
);

router.post(
  "/:id/resolve-dispute",
  ...settlementAdminAndManagerAccess,
  validate({
    params: settlementIdParamSchema,
    body: resolveSettlementDisputeSchema,
  }),
  settlementController.resolveDispute,
);
router.post(
  "/:id/escalate-dispute",
  ...settlementAllAccess,
  validate({
    params: settlementIdParamSchema,
    body: escalateSettlementDisputeSchema,
  }),
  settlementController.escalateDispute,
);

router.post(
  "/:id/new-attempt",
  ...settlementAllAccess,
  validate({
    params: settlementIdParamSchema,
    body: newSettlementAttemptSchema,
  }),
  settlementController.createNewAttempt,
);

router.get(
  "/my",
  ...settlementAllAccess,
  validate({ query: mySettlementListQuerySchema }),
  settlementController.getMy,
);

router.get(
  "/:id",
  ...settlementAdminAndManagerAccess,
  validate({ params: settlementIdParamSchema }),
  settlementController.getById,
);

router.patch(
  "/:id",
  ...settlementAdminAndManagerAccess,
  validate({ params: settlementIdParamSchema, body: updateSettlementSchema }),
  settlementController.update,
);

router.delete(
  "/:id",
  ...settlementAdminAndManagerAccess,
  validate({ params: settlementIdParamSchema }),
  settlementController.delete,
);

export default router;
