import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../configs/env.js";
import { createHash, randomUUID } from "node:crypto";

interface JwtPayload {
  [key: string]: any;
}

export const isValidJwtUserId = (id: unknown): id is number =>
  typeof id === "number" && Number.isSafeInteger(id) && id > 0;

export const createAccessToken = (payload: JwtPayload): string => {
  const expiresIn =
    (env.ACCESS_TOKEN_EXPIRE as jwt.SignOptions["expiresIn"]) ?? "15m";

  return jwt.sign(payload, env.ACCESS_TOKEN_SECRET as string, {
    expiresIn,
  });
};

export const generateRefreshToken = (payload: JwtPayload): string => {
  return jwt.sign(
    {
      ...payload,
      jti: randomUUID(),
    },
    env.REFRESH_TOKEN_SECRET as string,
    {
      expiresIn: env.REFRESH_TOKEN_EXPIRE as NonNullable<
        SignOptions["expiresIn"]
      >,
    },
  );
};

export const generateRotatedRefreshToken = (
  payload: JwtPayload,
  parentTokenHash: string,
  rotatedAt: Date,
): string => {
  const issuedAt = Math.floor(rotatedAt.getTime() / 1000);
  const jti = createHash("sha256")
    .update(parentTokenHash)
    .digest("hex");

  return jwt.sign(
    {
      ...payload,
      jti,
      iat: issuedAt,
    },
    env.REFRESH_TOKEN_SECRET,
    {
      expiresIn: env.REFRESH_TOKEN_EXPIRE as NonNullable<
        SignOptions["expiresIn"]
      >,
    },
  );
};

export const getTokenExpirationDate = (token: string): Date => {
  const decoded = jwt.decode(token);

  if (!decoded || typeof decoded === "string" || typeof decoded.exp !== "number") {
    throw new Error("JWT does not contain a valid expiration time");
  }

  return new Date(decoded.exp * 1000);
};

export const emailVerifyToken = (payload: JwtPayload): string => {
  return jwt.sign(payload, env.VERIFY_TOKEN_SECRET as string, {
    expiresIn: (env.VERIFY_TOKEN_EXPIRE as SignOptions["expiresIn"]) ?? "15m",
  });
};

export const verifyToken = <T = JwtPayload>(
  token: string,
  secret: string,
): T => {
  return jwt.verify(token, secret, {
    algorithms: ["HS256"],
  }) as T;
};
