import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  Briefcase,
  Clock,
  FolderKanban,
  Inbox,
  LoaderCircle,
  MessageSquareQuote,
  Plus,
  Settings,
} from "lucide-react";
import { fetchDashboard } from "../../services/cmsApi";
import { cn } from "../../utils/cn";
import { useAdminNotifications } from "../components/AdminNotificationsContext";

function formatTimestamp(iso) {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

const typeLabel = {
  service: "Service",
  project: "Project",
  testimonial: "Testimonial",
};

const LEAD_BADGE = {
  New: "bg-spark/12 text-spark",
  Contacted: "bg-sky-50 text-sky-700",
  Interested: "bg-amber-50 text-amber-700",
  Converted: "bg-emerald-50 text-emerald-700",
  "Not Interested": "bg-zinc-100 text-zinc-600",
};

export default function AdminDashboard() {
  const { lastLeadEvent } = useAdminNotifications();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(() => {
    fetchDashboard()
      .then((res) => {
        setData(res);
      })
      .catch((err) => {
        setError(err.message || "Could not load dashboard metrics.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Refresh immediately when real-time lead events arrive
  useEffect(() => {
    if (lastLeadEvent) load();
  }, [lastLeadEvent, load]);

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <LoaderCircle className="size-8 animate-spin text-spark" />
      </div>
    );
  }

  if (error) {
    return <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">{error}</div>;
  }

  const leadStats = [
    { label: "Total Leads", value: data?.leadCounts?.total ?? 0 },
    { label: "New Leads", value: data?.leadCounts?.newCount ?? 0, accent: true },
    { label: "Contacted Leads", value: data?.leadCounts?.contactedCount ?? 0 },
    { label: "Converted Leads", value: data?.leadCounts?.convertedCount ?? 0 },
    { label: "Today's Leads", value: data?.leadCounts?.todayCount ?? 0 },
  ];

  const cards = [
    {
      label: "Total Services",
      total: data?.counts?.services?.total ?? 0,
      active: data?.counts?.services?.active ?? 0,
      icon: Briefcase,
      to: "/admin/services",
      cta: "Manage services",
    },
    {
      label: "Total Projects",
      total: data?.counts?.projects?.total ?? 0,
      active: data?.counts?.projects?.active ?? 0,
      icon: FolderKanban,
      to: "/admin/work",
      cta: "Manage portfolio",
    },
    {
      label: "Total Testimonials",
      total: data?.counts?.testimonials?.total ?? 0,
      active: data?.counts?.testimonials?.active ?? 0,
      icon: MessageSquareQuote,
      to: "/admin/testimonials",
      cta: "Manage testimonials",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-muted">
            Live overview of website enquiries, services, portfolio projects, and testimonials.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/leads"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-spark px-4 font-sub text-xs font-semibold text-white transition-colors hover:bg-spark-dark sm:text-sm"
          >
            <Inbox className="size-4" /> View Leads
          </Link>
          <Link
            to="/admin/services?new=1"
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-ink px-4 font-sub text-xs font-semibold text-white transition-colors hover:bg-spark sm:text-sm"
          >
            <Plus className="size-4" /> Add Service
          </Link>
          <Link
            to="/admin/work?new=1"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-paper px-4 font-sub text-xs font-semibold text-ink transition-colors hover:border-ink sm:text-sm"
          >
            <Plus className="size-4" /> Add Project
          </Link>
          <Link
            to="/admin/testimonials?new=1"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-paper px-4 font-sub text-xs font-semibold text-ink transition-colors hover:border-ink sm:text-sm"
          >
            <Plus className="size-4" /> Add Testimonial
          </Link>
          <Link
            to="/admin/settings"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-paper px-4 font-sub text-xs font-semibold text-ink transition-colors hover:border-ink sm:text-sm"
          >
            <Settings className="size-4" /> Settings
          </Link>
        </div>
      </div>

      {/* Lead Statistics */}
      <section aria-labelledby="lead-stats-heading">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="lead-stats-heading" className="font-sub text-xs font-semibold tracking-[0.14em] text-muted uppercase">
            Lead Statistics
          </h2>
          <Link to="/admin/leads" className="inline-flex items-center gap-1 font-sub text-xs font-semibold text-spark hover:underline">
            Manage all leads <ArrowRight className="size-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {leadStats.map((stat) => (
            <Link
              key={stat.label}
              to="/admin/leads"
              className={cn(
                "rounded-3xl border p-5 shadow-soft transition-transform hover:-translate-y-0.5",
                stat.accent ? "border-ink bg-ink text-white" : "border-line bg-paper text-ink",
              )}
            >
              <p className={cn("font-sub text-xs font-semibold tracking-wider uppercase", stat.accent ? "text-spark-2" : "text-muted")}>
                {stat.label}
              </p>
              <p className="mt-3 font-display text-3xl font-semibold tabular-nums">{stat.value}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Content Stat cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {cards.map(({ label, total, active, icon: Icon, to, cta }) => (
          <Link
            key={label}
            to={to}
            className="group rounded-3xl border border-line bg-paper p-6 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-spark/40 hover:shadow-glow"
          >
            <div className="flex items-center justify-between">
              <span className="font-sub text-xs font-semibold tracking-[0.14em] text-muted uppercase">{label}</span>
              <span className="grid size-10 place-items-center rounded-2xl bg-mist text-ink transition-colors group-hover:bg-spark group-hover:text-white">
                <Icon className="size-5" />
              </span>
            </div>
            <p className="mt-4 font-display text-4xl font-semibold text-ink tabular-nums">{total}</p>
            <div className="mt-3 flex items-center justify-between text-sm">
              <span className="text-muted">
                <span className="font-semibold text-ink">{active}</span> active on site
              </span>
              <span className="inline-flex items-center gap-1 font-sub font-semibold text-spark">
                {cta}
                <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Leads + Recently Updated Content */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
            <h2 className="font-display text-lg font-semibold text-ink">Recent Leads</h2>
            <Link to="/admin/leads" className="font-sub text-xs font-semibold text-spark hover:underline">
              View all
            </Link>
          </div>

          {!data?.recentLeads?.length ? (
            <div className="py-10 text-center">
              <Inbox className="mx-auto size-8 text-muted/50" />
              <p className="mt-2 text-sm text-muted">No website enquiries received yet.</p>
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {data.recentLeads.map((lead) => (
                <li key={lead.id}>
                  <Link
                    to={`/admin/leads?leadId=${encodeURIComponent(lead.id)}`}
                    className="flex items-center justify-between gap-3 py-3.5 transition-colors hover:bg-mist/40"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-semibold text-ink">{lead.name}</p>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 font-sub text-[11px] font-semibold",
                            LEAD_BADGE[lead.status] || LEAD_BADGE.New,
                          )}
                        >
                          {lead.status}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-spark">{lead.service}</p>
                    </div>
                    <span className="shrink-0 text-xs text-muted">{formatTimestamp(lead.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
            <h2 className="font-display text-lg font-semibold text-ink">Recently Updated Content</h2>
            <Clock className="size-4 text-muted" />
          </div>

          {!data?.recentItems?.length ? (
            <p className="py-10 text-center text-sm text-muted">No content records yet.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.recentItems.map((item) => (
                <li key={`${item.type}-${item.id}`} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-mist px-2.5 py-0.5 font-sub text-[11px] font-semibold text-ink uppercase">
                        {typeLabel[item.type] || item.type}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 font-sub text-[11px] font-semibold",
                          item.enabled ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
                        )}
                      >
                        {item.enabled ? "Active" : "Disabled"}
                      </span>
                    </div>
                    <p className="mt-1 truncate font-medium text-ink">{item.title}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">{formatTimestamp(item.updatedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
