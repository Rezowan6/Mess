import { io } from "socket.io-client";

import { isAccessTokenExpired } from "@/shared/utils/token";

export const socket = io({
  withCredentials: true,
  autoConnect: false,
  auth: { token: null },
});

export const updateSocketAuthentication = (token: string | null): boolean => {
  if (!token || isAccessTokenExpired(token)) {
    socket.auth = { token: null };
    socket.disconnect();
    return false;
  }

  socket.auth = { token };
  return true;
};
