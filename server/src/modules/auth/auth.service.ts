import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { Op, UniqueConstraintError } from "sequelize";

import { env, sequelize } from "@/configs/index.js";
import { RefreshToken, User } from "@/models/index.js";
import { ApiError } from "@/utils/ApiError.js";
import { comparePassword } from "@/utils/bcrypt.js";
import { getClientIp } from "@/utils/getClient.ip.js";
import { hashToken } from "@/utils/hash.util.js";
import { isValidJwtUserId } from "@/utils/jwt.util.js";
import {
  createAccessToken,
  emailVerifyToken,
  generateRotatedRefreshToken,
  generateRefreshToken,
  getTokenExpirationDate,
  verifyToken,
} from "@/utils/jwt.util.js";
import { sendVerificationEmail } from "../email/email.service.js";
import {
  createRefreshToken,
  revokeRefreshToken,
  revokeRefreshTokenFamily,
} from "../refreshToken/refreshToken.service.js";
import { userRepository } from "../user/user.repository.js";
import { userService } from "../user/user.service.js";
import {
  IRegisterPayload,
  LoginPayload,
  LoginResponse,
} from "./auth.interface.js";
import { authRepository } from "./auth.repository.js";

type LoginTenantMembership = {
  tenantId: number;
  role: string;
  status: string;
  tenant?: { id: number; name: string; slug: string };
};

class AuthService {
  register = async (payload: IRegisterPayload) => {
    let user: Awaited<ReturnType<typeof userService.create>>;

    try {
      user = await sequelize.transaction(async (transaction) => {
        const exists = await User.findOne({
          where: { email: payload.email },
          attributes: ["id"],
          transaction,
        });

        if (exists) {
          throw new ApiError(409, "User already exists");
        }

        return userService.create(payload, transaction);
      });
    } catch (error) {
      if (error instanceof UniqueConstraintError) {
        throw new ApiError(409, "User already exists");
      }

      throw error;
    }

    const token = emailVerifyToken({
      userId: user.id,
      email: user.email,
    });
    const verifyLink = `${env.FRONTEND_URL}/verify-email/${token}`;

    await sendVerificationEmail(user.email, verifyLink);

    return {
      id: user.id,
      name: user.name ?? null,
      email: user.email,
      isVerified: user.isVerified,
      status: user.status,
    };
  };

  verify = async (token: string) => {
    if (!token) {
      throw new ApiError(400, "Verification token is required");
    }

    let decoded: { userId: number; email: string };

    try {
      decoded = verifyToken(token, env.VERIFY_TOKEN_SECRET);
    } catch (error) {
      if (error instanceof jwt.JsonWebTokenError) {
        throw new ApiError(401, "Invalid or expired verification token");
      }

      throw error;
    }

    const { userId, email } = decoded;

    if (!isValidJwtUserId(userId) || typeof email !== "string") {
      throw new ApiError(401, "Invalid or expired verification token");
    }

    // 2. FIND USER
    const user = await User.findOne({
      where: {
        id: userId,
        email,
      },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    if (user.isVerified) {
      return {
        message: "Email already verified",
      };
    }

    await userRepository.update(
      { id: user.id },
      {
        isVerified: true,
      },
    );

    return null;
  };

  getMe = async (userId: number) => {
    const user = await authRepository.getMeById(userId);

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    return user;
  };

  login = async (data: LoginPayload): Promise<LoginResponse> => {
    const { email, password, ip, userAgent } = data;

    // 2. user check
    const user = await authRepository.findUserForLogin(email);

    if (!user) {
      throw new ApiError(401, "Invalid credentials");
    }

    const passwordMatch = await comparePassword(password, user.password);

    if (!passwordMatch || !user.isVerified || user.status !== "active") {
      throw new ApiError(401, "Invalid credentials");
    }

    // 4. create payload
    const payload = {
      id: user.id,
      email: user.email,
    };

    // 5. access token
    const accessToken = createAccessToken(payload);

    // 6. refresh token
    const refreshToken = generateRefreshToken(payload);
    const refreshTokenExpiresAt = getTokenExpirationDate(refreshToken);
    const familyId = randomUUID();

    const userIp = getClientIp(ip) ?? "unknown";

    await createRefreshToken({
      userId: user.id,
      token: refreshToken,
      familyId,
      ipAddress: userIp,
      ...(userAgent !== undefined ? { userAgent } : {}),
    });

    const plainUser = user.toJSON() as typeof user.dataValues & {
      tenantMemberships?: LoginTenantMembership[];
    };

    const saveUser = {
      id: plainUser.id,
      name: plainUser.name,
      email: plainUser.email,
      avatar: plainUser.avatar ?? null,
      role: plainUser.role,
      tenantMemberships: plainUser.tenantMemberships ?? [],
    };

    return {
      refreshToken,
      refreshTokenExpiresAt,
      data: {
        accessToken,
        user: saveUser,
      },
    };
  };

  refreshToken = async (token: string | undefined) => {
    if (!token) {
      throw new ApiError(401, "Refresh token missing");
    }

    let decoded: { id: number; email: string };

    try {
      decoded = verifyToken(token, env.REFRESH_TOKEN_SECRET);
    } catch (error) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new ApiError(401, "Refresh token has expired");
      }

      if (error instanceof jwt.JsonWebTokenError) {
        throw new ApiError(401, "Invalid refresh token");
      }

      throw error;
    }

    if (!isValidJwtUserId(decoded.id) || typeof decoded.email !== "string") {
      throw new ApiError(401, "Invalid refresh token");
    }

    const tokenHash = hashToken(token);
    const result = await sequelize.transaction(async (transaction) => {
      const storedToken = await RefreshToken.findOne({
        where: { tokenHash },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (!storedToken || storedToken.userId !== decoded.id) {
        return { kind: "invalid" as const };
      }

      const now = new Date();

      if (storedToken.expiresAt.getTime() <= now.getTime()) {
        return { kind: "expired" as const };
      }

      if (
        storedToken.revokedAt &&
        (!storedToken.rotatedAt || !storedToken.replacedByTokenHash)
      ) {
        return { kind: "revoked" as const };
      }

      if (
        storedToken.revokedAt &&
        storedToken.rotatedAt &&
        now.getTime() - storedToken.rotatedAt.getTime() >
          env.REFRESH_TOKEN_ROTATION_GRACE_SECONDS * 1000
      ) {
        await revokeRefreshTokenFamily(storedToken.familyId, transaction);
        return { kind: "reused" as const };
      }

      const user = await User.findByPk(storedToken.userId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });

      if (
        !user ||
        !user.isVerified ||
        user.status !== "active" ||
        user.email !== decoded.email
      ) {
        return { kind: "user-inactive" as const };
      }

      const accessToken = createAccessToken({
        id: user.id,
        email: user.email,
      });

      if (storedToken.revokedAt) {
        const activeToken = await RefreshToken.findOne({
          where: {
            familyId: storedToken.familyId,
            revokedAt: null,
            expiresAt: { [Op.gt]: now },
          },
          order: [["id", "DESC"]],
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (!activeToken) {
          return { kind: "revoked" as const };
        }

        const activeTokenParent = await RefreshToken.findOne({
          where: {
            familyId: storedToken.familyId,
            replacedByTokenHash: activeToken.tokenHash,
          },
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (!activeTokenParent?.rotatedAt) {
          return { kind: "revoked" as const };
        }

        const replacementToken = generateRotatedRefreshToken(
          { id: user.id, email: user.email },
          activeTokenParent.tokenHash,
          activeTokenParent.rotatedAt,
        );

        if (hashToken(replacementToken) !== activeToken.tokenHash) {
          return { kind: "invalid" as const };
        }

        return {
          kind: "grace" as const,
          accessToken,
          refreshToken: replacementToken,
          refreshTokenExpiresAt: activeToken.expiresAt,
        };
      }

      const rotatedAt = now;
      const refreshToken = generateRotatedRefreshToken(
        { id: user.id, email: user.email },
        storedToken.tokenHash,
        rotatedAt,
      );
      const refreshTokenExpiresAt = getTokenExpirationDate(refreshToken);
      const replacementTokenHash = hashToken(refreshToken);

      await createRefreshToken({
        userId: user.id,
        token: refreshToken,
        familyId: storedToken.familyId,
        transaction,
      });

      await storedToken.update(
        {
          revokedAt: rotatedAt,
          rotatedAt,
          replacedByTokenHash: replacementTokenHash,
        },
        { transaction },
      );

      return {
        kind: "rotated" as const,
        accessToken,
        refreshToken,
        refreshTokenExpiresAt,
      };
    });

    if (result.kind === "reused") {
      throw new ApiError(401, "Refresh token reuse detected; session revoked");
    }

    if (result.kind === "expired") {
      throw new ApiError(401, "Refresh token has expired");
    }

    if (result.kind === "revoked") {
      throw new ApiError(401, "Refresh token has been revoked");
    }

    if (result.kind === "user-inactive") {
      throw new ApiError(401, "User is not allowed to refresh tokens");
    }

    if (result.kind === "invalid") {
      throw new ApiError(401, "Invalid refresh token");
    }

    return {
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      refreshTokenExpiresAt: result.refreshTokenExpiresAt,
    };
  };

  logout = async (refreshToken: string | undefined) => {
    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }

    return {
      message: "Logout successful",
    };
  };
}

export const authService = new AuthService();
