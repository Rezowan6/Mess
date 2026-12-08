import {
  currentBillManagementAccess,
  currentBillReadAccess,
} from "@/helpers/permission.js";
import express from "express";
import { currentBillController } from "./currentBill.controller.js";
import {
  createBulkCurrentBillSchema,
  createCurrentBillSchema,
  currentBillIdParamSchema,
  currentBillJobIdParamSchema,
  updateCurrentBillSchema,
} from "./currentBill.validation.js";
import { validate } from "@/middlewares/validate.middleware.js";

const router = express.Router();

// The access middleware runs first, so unauthorized users never reach validation
router.post(
  "/",
  ...currentBillManagementAccess,
  validate({ body: createCurrentBillSchema }),
  currentBillController.create,
);

router.get(
  "/",
  ...currentBillReadAccess,
  currentBillController.getMemberCurrentBills,
);

router.post(
  "/bulk",
  ...currentBillManagementAccess,
  validate({ body: createBulkCurrentBillSchema }),
  currentBillController.createBulk,
);

router.get(
  "/bulk/:jobId",
  ...currentBillManagementAccess,
  validate({ params: currentBillJobIdParamSchema }),
  currentBillController.getBulkJobStatus,
);

// Must stay above "/:id", otherwise "deleted" is read as an id
router.get(
  "/deleted",
  ...currentBillManagementAccess,
  currentBillController.getDeletedCurrentBills,
);

router.get(
  "/:id",
  ...currentBillReadAccess,
  validate({ params: currentBillIdParamSchema }),
  currentBillController.getById,
);

router.patch(
  "/:id",
  ...currentBillManagementAccess,
  validate({ params: currentBillIdParamSchema, body: updateCurrentBillSchema }),
  currentBillController.update,
);

router.delete(
  "/:id",
  ...currentBillManagementAccess,
  validate({ params: currentBillIdParamSchema }),
  currentBillController.delete,
);

router.patch(
  "/:id/restore",
  ...currentBillManagementAccess,
  validate({ params: currentBillIdParamSchema }),
  currentBillController.restore,
);

export default router;
