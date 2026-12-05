import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Bell,
  BellRing,
  Briefcase,
  CheckCheck,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareQuote,
  Settings,
  ShieldCheck,
  X,
} from "lucide-react";
import useDocumentTitle from "../../hooks/useDocumentTitle";
import { cn } from "../../utils/cn";
import { useAdminAuth } from "./AdminAuthContext";
import { ToastProvider } from "./ToastContext";
import { AdminNotificationsProvider, useAdminNotifications } from "./AdminNotificationsContext";

const adminNav = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/leads", label: "Leads", icon: Inbox, showBadge: true },
  { to: "/admin/services", label: "Services Management", icon: Briefcase },
  { to: "/admin/work", label: "Our Work Management", icon: FolderKanban },
  { to: "/admin/testimonials", label: "Testimonials Management", icon: MessageSquareQuote },
  { to: "/admin/notifications", label: "Notification Settings", icon: BellRing },
  { to: "/admin/settings", label: "Website Settings", icon: Settings },
];

function formatRelativeTime(iso) {
  if (!iso) return "";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "Just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" }).format(new Date(iso));
}

function SidebarContent({ onNavigate }) {
  const { unreadCount, sseConnected } = useAdminNotifications();
  const { user, adminProfile, signOut } = useAdminAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    onNavigate?.();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="flex h-full flex-col bg-ink px-4 py-5 text-white">
      <div className="flex items-center justify-between gap-2 px-2">
        <Link to="/" className="inline-flex items-center gap-2.5">
          <img
            src="/logos/social-spark-light.webp"
            alt="Social Spark"
            width={782}
            height={263}
            className="h-9 w-auto object-contain"
          />
        </Link>
      </div>

      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs text-white/75">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 font-sub font-semibold text-emerald-400">
            <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0" />
            Admin Verified
          </span>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-white/65">
            <span className={cn("size-2 rounded-full", sseConnected ? "bg-emerald-400" : "bg-amber-400")} />
            {sseConnected ? "Live" : "Syncing"}
          </span>
        </div>
        <p className="mt-1 truncate font-medium text-white/85" title={user?.email || ""}>
          {adminProfile?.displayName || user?.email || "Administrator"}
        </p>
        {adminProfile?.displayName && user?.email && (
          <p className="truncate text-[11px] text-white/50">{user.email}</p>
        )}
      </div>

      <nav aria-label="Admin navigation" className="mt-5 flex-1 space-y-1 overflow-y-auto">
        {adminNav.map(({ to, label, icon: Icon, end, showBadge }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex min-h-11 items-center gap-3 rounded-xl px-3.5 font-sub text-sm font-medium transition-colors",
                isActive ? "bg-spark text-white shadow-soft" : "text-white/70 hover:bg-white/[0.06] hover:text-white",
              )
            }
          >
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            <span className="flex-1 truncate">{label}</span>
            {showBadge && unreadCount > 0 && (
              <span className="rounded-full bg-white/15 px-2 py-0.5 font-sub text-[11px] font-bold text-white tabular-nums">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-5 space-y-2 border-t border-white/10 pt-4">
        <Link
          to="/"
          className="flex min-h-11 items-center justify-between rounded-xl border border-white/15 px-3.5 font-sub text-sm font-medium text-white transition-colors hover:border-spark-2 hover:bg-white/[0.06]"
        >
          <span>View Public Site</span>
          <ArrowUpRight aria-hidden="true" className="size-4 text-spark-2" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex min-h-11 w-full items-center justify-between rounded-xl border border-white/10 px-3.5 font-sub text-sm font-medium text-white/75 transition-colors hover:border-red-400/40 hover:bg-red-500/10 hover:text-red-300"
        >
          <span>Sign Out</span>
          <LogOut aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>
  );
}

function NotificationBell() {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllRead } = useAdminNotifications();
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      await markAsRead(item.id);
    }
    setOpen(false);
    navigate(`/admin/leads?leadId=${encodeURIComponent(item.leadId)}`);
  };

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
        className="relative grid size-10 place-items-center rounded-xl border border-line bg-paper text-ink transition-colors hover:border-spark hover:text-spark"
      >
        <Bell className="size-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-spark px-1 font-sub text-[10px] leading-5 font-bold text-white tabular-nums shadow-soft">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Lead notifications"
          className="fixed inset-x-3 top-18 z-50 overflow-hidden rounded-3xl border border-line bg-paper shadow-lift sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-96"
        >
          <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3.5">
            <div>
              <p className="font-display text-sm font-semibold text-ink">Notifications</p>
              <p className="text-xs text-muted">
                {unreadCount > 0 ? `${unreadCount} unread lead alert${unreadCount > 1 ? "s" : ""}` : "All caught up"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 rounded-full bg-mist px-3 py-1.5 font-sub text-xs font-semibold text-ink transition-colors hover:bg-spark hover:text-white"
                >
                  <CheckCheck className="size-3.5" />
                  Mark all read
                </button>
              )}
              <Link
                to="/admin/notifications"
                onClick={() => setOpen(false)}
                aria-label="Notification settings"
                className="grid size-8 place-items-center rounded-full text-muted hover:bg-mist hover:text-ink"
              >
                <Settings className="size-4" />
              </Link>
            </div>
          </div>

          <div className="max-h-[65vh] overflow-y-auto divide-y divide-line">
            {notifications.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <Bell className="mx-auto size-8 text-muted/50" />
                <p className="mt-2 text-sm font-medium text-ink">No lead notifications yet</p>
                <p className="mt-1 text-xs text-muted">
                  New contact form enquiries will appear here in real time.
                </p>
              </div>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNotificationClick(item)}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-mist/80",
                    !item.isRead && "bg-spark/[0.04]",
                  )}
                >
                  <span
                    className={cn(
                      "mt-1.5 size-2.5 shrink-0 rounded-full",
                      item.isRead ? "bg-line" : "bg-spark",
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-sub text-sm font-semibold text-ink">{item.customerName}</p>
                      <span className="shrink-0 text-[11px] text-muted">{formatRelativeTime(item.createdAt)}</span>
                    </div>
                    <p className="mt-0.5 truncate text-xs font-medium text-spark">{item.requestedService}</p>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted">{item.message}</p>
                  </div>
                </button>
              ))
            )}
          </div>

          <div className="border-t border-line bg-mist/40 px-4 py-2.5 text-center">
            <Link
              to="/admin/leads"
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1 font-sub text-xs font-semibold text-ink hover:text-spark"
            >
              View all leads in Lead Management
              <ArrowUpRight className="size-3.5" />
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminShell() {
  useDocumentTitle("Admin Panel | Social Spark CMS");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { signOut } = useAdminAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-mist text-body">
      <aside className="hidden w-68 shrink-0 border-r border-line lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/60 backdrop-blur-xs"
            aria-hidden="true"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[85vw] shadow-lift">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close admin menu"
              className="absolute top-4 right-3 z-20 grid size-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="size-4" />
            </button>
            <SidebarContent onNavigate={() => setDrawerOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-paper/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin navigation"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-paper text-ink hover:bg-mist lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate font-display text-base font-semibold text-ink sm:text-lg">Social Spark CMS</p>
              <p className="hidden truncate text-xs text-muted sm:block">
                Leads, real-time alerts, services, portfolio & settings
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <NotificationBell />
            <Link
              to="/admin/leads"
              className="hidden rounded-full border border-line px-3.5 py-1.5 font-sub text-xs font-semibold text-ink transition-colors hover:bg-mist md:inline-flex"
            >
              Leads
            </Link>
            <Link
              to="/"
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-3.5 font-sub text-xs font-semibold text-white transition-colors hover:bg-spark sm:px-4"
            >
              <span className="hidden sm:inline">Public Site</span>
              <span className="sm:hidden">Site</span>
              <ArrowUpRight className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="Sign out"
              title="Sign out"
              className="grid size-10 place-items-center rounded-xl border border-line bg-paper text-ink transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  return (
    <ToastProvider>
      <AdminNotificationsProvider>
        <AdminShell />
      </AdminNotificationsProvider>
    </ToastProvider>
  );
}
