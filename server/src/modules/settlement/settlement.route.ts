import { allAccess, managerAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { settlementController } from "./settlement.controller.js";
import {
  cancelSettlementSchema,
  createSettlementFromCalculationSchema,
  createSettlementSchema,
  resolveSettlementDisputeSchema,
  settlementIdParamSchema,
  settlementListQuerySchema,
  settlementSummaryQuerySchema,
  updateSettlementSchema,
} from "./settlement.validation.js";

const router = express.Router();

router.post(
  "/self-service/from-calculation",
  ...allAccess,
  validate({ body: createSettlementFromCalculationSchema }),
  settlementController.createSelfService,
);

router.post(
  "/from-calculation",
  ...managerAccess,
  validate({ body: createSettlementFromCalculationSchema }),
  settlementController.createFromCalculation,
);

router.get(
  "/summary",
  ...managerAccess,
  validate({ query: settlementSummaryQuerySchema }),
  settlementController.getSummary,
);

router.post(
  "/",
  ...managerAccess,
  validate({ body: createSettlementSchema }),
  settlementController.create,
);

router.get(
  "/",
  ...managerAccess,
  validate({ query: settlementListQuerySchema }),
  settlementController.getAll,
);

router.post(
  "/:id/cancel",
  ...managerAccess,
  validate({ params: settlementIdParamSchema, body: cancelSettlementSchema }),
  settlementController.cancel,
);

router.post(
  "/:id/resolve-dispute",
  ...managerAccess,
  validate({
    params: settlementIdParamSchema,
    body: resolveSettlementDisputeSchema,
  }),
  settlementController.resolveDispute,
);

router.get(
  "/:id",
  ...managerAccess,
  validate({ params: settlementIdParamSchema }),
  settlementController.getById,
);

router.patch(
  "/:id",
  ...managerAccess,
  validate({ params: settlementIdParamSchema, body: updateSettlementSchema }),
  settlementController.update,
);

router.delete(
  "/:id",
  ...managerAccess,
  validate({ params: settlementIdParamSchema }),
  settlementController.delete,
);

export default router;
