// SERVICE WORKER: a script the browser keeps running in the background,
// even when the site's tab is closed. That's what lets a push message
// show a notification at any time.

self.addEventListener("push", (event) => {
  if (!event.data) return;
  const data = event.data.json();
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/favicon.ico",
      data: { url: data.url || "/" },
    }),
  );
});

// Tapping the notification opens the quake's details page.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(event.notification.data.url));
});
