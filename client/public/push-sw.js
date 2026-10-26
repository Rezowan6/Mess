/* global self, clients */

self.addEventListener("push", (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {
      title: "Mess Management",
      body: event.data ? event.data.text() : "You have a new notification.",
    };
  }

  const title =
    typeof payload.title === "string" && payload.title.trim()
      ? payload.title
      : "Mess Management";

  const body =
    typeof payload.body === "string" ? payload.body : "You have a new update.";

  const rawUrl = payload.data?.url;
  let url = "/notifications";

  if (
    typeof rawUrl === "string" &&
    rawUrl.startsWith("/") &&
    !rawUrl.startsWith("//") &&
    !rawUrl.includes("\\")
  ) {
    url = rawUrl;
  }

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/pwa-192x192.png",
      badge: "/pwa-192x192.png",
      tag: "mess-notification",
      data: { url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const rawUrl = event.notification.data?.url;
  let targetUrl = new URL("/notifications", self.location.origin);

  if (
    typeof rawUrl === "string" &&
    rawUrl.startsWith("/") &&
    !rawUrl.startsWith("//") &&
    !rawUrl.includes("\\")
  ) {
    targetUrl = new URL(rawUrl, self.location.origin);
  }

  if (targetUrl.origin !== self.location.origin) {
    targetUrl = new URL("/notifications", self.location.origin);
  }

  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then(
      async (windows) => {
        for (const client of windows) {
          if (client.url.startsWith(self.location.origin)) {
            await client.navigate(targetUrl.href);
            return client.focus();
          }
        }

        return clients.openWindow(targetUrl.href);
      },
    ),
  );
});