import { Op, type Transaction } from "sequelize";

import { getTokenExpirationDate } from "@/utils/jwt.util.js";
import { hashToken } from "@/utils/hash.util.js";
import RefreshToken from "./refreshToken.model.js";

export const createRefreshToken = async (data: {
  userId: number;
  token: string;
  familyId: string;
  ipAddress?: string;
  userAgent?: string;
  transaction?: Transaction;
}) => {
  const options = data.transaction ? { transaction: data.transaction } : {};

  return RefreshToken.create(
    {
      userId: data.userId,
      tokenHash: hashToken(data.token),
      familyId: data.familyId,
      ipAddress: data.ipAddress ?? null,
      userAgent: data.userAgent ?? null,
      expiresAt: getTokenExpirationDate(data.token),
    },
    options,
  );
};

export const revokeRefreshToken = async (token: string) => {
  const tokenHash = hashToken(token);
  const storedToken = await RefreshToken.findOne({
    where: { tokenHash },
    attributes: ["familyId"],
  });

  if (storedToken) {
    await revokeRefreshTokenFamily(storedToken.familyId);
  }
};

export const revokeRefreshTokenFamily = async (
  familyId: string,
  transaction?: Transaction,
) => {
  await RefreshToken.update(
    {
      revokedAt: new Date(),
    },
    {
      where: {
        familyId,
        revokedAt: null,
      },
      ...(transaction ? { transaction } : {}),
    },
  );
};

export const revokeAllUserTokens = async (userId: number) => {
  await RefreshToken.update(
    { revokedAt: new Date() },
    {
      where: {
        userId,
        revokedAt: null,
      },
    },
  );
};

export const cleanupExpiredRefreshTokens = async (): Promise<number> => {
  return RefreshToken.destroy({
    where: {
      expiresAt: {
        [Op.lte]: new Date(),
      },
    },
    force: true,
  });
};
