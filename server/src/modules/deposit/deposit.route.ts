import {
  adminAndManagerAccess,
  allAccess,
  managerAccess,
} from "@/helpers/permission.js";
import { moduleSubscriptionGuard } from "@/middlewares/subscription.middleware.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { depositController } from "./deposit.controller.js";
import {
  createDepositSchema,
  updateDepositSchema,
} from "./deposit.validation.js";

const router = express.Router();

router.post(
  "/",
  ...managerAccess,
  validate({ body: createDepositSchema }),
  depositController.create,
);

router.get(
  "/member-summary",
  ...adminAndManagerAccess,
  depositController.getMemberDepositSummary,
);

router.get("/summary", ...adminAndManagerAccess, depositController.summary);

router.get(
  "/member/:memberId",
  ...allAccess,
  depositController.getMemberDeposits,
);

router.get("/", ...allAccess, depositController.getDeposits);

router.get("/:id", ...managerAccess, depositController.getById);

router.patch(
  "/:id",
  ...managerAccess,
  validate({ body: updateDepositSchema }),
  depositController.update,
);

router.delete("/:id", ...managerAccess, depositController.delete);

export default router;
