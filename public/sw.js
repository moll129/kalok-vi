
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {};
  }

  const notifications = {
    chat: {
      title: "📱 Mollok Burner Phone",
      body: "You have a new private message."
    },
    status: {
      title: "💗 Girlfriend Status",
      body: "You have a new status reply."
    }
  };

  const notification = notifications[data.type] || {
    title: "Grand Theft Mollok VI",
    body: "You have a new game update."
  };

  event.waitUntil(
    self.registration.showNotification(
      notification.title,
      {
        body: notification.body,
        icon: "/icon.png",
        badge: "/icon.png",
        tag: data.type === "chat"
          ? "mollok-chat"
          : "mollok-status",
        data: {
          url: "/"
        }
      }
    )
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true
      });

      for (const client of windows) {
        if (new URL(client.url).origin === self.location.origin) {
          return client.focus();
        }
      }

      return self.clients.openWindow("/");
    })()
  );
});
