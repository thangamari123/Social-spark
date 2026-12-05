/* Social Spark Firebase Cloud Messaging Service Worker */
/* global firebase */

importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/11.10.0/firebase-messaging-compat.js");

(function initFcmSw() {
  try {
    const params = new URLSearchParams(self.location.search);
    const config = {
      apiKey: params.get("apiKey") || "",
      authDomain: params.get("authDomain") || "",
      projectId: params.get("projectId") || "",
      storageBucket: params.get("storageBucket") || "",
      messagingSenderId: params.get("messagingSenderId") || "",
      appId: params.get("appId") || "",
    };

    if (!config.apiKey || !config.projectId || !config.messagingSenderId || !config.appId) {
      return;
    }

    if (!firebase.apps.length) {
      firebase.initializeApp(config);
    }

    const messaging = firebase.messaging();
    messaging.onBackgroundMessage((payload) => {
      const title = payload.notification?.title || payload.data?.title || "New Website Lead";
      const body = payload.notification?.body || payload.data?.body || "A visitor submitted an enquiry on Social Spark.";
      const leadId = payload.data?.leadId || "";
      const url = payload.data?.url || (leadId ? `/admin/leads?leadId=${encodeURIComponent(leadId)}` : "/admin/leads");

      self.registration.showNotification(title, {
        body,
        icon: "/favicon.svg",
        badge: "/favicon.svg",
        tag: leadId ? `lead-${leadId}` : "social-spark-lead",
        renotify: true,
        data: { url, leadId },
      });
    });
  } catch {
    // Ignore SW init errors if config query parameters are omitted
  }
})();

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || "/admin/leads";

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if ("focus" in client) {
          client.focus();
          if ("navigate" in client) {
            return client.navigate(targetUrl);
          }
          return client;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    }),
  );
});
