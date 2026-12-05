import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Building2,
  Calendar,
  Download,
  ExternalLink,
  FileDown,
  Inbox,
  LoaderCircle,
  Mail,
  MessageSquare,
  Phone,
  Save,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  deleteAdminLead,
  downloadLeadsCsv,
  fetchAdminLead,
  fetchAdminLeads,
  updateAdminLead,
} from "../../services/cmsApi";
import { useContent } from "../../context/ContentContext";
import { exportLeadsToPdf } from "../../utils/exportLeadsPdf";
import { cn } from "../../utils/cn";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastContext";
import { useAdminNotifications } from "../components/AdminNotificationsContext";

const STATUSES = ["New", "Contacted", "Interested", "Converted", "Not Interested"];

const STATUS_BADGE = {
  New: "bg-spark/12 text-spark border-spark/25",
  Contacted: "bg-sky-50 text-sky-700 border-sky-200",
  Interested: "bg-amber-50 text-amber-700 border-amber-200",
  Converted: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "Not Interested": "bg-zinc-100 text-zinc-600 border-zinc-200",
};

function formatDateTime(iso) {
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

export default function AdminLeads() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { services, settings } = useContent();
  const { showToast } = useToast();
  const { lastLeadEvent, refreshNotifications } = useAdminNotifications();

  const [items, setItems] = useState([]);
  const [counts, setCounts] = useState(null);
  const [servicesUsed, setServicesUsed] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exportingPdf, setExportingPdf] = useState(false);
  const exportingPdfRef = useRef(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [serviceFilter, setServiceFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("all");
  const [customDate, setCustomDate] = useState("");

  const [selectedLead, setSelectedLead] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editStatus, setEditStatus] = useState("New");
  const [editNotes, setEditNotes] = useState("");
  const [savingDetail, setSavingDetail] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const activeDateQuery = dateFilter === "custom" ? customDate : dateFilter;

  const loadLeads = useCallback(async () => {
    try {
      const res = await fetchAdminLeads({
        search,
        status: statusFilter,
        service: serviceFilter,
        date: activeDateQuery,
      });
      setItems(res.items || []);
      if (res.counts) setCounts(res.counts);
      if (res.servicesUsed) setServicesUsed(res.servicesUsed);
    } catch (err) {
      showToast({ type: "error", title: "Failed to load leads", message: err.message });
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, serviceFilter, activeDateQuery, showToast]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  // Real-time refresh when new/updated/deleted lead events arrive
  useEffect(() => {
    if (!lastLeadEvent) return;
    loadLeads();
    if (selectedLead && lastLeadEvent.lead?.id === selectedLead.id) {
      setSelectedLead(lastLeadEvent.lead);
      setEditStatus(lastLeadEvent.lead.status);
      setEditNotes(lastLeadEvent.lead.notes || "");
    }
  }, [lastLeadEvent]); // eslint-disable-line react-hooks/exhaustive-deps

  // Deep-link support from notifications: /admin/leads?leadId=LEAD-...
  const leadIdParam = searchParams.get("leadId");
  useEffect(() => {
    if (!leadIdParam) return;
    let active = true;
    setDetailLoading(true);
    fetchAdminLead(leadIdParam)
      .then((res) => {
        if (active && res.item) {
          setSelectedLead(res.item);
          setEditStatus(res.item.status);
          setEditNotes(res.item.notes || "");
        }
      })
      .catch((err) => {
        if (active) showToast({ type: "error", title: "Lead not found", message: err.message });
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
    };
  }, [leadIdParam, showToast]);

  const serviceOptions = useMemo(() => {
    const names = new Set([
      ...services.map((s) => s.title),
      ...servicesUsed,
    ]);
    return ["All", ...names];
  }, [services, servicesUsed]);

  const openLeadDetail = (lead) => {
    setSelectedLead(lead);
    setEditStatus(lead.status);
    setEditNotes(lead.notes || "");
    setSearchParams({ leadId: lead.id }, { replace: true });
  };

  const closeLeadDetail = () => {
    setSelectedLead(null);
    if (searchParams.has("leadId")) {
      setSearchParams({}, { replace: true });
    }
  };

  const handleQuickStatus = async (lead, nextStatus) => {
    try {
      const res = await updateAdminLead(lead.id, { status: nextStatus });
      setItems((prev) => prev.map((item) => (item.id === lead.id ? res.item : item)));
      if (res.leadCounts) setCounts(res.leadCounts);
      else loadLeads();
      if (selectedLead?.id === lead.id) {
        setSelectedLead(res.item);
        setEditStatus(res.item.status);
      }
      showToast({ title: "Status updated", message: `${lead.name} marked as ${nextStatus}.` });
    } catch (err) {
      showToast({ type: "error", title: "Update failed", message: err.message });
    }
  };

  const handleSaveDetail = async (event) => {
    event.preventDefault();
    if (!selectedLead) return;
    setSavingDetail(true);
    try {
      const res = await updateAdminLead(selectedLead.id, {
        status: editStatus,
        notes: editNotes,
      });
      setSelectedLead(res.item);
      setItems((prev) => prev.map((item) => (item.id === res.item.id ? res.item : item)));
      if (res.leadCounts) setCounts(res.leadCounts);
      else loadLeads();
      showToast({ title: "Lead updated", message: "Status and internal notes saved." });
    } catch (err) {
      showToast({ type: "error", title: "Save failed", message: err.message });
    } finally {
      setSavingDetail(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminLead(deleteTarget.id);
      if (selectedLead?.id === deleteTarget.id) closeLeadDetail();
      await Promise.all([loadLeads(), refreshNotifications()]);
      showToast({ title: "Lead deleted", message: `Removed enquiry from "${deleteTarget.name}".` });
      setDeleteTarget(null);
    } catch (err) {
      showToast({ type: "error", title: "Delete failed", message: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      await downloadLeadsCsv(
        {
          search,
          status: statusFilter,
          service: serviceFilter,
          date: activeDateQuery,
        },
        items,
      );
      showToast({ title: "CSV exported", message: `Downloaded ${items.length} lead${items.length === 1 ? "" : "s"}.` });
    } catch (err) {
      showToast({ type: "error", title: "CSV export failed", message: err.message });
    }
  };

  const handleExportPdf = async () => {
    if (exportingPdf || exportingPdfRef.current) return;
    if (!items.length) {
      showToast({
        type: "error",
        title: "No leads available to export.",
        message: "Adjust your filters or wait for new enquiries before exporting.",
      });
      return;
    }

    exportingPdfRef.current = true;
    setExportingPdf(true);
    try {
      // Yield a frame so the loading state renders smoothly before PDF generation.
      await new Promise((resolve) => setTimeout(resolve, 40));
      const filename = await exportLeadsToPdf({
        leads: items,
        filters: {
          search,
          status: statusFilter,
          service: serviceFilter,
          date: activeDateQuery,
        },
        companyName: settings?.name || "Social Spark",
        website: settings?.website || "www.mysocialspark.com",
        logoUrl: "/logos/social-spark.webp",
      });
      showToast({
        title: "PDF exported",
        message: `Downloaded ${filename} (${items.length} ${items.length === 1 ? "lead" : "leads"}).`,
      });
    } catch (err) {
      showToast({
        type: "error",
        title: "PDF export failed",
        message: err?.message || "Could not generate the PDF report.",
      });
    } finally {
      exportingPdfRef.current = false;
      setExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Leads Management</h1>
          <p className="mt-1 text-sm text-muted">
            Track website enquiries, update conversion status, add internal notes, and export reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={exportingPdf || loading}
            onClick={handleExportPdf}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark-dark disabled:opacity-60 sm:flex-none"
          >
            {exportingPdf ? <LoaderCircle className="size-4 animate-spin" /> : <FileDown className="size-4" />}
            {exportingPdf ? "Exporting PDF…" : "Export PDF"}
          </button>
          <button
            type="button"
            disabled={loading || !items.length}
            onClick={handleExportCsv}
            className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-ink px-5 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark disabled:opacity-60 sm:flex-none"
          >
            <Download className="size-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Quick lead count pills */}
      {counts && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: "Total", val: counts.total },
            { label: "New", val: counts.newCount },
            { label: "Contacted", val: counts.contactedCount },
            { label: "Converted", val: counts.convertedCount },
            { label: "Today", val: counts.todayCount },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-line bg-paper px-4 py-3 shadow-soft">
              <p className="font-sub text-[11px] font-semibold tracking-[0.12em] text-muted uppercase">{stat.label}</p>
              <p className="mt-1 font-display text-2xl font-semibold text-ink tabular-nums">{stat.val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Search & Filters */}
      <div className="space-y-3 rounded-3xl border border-line bg-paper p-4 shadow-soft">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, email, or service…"
              className="h-11 w-full rounded-xl border border-line bg-mist/60 pr-4 pl-10 text-sm text-ink placeholder:text-muted focus:border-spark focus:bg-paper focus:outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by lead status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by requested service"
              value={serviceFilter}
              onChange={(e) => setServiceFilter(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
            >
              {serviceOptions.map((srv) => (
                <option key={srv} value={srv}>
                  {srv === "All" ? "All Services" : srv}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="custom">Specific Date…</option>
            </select>
          </div>
        </div>

        {dateFilter === "custom" && (
          <div className="flex items-center gap-3">
            <Calendar className="size-4 text-muted" />
            <input
              type="date"
              value={customDate}
              onChange={(e) => setCustomDate(e.target.value)}
              className="h-10 rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:outline-none"
            />
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-line pt-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-sub text-xs font-medium text-muted sm:text-sm">
            Showing <span className="font-semibold text-ink tabular-nums">{items.length}</span>{" "}
            {items.length === 1 ? "lead" : "leads"}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exportingPdf || loading}
              onClick={handleExportPdf}
              className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-full border border-spark/30 bg-spark/10 px-4 font-sub text-xs font-semibold text-spark transition-colors hover:bg-spark hover:text-white disabled:opacity-60 sm:flex-none"
            >
              {exportingPdf ? <LoaderCircle className="size-3.5 animate-spin" /> : <FileDown className="size-3.5" />}
              {exportingPdf ? "Generating PDF…" : "Export Filtered PDF"}
            </button>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid min-h-60 place-items-center rounded-3xl border border-line bg-paper">
          <LoaderCircle className="size-7 animate-spin text-spark" />
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-16 text-center">
          <Inbox className="size-10 text-muted/60" />
          <h2 className="mt-4 font-display text-lg font-semibold text-ink">No matching leads</h2>
          <p className="mt-1 max-w-md text-sm text-muted">
            {search || statusFilter !== "All" || serviceFilter !== "All" || dateFilter !== "all"
              ? "No enquiries matched your active filters. Try clearing filters."
              : "When visitors submit the website contact form, their enquiries will appear here automatically in real time."}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-3xl border border-line bg-paper shadow-soft lg:block">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-mist/60 font-sub text-xs font-semibold tracking-wider text-muted uppercase">
                    <th className="px-5 py-3.5">Lead / Date</th>
                    <th className="px-5 py-3.5">Customer</th>
                    <th className="px-5 py-3.5">Service</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {items.map((lead) => (
                    <tr key={lead.id} className="transition-colors hover:bg-mist/40">
                      <td className="px-5 py-4 align-top">
                        <button
                          type="button"
                          onClick={() => openLeadDetail(lead)}
                          className="font-sub text-xs font-semibold text-spark hover:underline"
                        >
                          {lead.id}
                        </button>
                        <p className="mt-1 text-xs text-muted">{formatDateTime(lead.createdAt)}</p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <p className="font-semibold text-ink">{lead.name}</p>
                        <p className="mt-0.5 text-xs text-muted">{lead.phone}</p>
                        <p className="text-xs text-muted">{lead.email}</p>
                      </td>
                      <td className="max-w-xs px-5 py-4 align-top">
                        <p className="font-medium text-ink">{lead.service}</p>
                        <p className="mt-1 line-clamp-1 text-xs text-muted">{lead.details}</p>
                      </td>
                      <td className="px-5 py-4 align-top">
                        <select
                          aria-label={`Change status for ${lead.name}`}
                          value={lead.status}
                          onChange={(e) => handleQuickStatus(lead, e.target.value)}
                          className={cn(
                            "h-8 cursor-pointer rounded-full border px-3 font-sub text-xs font-semibold focus:outline-none",
                            STATUS_BADGE[lead.status] || STATUS_BADGE.New,
                          )}
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st} className="bg-paper text-ink">
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-4 text-right align-top">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openLeadDetail(lead)}
                            className="inline-flex h-9 items-center rounded-xl border border-line px-3 font-sub text-xs font-semibold text-ink hover:border-spark hover:text-spark"
                          >
                            View Details
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(lead)}
                            aria-label={`Delete lead ${lead.name}`}
                            className="grid size-9 place-items-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Cards */}
          <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:hidden">
            {items.map((lead) => (
              <li
                key={lead.id}
                className="flex flex-col rounded-3xl border border-line bg-paper p-4 shadow-soft sm:p-5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-sub text-xs font-semibold text-spark">{lead.id}</span>
                    <h2 className="mt-0.5 font-display text-lg font-semibold text-ink">{lead.name}</h2>
                  </div>
                  <span
                    className={cn(
                      "shrink-0 rounded-full border px-2.5 py-1 font-sub text-xs font-semibold",
                      STATUS_BADGE[lead.status] || STATUS_BADGE.New,
                    )}
                  >
                    {lead.status}
                  </span>
                </div>

                <p className="mt-1 text-xs text-muted">{formatDateTime(lead.createdAt)}</p>

                <div className="mt-3 space-y-1.5 text-sm">
                  <p className="font-medium text-ink">{lead.service}</p>
                  <p className="text-xs text-muted">{lead.phone} · {lead.email}</p>
                  <p className="line-clamp-2 text-xs leading-relaxed text-muted">{lead.details}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-3">
                  <select
                    aria-label={`Change status for ${lead.name}`}
                    value={lead.status}
                    onChange={(e) => handleQuickStatus(lead, e.target.value)}
                    className="h-10 flex-1 rounded-xl border border-line bg-mist/60 px-3 font-sub text-xs font-semibold text-ink"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => openLeadDetail(lead)}
                    className="inline-flex h-10 items-center justify-center rounded-xl bg-ink px-4 font-sub text-xs font-semibold text-white hover:bg-spark"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(lead)}
                    aria-label={`Delete lead ${lead.name}`}
                    className="grid size-10 place-items-center rounded-xl border border-red-200 text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* Lead Details Modal / Drawer */}
      {(selectedLead || detailLoading) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lead-detail-title"
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/60 p-3 backdrop-blur-xs sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingDetail) closeLeadDetail();
          }}
        >
          <div className="w-full max-w-2xl rounded-3xl border border-line bg-paper p-5 shadow-lift sm:p-7">
            {detailLoading && !selectedLead ? (
              <div className="grid min-h-48 place-items-center">
                <LoaderCircle className="size-7 animate-spin text-spark" />
              </div>
            ) : (
              selectedLead && (
                <>
                  <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sub text-xs font-semibold text-spark">{selectedLead.id}</span>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 font-sub text-xs font-semibold",
                            STATUS_BADGE[selectedLead.status] || STATUS_BADGE.New,
                          )}
                        >
                          {selectedLead.status}
                        </span>
                      </div>
                      <h2 id="lead-detail-title" className="mt-1.5 font-display text-2xl font-semibold text-ink">
                        {selectedLead.name}
                      </h2>
                      <p className="mt-0.5 text-xs text-muted">
                        Submitted {formatDateTime(selectedLead.createdAt)} · {selectedLead.formName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={closeLeadDetail}
                      aria-label="Close lead details"
                      className="grid size-9 shrink-0 place-items-center rounded-full text-muted hover:bg-mist hover:text-ink"
                    >
                      <X className="size-4" />
                    </button>
                  </div>

                  <div className="mt-5 space-y-5">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <a
                        href={`tel:${selectedLead.phone}`}
                        className="flex items-center gap-3 rounded-2xl border border-line bg-mist/50 p-3.5 transition-colors hover:border-spark"
                      >
                        <Phone className="size-4 shrink-0 text-spark" />
                        <div className="min-w-0">
                          <span className="block text-xs text-muted">Phone</span>
                          <span className="block truncate font-medium text-ink">{selectedLead.phone}</span>
                        </div>
                      </a>
                      <a
                        href={`mailto:${selectedLead.email}`}
                        className="flex items-center gap-3 rounded-2xl border border-line bg-mist/50 p-3.5 transition-colors hover:border-spark"
                      >
                        <Mail className="size-4 shrink-0 text-spark" />
                        <div className="min-w-0">
                          <span className="block text-xs text-muted">Email</span>
                          <span className="block truncate font-medium text-ink">{selectedLead.email}</span>
                        </div>
                      </a>
                      {selectedLead.company && (
                        <div className="flex items-center gap-3 rounded-2xl border border-line bg-mist/50 p-3.5">
                          <Building2 className="size-4 shrink-0 text-spark" />
                          <div className="min-w-0">
                            <span className="block text-xs text-muted">Company</span>
                            <span className="block truncate font-medium text-ink">{selectedLead.company}</span>
                          </div>
                        </div>
                      )}
                      <div className="flex items-center gap-3 rounded-2xl border border-line bg-mist/50 p-3.5">
                        <MessageSquare className="size-4 shrink-0 text-spark" />
                        <div className="min-w-0">
                          <span className="block text-xs text-muted">Requested Service</span>
                          <span className="block truncate font-medium text-ink">{selectedLead.service}</span>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-line bg-mist/40 p-4">
                      <p className="font-sub text-xs font-semibold tracking-wider text-muted uppercase">
                        Enquiry Message
                      </p>
                      <p className="mt-2 text-sm leading-relaxed whitespace-pre-wrap text-ink">{selectedLead.details}</p>
                    </div>

                    {selectedLead.pageUrl && (
                      <div className="flex items-center justify-between gap-2 rounded-2xl border border-line px-4 py-2.5 text-xs text-muted">
                        <span className="truncate">Page URL: {selectedLead.pageUrl}</span>
                        <a
                          href={selectedLead.pageUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex shrink-0 items-center gap-1 font-semibold text-spark hover:underline"
                        >
                          Open <ExternalLink className="size-3" />
                        </a>
                      </div>
                    )}

                    {selectedLead.extraFields && Object.keys(selectedLead.extraFields).length > 0 && (
                      <div className="rounded-2xl border border-line p-4">
                        <p className="font-sub text-xs font-semibold tracking-wider text-muted uppercase">
                          Additional Fields
                        </p>
                        <dl className="mt-2 grid gap-2 sm:grid-cols-2">
                          {Object.entries(selectedLead.extraFields).map(([k, v]) => (
                            <div key={k}>
                              <dt className="text-xs text-muted">{k}</dt>
                              <dd className="text-sm font-medium text-ink">{String(v)}</dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}

                    <form onSubmit={handleSaveDetail} className="space-y-4 border-t border-line pt-5">
                      <div>
                        <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Lead Status</label>
                        <select
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                          className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm font-medium text-ink focus:border-spark focus:bg-paper focus:outline-none"
                        >
                          {STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">
                          Internal Admin Notes
                        </label>
                        <textarea
                          rows={3}
                          value={editNotes}
                          onChange={(e) => setEditNotes(e.target.value)}
                          placeholder="Add call notes, follow-up dates, budget details, or next steps…"
                          className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(selectedLead)}
                          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-red-200 px-4 font-sub text-sm font-semibold text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="size-4" /> Delete Lead
                        </button>
                        <div className="flex flex-col-reverse gap-2 sm:flex-row">
                          <button
                            type="button"
                            onClick={closeLeadDetail}
                            className="inline-flex h-11 items-center justify-center rounded-full border border-line px-5 font-sub text-sm font-semibold text-ink hover:bg-mist"
                          >
                            Close
                          </button>
                          <button
                            type="submit"
                            disabled={savingDetail}
                            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-spark px-6 font-sub text-sm font-semibold text-white hover:bg-spark-dark disabled:opacity-60"
                          >
                            {savingDetail ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                            Save Lead
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete lead?"
        message={`Are you sure you want to permanently delete the enquiry from "${deleteTarget?.name}" (${deleteTarget?.id})?`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
