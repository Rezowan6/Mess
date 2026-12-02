import { Router } from "express";

import { allAccess, systemOwnerAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";

import { ModuleAccessController } from "./moduleAccess.controller.js";
import {
  moduleAccessKeyParamsSchema,
  updateModuleAccessSchema,
} from "./moduleAccess.validation.js";

const router = Router();
const controller = new ModuleAccessController();

router.get("/", ...allAccess, controller.getAll);

router.get(
  "/:moduleKey",
  ...allAccess,
  validate({
    params: moduleAccessKeyParamsSchema,
  }),
  controller.getByModuleKey,
);

router.patch(
  "/:moduleKey",
  ...systemOwnerAccess,
  validate({
    params: moduleAccessKeyParamsSchema,
    body: updateModuleAccessSchema,
  }),
  controller.updateAccessMode,
);

export default router;
