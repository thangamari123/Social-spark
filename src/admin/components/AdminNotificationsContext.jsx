import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  fetchAdminNotifications,
  fetchNotificationSettings,
  fetchVapidPublicKey,
  markAllNotificationsRead,
  markNotificationRead,
  sendTestNotification as apiSendTestNotification,
  subscribeWebPush,
  unsubscribeWebPush,
  updateNotificationSettings,
} from "../../services/cmsApi";
import { isFirebaseConfigured } from "../../firebase/config";
import { getAdminIdToken } from "../../firebase/auth";
import {
  removeAdminFcmToken,
  saveAdminFcmToken,
  subscribeFirestoreLeads,
  subscribeFirestoreNotifications,
} from "../../firebase/firestore";
import { isFcmSupported, requestFcmToken, subscribeForegroundFcmMessages } from "../../firebase/messaging";
import { useAdminAuth } from "./AdminAuthContext";
import { useToast } from "./ToastContext";

const AdminNotificationsContext = createContext(null);

function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = window.atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) {
    output[i] = raw.charCodeAt(i);
  }
  return output;
}

function playNotificationChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // ignore autoplay restriction
  }
}

export function AdminNotificationsProvider({ children }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { status: authStatus, user } = useAdminAuth();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifSettings, setNotifSettings] = useState({
    desktopEnabled: false,
    pushEnabled: false,
    soundEnabled: true,
    notifyOnNewLead: true,
  });
  const [permission, setPermission] = useState(() =>
    typeof window !== "undefined" && "Notification" in window ? Notification.permission : "unsupported",
  );
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [sseConnected, setSseConnected] = useState(false);
  const [lastLeadEvent, setLastLeadEvent] = useState(null);

  const settingsRef = useRef(notifSettings);
  settingsRef.current = notifSettings;

  const refreshNotifications = useCallback(async () => {
    try {
      const [notifRes, settingsRes] = await Promise.all([
        fetchAdminNotifications(),
        fetchNotificationSettings(),
      ]);
      setNotifications(notifRes.items || []);
      setUnreadCount(notifRes.unreadCount || 0);
      if (settingsRes.settings) setNotifSettings(settingsRes.settings);
    } catch {
      // handled gracefully
    }
  }, []);

  const checkExistingPushSubscription = useCallback(async () => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      return;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      if (!reg) {
        setPushSubscribed(false);
        return;
      }
      const sub = await reg.pushManager.getSubscription();
      setPushSubscribed(Boolean(sub));
    } catch {
      setPushSubscribed(false);
    }
  }, []);

  useEffect(() => {
    refreshNotifications();
    checkExistingPushSubscription();
  }, [refreshNotifications, checkExistingPushSubscription]);

  const showDesktopNotification = useCallback(
    (title, body, leadId) => {
      if (typeof window === "undefined" || !("Notification" in window)) return;
      if (Notification.permission !== "granted") return;

      try {
        const notif = new Notification(title, {
          body,
          icon: "/favicon.svg",
          tag: leadId ? `lead-${leadId}` : "social-spark-notification",
        });
        notif.onclick = () => {
          window.focus();
          navigate(leadId ? `/admin/leads?leadId=${encodeURIComponent(leadId)}` : "/admin/leads");
          notif.close();
        };
      } catch {
        // Fallback to SW notification if page constructor is restricted (e.g. some mobile browsers)
        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.ready
            .then((reg) =>
              reg.showNotification(title, {
                body,
                icon: "/favicon.svg",
                data: { url: leadId ? `/admin/leads?leadId=${encodeURIComponent(leadId)}` : "/admin/leads", leadId },
              }),
            )
            .catch(() => {});
        }
      }
    },
    [navigate],
  );

  // Real-time listener: Firestore onSnapshot when Firebase is configured, authenticated SSE otherwise
  useEffect(() => {
    if (authStatus !== "authenticated") return undefined;

    if (isFirebaseConfigured) {
      let initialLeadsLoaded = false;
      const unsubNotifs = subscribeFirestoreNotifications(
        ({ items, unreadCount: nextUnread }) => {
          setNotifications(items);
          setUnreadCount(nextUnread);
          setSseConnected(true);
        },
        () => setSseConnected(false),
      );

      const unsubLeads = subscribeFirestoreLeads(
        ({ snapshot, counts }) => {
          setSseConnected(true);
          if (!initialLeadsLoaded) {
            initialLeadsLoaded = true;
            return;
          }
          for (const change of snapshot.docChanges()) {
            if (change.type === "added") {
              const data = change.doc.data() || {};
              const leadId = data.leadId || change.doc.id;
              const customerName = data.customerName || "Visitor";
              const requestedService = data.service || "a service";
              setLastLeadEvent({
                type: "new-lead",
                lead: { id: leadId, name: customerName, service: requestedService },
                leadCounts: counts,
                receivedAt: Date.now(),
              });
              const current = settingsRef.current;
              if (current.notifyOnNewLead !== false) {
                showToast({
                  title: "New Website Lead",
                  message: `${customerName} requested ${requestedService}`,
                });
                if (current.soundEnabled) playNotificationChime();
                if (current.desktopEnabled && Notification.permission === "granted") {
                  showDesktopNotification("New Website Lead", `${customerName} — ${requestedService}`, leadId);
                }
              }
            } else if (change.type === "modified" || change.type === "removed") {
              setLastLeadEvent({ type: "lead-updated", leadCounts: counts, receivedAt: Date.now() });
            }
          }
        },
        () => setSseConnected(false),
      );

      let unsubFcm = () => {};
      subscribeForegroundFcmMessages((payload) => {
        const title = payload?.notification?.title || "New Website Lead";
        const body = payload?.notification?.body || "A visitor submitted an enquiry.";
        showToast({ title, message: body });
        if (settingsRef.current.soundEnabled) playNotificationChime();
      }).then((fn) => {
        if (typeof fn === "function") unsubFcm = fn;
      });

      return () => {
        unsubNotifs();
        unsubLeads();
        unsubFcm();
        setSseConnected(false);
      };
    }

    let source = null;
    let cancelled = false;
    getAdminIdToken().then((token) => {
      if (cancelled || !token) return;
      source = new EventSource(`/api/admin/events?token=${encodeURIComponent(token)}`);
      source.addEventListener("connected", () => setSseConnected(true));
      source.addEventListener("new-lead", (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload.notification) {
            setNotifications((prev) => [payload.notification, ...prev.filter((n) => n.id !== payload.notification.id)]);
          }
          if (typeof payload.unreadCount === "number") {
            setUnreadCount(payload.unreadCount);
          }
          setLastLeadEvent({ type: "new-lead", ...payload, receivedAt: Date.now() });

          const current = settingsRef.current;
          if (current.notifyOnNewLead !== false) {
            showToast({
              title: "New Website Lead",
              message: `${payload.lead?.name || "Visitor"} requested ${payload.lead?.service || "a service"}`,
            });
            if (current.soundEnabled) playNotificationChime();
            if (current.desktopEnabled && Notification.permission === "granted") {
              showDesktopNotification(
                "New Website Lead",
                `${payload.lead?.name || "Visitor"} — ${payload.lead?.service || "Enquiry"}`,
                payload.lead?.id,
              );
            }
          }
        } catch {
          // ignore malformed event
        }
      });
      source.addEventListener("lead-updated", (event) => {
        try {
          const payload = JSON.parse(event.data);
          setLastLeadEvent({ type: "lead-updated", ...payload, receivedAt: Date.now() });
        } catch {}
      });
      source.addEventListener("lead-deleted", (event) => {
        try {
          const payload = JSON.parse(event.data);
          setNotifications((prev) => prev.filter((n) => n.leadId !== payload.id));
          if (typeof payload.unreadCount === "number") setUnreadCount(payload.unreadCount);
          setLastLeadEvent({ type: "lead-deleted", ...payload, receivedAt: Date.now() });
        } catch {}
      });
      source.addEventListener("notifications-read", () => refreshNotifications());
      source.addEventListener("test-notification", (event) => {
        try {
          const payload = JSON.parse(event.data);
          showToast({ title: payload.title, message: payload.body });
          if (settingsRef.current.soundEnabled) playNotificationChime();
          if (settingsRef.current.desktopEnabled && Notification.permission === "granted") {
            showDesktopNotification(payload.title, payload.body, "");
          }
        } catch {}
      });
      source.onerror = () => setSseConnected(false);
    });

    return () => {
      cancelled = true;
      source?.close();
      setSseConnected(false);
    };
  }, [authStatus, refreshNotifications, showDesktopNotification, showToast]);

  const markAsRead = useCallback(async (id) => {
    try {
      const res = await markNotificationRead(id);
      setNotifications(res.items || []);
      setUnreadCount(res.unreadCount || 0);
    } catch {
      // ignore
    }
  }, []);

  const markAllRead = useCallback(async () => {
    try {
      const res = await markAllNotificationsRead();
      setNotifications(res.items || []);
      setUnreadCount(res.unreadCount || 0);
      showToast({ title: "Notifications cleared", message: "All notifications marked as read." });
    } catch (err) {
      showToast({ type: "error", title: "Failed", message: err.message });
    }
  }, [showToast]);

  const saveSettings = useCallback(
    async (partial) => {
      const res = await updateNotificationSettings(partial);
      if (res.settings) setNotifSettings(res.settings);
      return res.settings;
    },
    [],
  );

  // Only requests browser permission on explicit button click
  const enableDesktopNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      showToast({
        type: "error",
        title: "Not supported",
        message: "This browser does not support desktop notifications. In-panel notifications remain active.",
      });
      return "unsupported";
    }

    const result = await Notification.requestPermission();
    setPermission(result);

    if (result === "granted") {
      await saveSettings({ desktopEnabled: true });
      showToast({ title: "Desktop notifications enabled", message: "You will be alerted when new leads arrive." });
    } else if (result === "denied") {
      await saveSettings({ desktopEnabled: false });
      showToast({
        type: "error",
        title: "Permission denied",
        message: "Browser permission was denied. In-panel notifications will continue working.",
      });
    }
    return result;
  }, [saveSettings, showToast]);

  const enablePushNotifications = useCallback(async () => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      showToast({
        type: "error",
        title: "Push unavailable",
        message: "This browser does not support Web Push notifications.",
      });
      return false;
    }

    let perm = Notification.permission;
    if (perm !== "granted") {
      perm = await Notification.requestPermission();
      setPermission(perm);
    }
    if (perm !== "granted") {
      showToast({
        type: "error",
        title: "Permission required",
        message: "Grant notification permission to receive background push alerts.",
      });
      return false;
    }

    try {
      if (isFirebaseConfigured && (await isFcmSupported())) {
        try {
          const fcmToken = await requestFcmToken();
          await saveAdminFcmToken(fcmToken, user?.uid);
          localStorage.setItem("socialspark_fcm_token", fcmToken);
          setPushSubscribed(true);
          await saveSettings({ pushEnabled: true });
          showToast({
            title: "FCM Push active",
            message: "Background notifications enabled via Firebase Cloud Messaging.",
          });
          return true;
        } catch {
          // Fall back to standard VAPID Web Push if VITE_FIREBASE_VAPID_KEY is not configured
        }
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;

      const { publicKey } = await fetchVapidPublicKey();
      let sub = await registration.pushManager.getSubscription();
      if (!sub) {
        sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const jsonSub = sub.toJSON();
      await subscribeWebPush({ endpoint: jsonSub.endpoint, keys: jsonSub.keys });
      setPushSubscribed(true);
      await saveSettings({ pushEnabled: true });
      showToast({
        title: "Push notifications active",
        message: "Background notifications enabled even when Admin Panel is closed.",
      });
      return true;
    } catch (err) {
      showToast({
        type: "error",
        title: "Push setup failed",
        message: err.message || "Could not register push subscription (HTTPS required outside localhost).",
      });
      return false;
    }
  }, [saveSettings, showToast, user?.uid]);

  const disablePushNotifications = useCallback(async () => {
    try {
      const storedFcm = localStorage.getItem("socialspark_fcm_token");
      if (storedFcm && isFirebaseConfigured) {
        await removeAdminFcmToken(storedFcm).catch(() => {});
        localStorage.removeItem("socialspark_fcm_token");
      }
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.getRegistration("/sw.js");
        const sub = await reg?.pushManager?.getSubscription();
        if (sub) {
          await unsubscribeWebPush(sub.endpoint);
          await sub.unsubscribe();
        }
      }
      setPushSubscribed(false);
      await saveSettings({ pushEnabled: false });
      showToast({ title: "Push disabled", message: "Background push notifications turned off." });
    } catch (err) {
      showToast({ type: "error", title: "Failed", message: err.message });
    }
  }, [saveSettings, showToast]);

  const sendTest = useCallback(async () => {
    try {
      const res = await apiSendTestNotification();
      showToast({
        title: "Social Spark Test Notification",
        message:
          res?.pushResult?.sent > 0
            ? `Real-time alerts active. Sent push to ${res.pushResult.sent} device(s).`
            : "Real-time & desktop notifications are active.",
      });
      if (settingsRef.current.soundEnabled) playNotificationChime();
      if (settingsRef.current.desktopEnabled && typeof Notification !== "undefined" && Notification.permission === "granted") {
        showDesktopNotification("Social Spark Test Notification", "Real-time & desktop notifications are active.", "");
      }
    } catch (err) {
      showToast({ type: "error", title: "Test failed", message: err.message });
    }
  }, [showDesktopNotification, showToast]);

  return (
    <AdminNotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        notifSettings,
        permission,
        pushSubscribed,
        sseConnected,
        lastLeadEvent,
        refreshNotifications,
        markAsRead,
        markAllRead,
        saveSettings,
        enableDesktopNotifications,
        enablePushNotifications,
        disablePushNotifications,
        sendTest,
      }}
    >
      {children}
    </AdminNotificationsContext.Provider>
  );
}

export function useAdminNotifications() {
  const ctx = useContext(AdminNotificationsContext);
  if (!ctx) throw new Error("useAdminNotifications must be used inside AdminNotificationsProvider");
  return ctx;
}
