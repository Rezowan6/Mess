import {
  khalaBillManagementAccess,
  khalaBillReadAccess,
} from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { khalaBillController } from "./khalaBill.controller.js";
import {
  createKhalaBillSchema,
  khalaBillIdParamSchema,
  updateKhalaBillSchema,
} from "./khalaBill.validation.js";

const router = express.Router();

router.post(
  "/",
  ...khalaBillManagementAccess,
  validate({ body: createKhalaBillSchema }),
  khalaBillController.create,
);
router.get("/", ...khalaBillReadAccess, khalaBillController.getMemberKhalaBills);
router.get(
  "/deleted",
  ...khalaBillManagementAccess,
  khalaBillController.getDeletedKhalaBills,
);
router.get(
  "/:id",
  ...khalaBillReadAccess,
  validate({ params: khalaBillIdParamSchema }),
  khalaBillController.getById,
);
router.patch(
  "/:id",
  ...khalaBillManagementAccess,
  validate({ params: khalaBillIdParamSchema, body: updateKhalaBillSchema }),
  khalaBillController.update,
);
router.delete(
  "/:id",
  ...khalaBillManagementAccess,
  validate({ params: khalaBillIdParamSchema }),
  khalaBillController.delete,
);
router.patch(
  "/:id/restore",
  ...khalaBillManagementAccess,
  validate({ params: khalaBillIdParamSchema }),
  khalaBillController.restore,
);

export default router;
