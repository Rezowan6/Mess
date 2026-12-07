import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../configs/env.js";
import { randomUUID } from "crypto";

interface JwtPayload {
  [key: string]: any;
}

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
