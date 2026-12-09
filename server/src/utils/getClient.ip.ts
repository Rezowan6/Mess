import type { Request } from "express";

export const getClientIp = (req: Request): string | null => {
  return req.ip || req.socket.remoteAddress || null;
};
