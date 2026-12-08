import express from "express";

import {
  paymentMethodManagementAccess,
  paymentMethodReadAccess,
} from "@/helpers/permission.js";
import { paymentMethodController } from "./paymentMethod.controller.js";

/*
 * Server-authoritative policy:
 *   - Read:    every tenant member (needed by billing flows)
 *   - Manage:  manager only (create / update / delete)
 */
const router = express.Router();

router.post(
  "/",
  ...paymentMethodManagementAccess,
  paymentMethodController.create,
);

router.get("/", ...paymentMethodReadAccess, paymentMethodController.getAll);

router.patch(
  "/:id",
  ...paymentMethodManagementAccess,
  paymentMethodController.update,
);

router.delete(
  "/:id",
  ...paymentMethodManagementAccess,
  paymentMethodController.delete,
);

export default router;
