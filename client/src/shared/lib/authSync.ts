export const AUTH_NAVIGATE_LOGIN_EVENT = "mess:auth:navigate-login";

export type AuthBroadcastMessage =
  { type: "access-token"; token: string } | { type: "logout" };

const channel =
  typeof BroadcastChannel === "undefined"
    ? null
    : new BroadcastChannel("mess-auth");

export const broadcastAccessToken = (token: string): void => {
  channel?.postMessage({
    type: "access-token",
    token,
  } satisfies AuthBroadcastMessage);
};

export const broadcastLogout = (): void => {
  channel?.postMessage({ type: "logout" } satisfies AuthBroadcastMessage);
};

export const subscribeAuthBroadcast = (
  listener: (message: AuthBroadcastMessage) => void,
): (() => void) => {
  if (!channel) return () => undefined;

  const handleMessage = (event: MessageEvent<unknown>) => {
    const data = event.data;

    if (
      typeof data === "object" &&
      data !== null &&
      "type" in data &&
      data.type === "logout"
    ) {
      listener({ type: "logout" });
      return;
    }

    if (
      typeof data === "object" &&
      data !== null &&
      "type" in data &&
      data.type === "access-token" &&
      "token" in data &&
      typeof data.token === "string"
    ) {
      listener({ type: "access-token", token: data.token });
    }
  };

  channel.addEventListener("message", handleMessage);

  return () => {
    channel.removeEventListener("message", handleMessage);
  };
};
