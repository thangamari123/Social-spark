import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCircle2,
  LoaderCircle,
  Send,
  ShieldCheck,
  Smartphone,
  Volume2,
} from "lucide-react";
import { fetchPushStatus } from "../../services/cmsApi";
import { cn } from "../../utils/cn";
import { useAdminNotifications } from "../components/AdminNotificationsContext";
import { useToast } from "../components/ToastContext";

export default function AdminNotifications() {
  const { showToast } = useToast();
  const {
    notifSettings,
    permission,
    pushSubscribed,
    sseConnected,
    saveSettings,
    enableDesktopNotifications,
    enablePushNotifications,
    disablePushNotifications,
    sendTest,
  } = useAdminNotifications();

  const [serverPushCount, setServerPushCount] = useState(0);
  const [busyPush, setBusyPush] = useState(false);
  const [busyTest, setBusyTest] = useState(false);

  const supportsNotifications = typeof window !== "undefined" && "Notification" in window;
  const supportsPush =
    typeof window !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

  useEffect(() => {
    fetchPushStatus()
      .then((res) => setServerPushCount(res.subscriptionCount || 0))
      .catch(() => {});
  }, [pushSubscribed]);

  const handleToggleDesktop = async () => {
    if (!notifSettings.desktopEnabled) {
      if (permission !== "granted") {
        await enableDesktopNotifications();
        return;
      }
      await saveSettings({ desktopEnabled: true });
      showToast({ title: "Desktop alerts on", message: "Desktop notifications enabled." });
    } else {
      await saveSettings({ desktopEnabled: false });
      showToast({ title: "Desktop alerts off", message: "In-panel bell notifications remain active." });
    }
  };

  const handleTogglePush = async () => {
    setBusyPush(true);
    try {
      if (pushSubscribed && notifSettings.pushEnabled) {
        await disablePushNotifications();
      } else {
        await enablePushNotifications();
      }
    } finally {
      setBusyPush(false);
    }
  };

  const handleTogglePref = async (key) => {
    try {
      await saveSettings({ [key]: !notifSettings[key] });
      showToast({ title: "Preference saved", message: "Notification settings updated." });
    } catch (err) {
      showToast({ type: "error", title: "Failed", message: err.message });
    }
  };

  const handleSendTest = async () => {
    setBusyTest(true);
    try {
      await sendTest();
    } finally {
      setBusyTest(false);
    }
  };

  const permissionBadge = {
    granted: { label: "Granted", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    denied: { label: "Blocked / Denied", cls: "bg-red-50 text-red-700 border-red-200" },
    default: { label: "Not Requested", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    unsupported: { label: "Unsupported Browser", cls: "bg-zinc-100 text-zinc-600 border-zinc-200" },
  }[permission] || { label: String(permission), cls: "bg-mist text-ink border-line" };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Notification Settings</h1>
          <p className="mt-1 text-sm text-muted">
            Configure real-time in-panel alerts, browser desktop notifications, and background Web Push notifications.
          </p>
        </div>

        <button
          type="button"
          disabled={busyTest}
          onClick={handleSendTest}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark-dark disabled:opacity-60"
        >
          {busyTest ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
          Test Notification
        </button>
      </div>

      {/* Status overview */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-line bg-paper p-5 shadow-soft">
          <p className="font-sub text-xs font-semibold tracking-wider text-muted uppercase">Real-Time SSE Stream</p>
          <div className="mt-3 flex items-center gap-2">
            <span className={cn("size-2.5 rounded-full", sseConnected ? "bg-emerald-500" : "bg-amber-500")} />
            <span className="font-display text-lg font-semibold text-ink">
              {sseConnected ? "Connected" : "Reconnecting"}
            </span>
          </div>
          <p className="mt-1 text-xs text-muted">Instant bell & dashboard updates without page refresh.</p>
        </div>

        <div className="rounded-3xl border border-line bg-paper p-5 shadow-soft">
          <p className="font-sub text-xs font-semibold tracking-wider text-muted uppercase">Browser Permission</p>
          <div className="mt-3">
            <span
              className={cn(
                "inline-flex rounded-full border px-3 py-1 font-sub text-xs font-semibold",
                permissionBadge.cls,
              )}
            >
              {permissionBadge.label}
            </span>
          </div>
          <p className="mt-2 text-xs text-muted">Requested only when you explicitly click Enable.</p>
        </div>

        <div className="rounded-3xl border border-line bg-paper p-5 shadow-soft">
          <p className="font-sub text-xs font-semibold tracking-wider text-muted uppercase">Background Web Push</p>
          <div className="mt-3 flex items-center gap-2">
            <span
              className={cn(
                "inline-flex rounded-full border px-3 py-1 font-sub text-xs font-semibold",
                pushSubscribed && notifSettings.pushEnabled
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-line bg-mist text-muted",
              )}
            >
              {pushSubscribed && notifSettings.pushEnabled ? "Subscribed" : "Inactive"}
            </span>
            <span className="text-xs text-muted">{serverPushCount} device(s) saved</span>
          </div>
          <p className="mt-2 text-xs text-muted">Requires HTTPS in production (works on localhost).</p>
        </div>
      </div>

      {permission === "denied" && (
        <div className="flex items-start gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-semibold">Browser notification permission is blocked</p>
            <p className="mt-1 text-xs leading-relaxed">
              In-panel real-time notifications and the notification bell continue working normally. To re-enable OS/browser
              popups, allow notifications for this site in your browser&apos;s site settings and reload.
            </p>
          </div>
        </div>
      )}

      {/* Desktop Notifications Card */}
      <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mist text-spark">
              <BellRing className="size-6" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Desktop Notifications</h2>
              <p className="mt-1 max-w-xl text-sm text-muted">
                Show a browser alert titled &ldquo;New Website Lead&rdquo; with customer name and service while the Admin
                Panel is open. Clicking it focuses and opens the lead.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {supportsNotifications && permission !== "granted" && (
              <button
                type="button"
                onClick={enableDesktopNotifications}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white transition-colors hover:bg-spark-dark"
              >
                <ShieldCheck className="size-4" />
                Enable Notifications
              </button>
            )}
            <button
              type="button"
              disabled={!supportsNotifications}
              onClick={handleToggleDesktop}
              className={cn(
                "inline-flex h-11 items-center gap-2 rounded-full border px-5 font-sub text-sm font-semibold transition-colors disabled:opacity-50",
                notifSettings.desktopEnabled && permission === "granted"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-line bg-mist text-ink hover:border-ink",
              )}
            >
              {notifSettings.desktopEnabled && permission === "granted" ? (
                <>
                  <CheckCircle2 className="size-4" /> Enabled
                </>
              ) : (
                "Turn On"
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Background Web Push Card */}
      <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mist text-spark">
              <Smartphone className="size-6" />
            </span>
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Background Web Push Notifications
              </h2>
              <p className="mt-1 max-w-xl text-sm text-muted">
                Receive push notifications via Service Worker (<code className="rounded bg-mist px-1">/sw.js</code>) even
                when the Admin Panel tab is closed. VAPID private keys remain strictly on the server.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!supportsPush || busyPush}
            onClick={handleTogglePush}
            className={cn(
              "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 font-sub text-sm font-semibold transition-colors disabled:opacity-50",
              pushSubscribed && notifSettings.pushEnabled
                ? "border border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                : "bg-ink text-white hover:bg-spark",
            )}
          >
            {busyPush && <LoaderCircle className="size-4 animate-spin" />}
            {pushSubscribed && notifSettings.pushEnabled ? "Disable Push Notifications" : "Enable Push Notifications"}
          </button>
        </div>
      </section>

      {/* General Preferences */}
      <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-7">
        <h2 className="font-display text-lg font-semibold text-ink">Alert Preferences</h2>
        <div className="mt-4 divide-y divide-line">
          <label className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
            <span className="flex items-center gap-3">
              <Bell className="size-5 text-spark" />
              <span>
                <span className="block font-sub text-sm font-semibold text-ink">Notify on New Lead</span>
                <span className="block text-xs text-muted">Trigger real-time toast & desktop alerts when forms arrive.</span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={notifSettings.notifyOnNewLead !== false}
              onChange={() => handleTogglePref("notifyOnNewLead")}
              className="size-5 accent-spark"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 py-3.5">
            <span className="flex items-center gap-3">
              <Volume2 className="size-5 text-spark" />
              <span>
                <span className="block font-sub text-sm font-semibold text-ink">Notification Sound</span>
                <span className="block text-xs text-muted">Play a subtle chime in the Admin Panel on new leads.</span>
              </span>
            </span>
            <input
              type="checkbox"
              checked={notifSettings.soundEnabled !== false}
              onChange={() => handleTogglePref("soundEnabled")}
              className="size-5 accent-spark"
            />
          </label>
        </div>
      </section>
    </div>
  );
}
