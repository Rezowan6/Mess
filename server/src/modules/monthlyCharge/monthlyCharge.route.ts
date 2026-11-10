import { billManagementAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { monthlyChargeController } from "./monthlyCharge.controller.js";
import {
  createMonthlyChargeSchema,
  monthlyChargeIdParamSchema,
  updateMonthlyChargeSchema,
} from "./monthlyCharge.validation.js";

const router = express.Router();

router.get("/", ...billManagementAccess, monthlyChargeController.getAll);

router.post(
  "/",
  ...billManagementAccess,
  validate({ body: createMonthlyChargeSchema }),
  monthlyChargeController.create,
);

router.patch(
  "/:id",
  ...billManagementAccess,
  validate({
    params: monthlyChargeIdParamSchema,
    body: updateMonthlyChargeSchema,
  }),
  monthlyChargeController.update,
);

export default router;
