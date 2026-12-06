/* Push events for the Workbox-generated service worker. */

self.addEventListener("push", (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title =
    typeof payload.title === "string" && payload.title.trim()
      ? payload.title
      : "Mess Management";

  const isAndroid = /android/i.test(self.navigator.userAgent);

  const options = {
    body: typeof payload.body === "string" ? payload.body : "",
    icon: isAndroid ? "#2563EB" : "/pwa-192x192.png",

    badge: isAndroid ? "#2563EB" : "/pwa-192x192.png",
    tag:
      Number.isSafeInteger(payload.data?.notificationId) &&
      payload.data.notificationId > 0
        ? `mess-notification-${payload.data.notificationId}`
        : typeof payload.type === "string" && payload.type
          ? `mess-${payload.type}`
          : "mess-notification",
    data: payload.data && typeof payload.data === "object" ? payload.data : {},
    renotify: false,
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

/*
 * The service worker cannot read the app's localStorage access token.
 * Notify open app clients; the authenticated client reconciles with the API.
 * Startup/focus reconciliation also covers browsers that do not fire this event.
 */
self.addEventListener("pushsubscriptionchange", (event) => {
  const oldEndpoint =
    event.oldSubscription && typeof event.oldSubscription.endpoint === "string"
      ? event.oldSubscription.endpoint
      : null;

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          client.postMessage({
            type: "PUSH_SUBSCRIPTION_CHANGED",
            oldEndpoint,
          });
        }
      }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const rawUrl =
    event.notification &&
    event.notification.data &&
    typeof event.notification.data.url === "string"
      ? event.notification.data.url
      : "/notifications";

  let targetUrl;

  try {
    const candidate = new URL(rawUrl, self.location.origin);

    targetUrl =
      candidate.origin !== self.location.origin
        ? new URL("/notifications", self.location.origin)
        : candidate;
  } catch {
    targetUrl = new URL("/notifications", self.location.origin);
  }

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if (
            client.url.startsWith(self.location.origin) &&
            "focus" in client
          ) {
            if (client.url === targetUrl.href) {
              return client.focus();
            }

            if ("navigate" in client) {
              return client
                .navigate(targetUrl.href)
                .then((navigatedClient) =>
                  navigatedClient ? navigatedClient.focus() : client.focus(),
                );
            }
          }
        }

        return self.clients.openWindow(targetUrl.href);
      }),
  );
});
