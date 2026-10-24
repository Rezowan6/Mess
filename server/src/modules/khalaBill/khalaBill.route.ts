import { adminAndManagerTenantAccess, allTenantAccess } from "@/helpers/permission.js";
import { validate } from "@/middlewares/validate.middleware.js";
import express from "express";
import { khalaBillController } from "./khalaBill.controller.js";
import { createKhalaBillSchema, khalaBillIdParamSchema, updateKhalaBillSchema } from "./khalaBill.validation.js";

const router = express.Router();

router.post("/", ...adminAndManagerTenantAccess, validate({ body: createKhalaBillSchema }), khalaBillController.create);

router.get("/", ...allTenantAccess, khalaBillController.getMemberKhalaBills);

router.get("/deleted", ...adminAndManagerTenantAccess, khalaBillController.getDeletedKhalaBills);

router.get("/:id", ...allTenantAccess, validate({ params: khalaBillIdParamSchema }), khalaBillController.getById);

router.patch("/:id", ...adminAndManagerTenantAccess,   validate({params: khalaBillIdParamSchema, body: updateKhalaBillSchema, }), khalaBillController.update);

router.delete("/:id", ...adminAndManagerTenantAccess, validate({ params: khalaBillIdParamSchema }), khalaBillController.delete);

export default router;
