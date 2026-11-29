import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  EyeOff,
  LoaderCircle,
  MessageSquareQuote,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Youtube } from "../../components/BrandIcons";
import {
  createAdminTestimonial,
  deleteAdminTestimonial,
  fetchAdminTestimonials,
  reorderAdminTestimonials,
  updateAdminTestimonial,
} from "../../services/cmsApi";
import { useContent } from "../../context/ContentContext";
import { parseYouTubeUrl } from "../../utils/youtube";
import { cn } from "../../utils/cn";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastContext";

const EMPTY_FORM = {
  name: "",
  role: "",
  company: "",
  title: "",
  quote: "",
  youtubeUrl: "",
  displayOrder: 1,
  enabled: true,
};

export default function AdminTestimonials() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshContent } = useContent();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadTestimonials = useCallback(async () => {
    try {
      const res = await fetchAdminTestimonials();
      setItems(res.items || []);
    } catch (err) {
      showToast({ type: "error", title: "Failed to load testimonials", message: err.message });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadTestimonials();
  }, [loadTestimonials]);

  useEffect(() => {
    if (searchParams.get("new") === "1" && !loading) {
      openCreate();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        (item.title || "").toLowerCase().includes(q) ||
        item.quote.toLowerCase().includes(q),
    );
  }, [items, search]);

  const ytPreview = useMemo(() => {
    if (!form.youtubeUrl.trim()) return null;
    return parseYouTubeUrl(form.youtubeUrl);
  }, [form.youtubeUrl]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: items.length + 1 });
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      role: item.role || "",
      company: item.company || "",
      title: item.title || "",
      quote: item.quote || "",
      youtubeUrl: item.youtubeUrl || "",
      displayOrder: item.displayOrder ?? 1,
      enabled: item.enabled !== false,
    });
    setFormError("");
    setModalOpen(true);
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setFormError("Customer name is required.");
      return;
    }
    if (!form.quote.trim()) {
      setFormError("Testimonial description is required.");
      return;
    }

    const parsedYt = parseYouTubeUrl(form.youtubeUrl);
    if (!parsedYt.valid) {
      setFormError(parsedYt.error);
      return;
    }

    setSaving(true);
    setFormError("");
    const payload = {
      name: form.name.trim(),
      role: form.role.trim(),
      company: form.company.trim(),
      title: form.title.trim(),
      quote: form.quote.trim(),
      youtubeUrl: form.youtubeUrl.trim(),
      displayOrder: Number(form.displayOrder) || 1,
      enabled: form.enabled,
    };

    try {
      if (editingId) {
        await updateAdminTestimonial(editingId, payload);
        showToast({ title: "Testimonial updated", message: `"${payload.name}" synced to Testimonials.` });
      } else {
        await createAdminTestimonial(payload);
        showToast({ title: "Testimonial added", message: `YouTube video testimonial from "${payload.name}" saved.` });
      }
      await Promise.all([loadTestimonials(), refreshContent()]);
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (item) => {
    try {
      await updateAdminTestimonial(item.id, { enabled: !item.enabled });
      await Promise.all([loadTestimonials(), refreshContent()]);
      showToast({
        title: !item.enabled ? "Testimonial enabled" : "Testimonial disabled",
        message: `"${item.name}" ${!item.enabled ? "is now visible" : "is hidden"} on public pages.`,
      });
    } catch (err) {
      showToast({ type: "error", title: "Update failed", message: err.message });
    }
  };

  const handleMove = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= items.length) return;
    const reordered = [...items];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setItems(reordered);

    try {
      const res = await reorderAdminTestimonials(reordered.map((t) => t.id));
      setItems(res.items || reordered);
      await refreshContent();
      showToast({ title: "Order updated", message: "Testimonial display order saved." });
    } catch (err) {
      showToast({ type: "error", title: "Reorder failed", message: err.message });
      loadTestimonials();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminTestimonial(deleteTarget.id);
      await Promise.all([loadTestimonials(), refreshContent()]);
      showToast({ title: "Testimonial deleted", message: `Removed testimonial from "${deleteTarget.name}".` });
      setDeleteTarget(null);
    } catch (err) {
      showToast({ type: "error", title: "Delete failed", message: err.message });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Testimonials Management</h1>
          <p className="mt-1 text-sm text-muted">
            Paste YouTube URLs (watch, youtu.be, shorts, or embed) to add client video stories without uploading raw video files.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark-dark"
        >
          <Plus className="size-4" /> Add Testimonial
        </button>
      </div>

      {/* Search bar */}
      <div className="flex flex-col gap-3 rounded-3xl border border-line bg-paper p-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search testimonials by customer, company, title, or quote…"
            className="h-11 w-full rounded-xl border border-line bg-mist/60 pr-4 pl-10 text-sm text-ink placeholder:text-muted focus:border-spark focus:bg-paper focus:outline-none"
          />
        </div>
        <p className="shrink-0 font-sub text-sm font-medium text-muted">
          {filtered.length} of {items.length} testimonials
        </p>
      </div>

      {loading ? (
        <div className="grid min-h-60 place-items-center rounded-3xl border border-line bg-paper">
          <LoaderCircle className="size-7 animate-spin text-spark" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-16 text-center">
          <MessageSquareQuote className="size-10 text-muted/60" />
          <h2 className="mt-4 font-display text-lg font-semibold text-ink">No testimonials found</h2>
          <p className="mt-1 text-sm text-muted">Add a YouTube testimonial link to display it on the website.</p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white"
          >
            <Plus className="size-4" /> Add Testimonial
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-line bg-paper shadow-soft">
          <ul className="divide-y divide-line">
            {filtered.map((item) => {
              const actualIndex = items.findIndex((t) => t.id === item.id);
              const thumb = item.thumbnailUrl || item.poster;

              return (
                <li key={item.id} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-2xl border border-line bg-ink">
                      {thumb && <img src={thumb} alt={item.name} className="size-full object-cover" />}
                      {item.youtubeId && (
                        <span className="absolute right-1.5 bottom-1.5 inline-flex items-center gap-1 rounded-full bg-ink/85 px-2 py-0.5 text-[10px] font-semibold text-white">
                          <Youtube className="size-3 text-spark-2" />
                          YT
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sub text-xs font-semibold text-muted tabular-nums">
                          #{String(item.displayOrder).padStart(2, "0")}
                        </span>
                        <h2 className="font-display text-base font-semibold text-ink sm:text-lg">
                          {item.name}
                          {item.company ? ` · ${item.company}` : ""}
                        </h2>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 font-sub text-[11px] font-semibold",
                            item.enabled ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
                          )}
                        >
                          {item.enabled ? "Active" : "Disabled"}
                        </span>
                      </div>
                      {item.title && <p className="mt-0.5 text-sm font-medium text-spark">{item.title}</p>}
                      <p className="mt-1 line-clamp-2 text-sm text-muted">“{item.quote}”</p>
                      <p className="mt-1 text-xs text-muted">
                        {item.role && <span>{item.role} · </span>}
                        {item.youtubeId ? (
                          <span>YouTube ID: {item.youtubeId}</span>
                        ) : (
                          <span>Default placeholder video</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 self-end lg:self-center">
                    {!search && (
                      <>
                        <button
                          type="button"
                          disabled={actualIndex === 0}
                          onClick={() => handleMove(actualIndex, -1)}
                          aria-label={`Move ${item.name} up`}
                          className="grid size-9 place-items-center rounded-xl border border-line text-ink hover:bg-mist disabled:opacity-35"
                        >
                          <ArrowUp className="size-4" />
                        </button>
                        <button
                          type="button"
                          disabled={actualIndex === items.length - 1}
                          onClick={() => handleMove(actualIndex, 1)}
                          aria-label={`Move ${item.name} down`}
                          className="grid size-9 place-items-center rounded-xl border border-line text-ink hover:bg-mist disabled:opacity-35"
                        >
                          <ArrowDown className="size-4" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(item)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 font-sub text-xs font-semibold text-ink hover:bg-mist"
                    >
                      {item.enabled ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      {item.enabled ? "Disable" : "Enable"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 font-sub text-xs font-semibold text-ink hover:border-spark hover:text-spark"
                    >
                      <Pencil className="size-3.5" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.name}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-200 px-3 font-sub text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="size-3.5" /> Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="testimonial-modal-title"
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-xs sm:py-10"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-2xl rounded-3xl border border-line bg-paper p-5 shadow-lift sm:p-7">
            <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
              <h2 id="testimonial-modal-title" className="font-display text-xl font-semibold text-ink">
                {editingId ? "Edit Testimonial" : "Add YouTube Testimonial"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="grid size-9 place-items-center rounded-full text-muted hover:bg-mist hover:text-ink"
              >
                <X className="size-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-5">
              {formError && (
                <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">
                  YouTube Video URL *
                </label>
                <input
                  type="url"
                  required
                  value={form.youtubeUrl}
                  onChange={(e) => setForm((p) => ({ ...p, youtubeUrl: e.target.value }))}
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/... or /shorts/..."
                  className={cn(
                    "h-11 w-full rounded-xl border bg-mist/60 px-3.5 text-sm text-ink focus:bg-paper focus:outline-none",
                    ytPreview && !ytPreview.valid ? "border-red-400" : "border-line focus:border-spark",
                  )}
                />
                {ytPreview && !ytPreview.valid && (
                  <p className="mt-1.5 text-xs font-medium text-red-600">{ytPreview.error}</p>
                )}
                {ytPreview?.valid && (
                  <div className="mt-3 space-y-3 rounded-2xl border border-line bg-mist/50 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="size-4" />
                        Valid YouTube Video ID: <code className="rounded bg-paper px-1.5 py-0.5">{ytPreview.videoId}</code>
                      </span>
                      <span className="text-xs text-muted">Embed preview (autoplay disabled)</span>
                    </div>
                    <div className="aspect-video w-full overflow-hidden rounded-xl bg-ink">
                      <iframe
                        src={ytPreview.embedUrl}
                        title="YouTube testimonial preview"
                        loading="lazy"
                        allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="size-full border-0"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Customer Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Karthik Raja"
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Designation / Role</label>
                  <input
                    type="text"
                    value={form.role}
                    onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                    placeholder="e.g. Founder"
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Company Name</label>
                  <input
                    type="text"
                    value={form.company}
                    onChange={(e) => setForm((p) => ({ ...p, company: e.target.value }))}
                    placeholder="e.g. Chennai Dental Care"
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Testimonial Title</label>
                  <input
                    type="text"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. 3x Monthly Patient Bookings via Google Ads"
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={form.displayOrder}
                    onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Short Testimonial Description *</label>
                <textarea
                  rows={3}
                  required
                  value={form.quote}
                  onChange={(e) => setForm((p) => ({ ...p, quote: e.target.value }))}
                  placeholder="Customer quote or short story summary"
                  className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-mist/50 p-3.5">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
                  className="size-4 accent-spark"
                />
                <span className="text-sm font-medium text-ink">Enable testimonial on public pages</span>
              </label>

              <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="inline-flex h-11 items-center justify-center rounded-full border border-line px-5 font-sub text-sm font-semibold text-ink hover:bg-mist"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-spark px-6 font-sub text-sm font-semibold text-white hover:bg-spark-dark disabled:opacity-60"
                >
                  {saving && <LoaderCircle className="size-4 animate-spin" />}
                  {editingId ? "Save Changes" : "Add Testimonial"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete testimonial?"
        message={`Are you sure you want to delete the testimonial from "${deleteTarget?.name}"?`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
