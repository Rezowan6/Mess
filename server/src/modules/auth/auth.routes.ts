import express from "express";

import { auth } from "@/middlewares/auth.middleware.js";
import { authCsrfProtection } from "@/middlewares/csrf.middleware.js";
import { validate } from "@/middlewares/validate.middleware.js";
import { authController } from "./auth.controller.js";
import {
  loginSchema,
  registerSchema,
  verifyEmailParamsSchema,
} from "./auth.validation.js";

const router = express.Router();

router.post(
  "/register",
  validate({ body: registerSchema }),
  authController.register,
);

router.post(
  "/verify-email/:token",
  validate({ params: verifyEmailParamsSchema }),
  authController.verify,
);

router.get("/me", auth, authController.me);

router.post("/login", validate({ body: loginSchema }), authController.login);

router.post("/refresh", authCsrfProtection, authController.refreshToken);

router.post("/logout", authCsrfProtection, authController.logout);

export default router;
