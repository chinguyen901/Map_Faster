// Service worker: only shows reminders. No caching.
self.addEventListener("push", (event) => {
  const data = event.data ? event.data.json() : {};
  event.waitUntil(
    self.registration.showNotification(data.title || "Thu Chi Tiết Kiệm", {
      body: data.body,
      tag: data.tag,
      icon: "/icon-192.png?v=2",
      badge: "/badge.png",
    })
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window" }).then((tabs) =>
      tabs.length ? tabs[0].focus().then((tab) => tab.navigate("/loans")) : self.clients.openWindow("/loans")
    )
  );
});
