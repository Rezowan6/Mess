import { adminAndManagerTenantAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { monthlyChargeController } from "./monthlyCharge.controller.js";
import {
  createMonthlyChargeSchema,
  monthlyChargeIdParamSchema,
  updateMonthlyChargeSchema,
} from "./monthlyCharge.validation.js";

const router = express.Router();

router.get(
  "/",
  ...adminAndManagerTenantAccess,
  monthlyChargeController.getAll,
);

router.post(
  "/",
  ...adminAndManagerTenantAccess,
  validate({ body: createMonthlyChargeSchema }),
  monthlyChargeController.create,
);

router.patch(
  "/:id",
  ...adminAndManagerTenantAccess,
  validate({
    params: monthlyChargeIdParamSchema,
    body: updateMonthlyChargeSchema,
  }),
  monthlyChargeController.update,
);

export default router;
