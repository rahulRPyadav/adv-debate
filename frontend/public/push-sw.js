self.addEventListener("push", (event) => {
  let payload = {};

  try {
    payload = event.data?.json() || {};
  } catch {
    payload = {};
  }

  const allowedPaths = [
    "/admin/notifications",
    "/student/notifications",
  ];

  const requestedPath =
    payload.url || payload.data?.url;

  const url = allowedPaths.includes(requestedPath)
    ? requestedPath
    : "/";

  event.waitUntil(
    self.registration.showNotification("RP DebateHub", {
      body: "You have a new notification. Open DebateHub to view it.",

      icon: "/pwa-192.png",

      data: {
        url,
      },
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const allowedPaths = [
    "/",
    "/admin/notifications",
    "/student/notifications",
  ];

  const path = event.notification.data?.url;

  const url = new URL(
    allowedPaths.includes(path) ? path : "/",
    self.location.origin
  ).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });

      for (const client of windows) {
        if (client.url === url) {
          return client.focus();
        }
      }

      for (const client of windows) {
        if (
          new URL(client.url).origin ===
          self.location.origin
        ) {
          const updatedClient =
            await client.navigate(url);

          if (updatedClient) {
            return updatedClient.focus();
          }
        }
      }

      return self.clients.openWindow(url);
    })()
  );
});