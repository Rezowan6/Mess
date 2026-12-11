export const env = {
  apiUrl: import.meta.env.VITE_API_URL as string,
  socketUrl: import.meta.env.VITE_SOCKET_URL as string,
  appName:
    (import.meta.env.VITE_APP_NAME as string | undefined) ?? "Mess Management",
  vapidPublicKey: import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined,
};
