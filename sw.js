// Reçoit les notifications, même appli fermée.
self.addEventListener("push", (e) => {
  const { titre = "ROKMO YAM", texte = "" } = e.data?.json() ?? {};
  e.waitUntil(self.registration.showNotification(titre, { body: texte, icon: "assets/icone-192.png" }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.matchAll({ type: "window" }).then((f) => f[0] ? f[0].focus() : clients.openWindow("./")));
});
