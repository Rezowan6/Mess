import type { Request } from "express";

import { UserStatus } from "../user/user.interface.js";

export interface IRegisterPayload {
  name: string;
  email: string;
  password: string;
  role?: string;
}

export interface LoginPayload {
  ip: Request;
  userAgent?: string;
  email: string;
  password: string;
  tenantSlug?: string;
}
export interface RegisterResponse {
  message: string;
  user: {
    id: number;
    name: string | null;
    email: string;
    isVerified: boolean;
    status: UserStatus;
    role?: string;
  };
}

export interface LoginResponse {
  refreshToken: string;
  refreshTokenExpiresAt: Date;
  data: {
    accessToken: string;
    user: {
      id: number;
      name: string | null;
      email: string;
      avatar: string | null;
      role: string;
      tenantMemberships: {
        tenantId: number;
        role: string;
        status: string;
        tenant?: { id: number; name: string; slug: string };
      }[];
    };
  };
}
