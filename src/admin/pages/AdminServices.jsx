import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  Eye,
  EyeOff,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  createAdminService,
  deleteAdminService,
  fetchAdminServices,
  reorderAdminServices,
  updateAdminService,
  uploadProjectImage,
} from "../../services/cmsApi";
import { useContent } from "../../context/ContentContext";
import { SERVICE_ICON_OPTIONS, resolveServiceIcon } from "../../utils/iconMap";
import { cn } from "../../utils/cn";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastContext";

const EMPTY_FORM = {
  title: "",
  slug: "",
  iconName: "Sparkles",
  image: "",
  short: "",
  description: "",
  deliverables: [""],
  ctaText: "Start a Project",
  ctaLink: "",
  displayOrder: 1,
  enabled: true,
};

const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

export default function AdminServices() {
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
  const [uploadProgress, setUploadProgress] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadServices = useCallback(async () => {
    try {
      const res = await fetchAdminServices();
      setItems(res.items || []);
    } catch (err) {
      showToast({ type: "error", title: "Failed to load services", message: err.message });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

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
        item.title.toLowerCase().includes(q) ||
        item.short.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q),
    );
  }, [items, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      displayOrder: items.length + 1,
    });
    setFormError("");
    setUploadProgress(null);
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      slug: item.slug,
      iconName: item.iconName || "Sparkles",
      image: item.image || "",
      short: item.short,
      description: item.description,
      deliverables: item.deliverables?.length ? item.deliverables : [""],
      ctaText: item.ctaText || "Start a Project",
      ctaLink: item.ctaLink || "",
      displayOrder: item.displayOrder ?? 1,
      enabled: item.enabled !== false,
    });
    setFormError("");
    setUploadProgress(null);
    setModalOpen(true);
  };

  const handleImageFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      setFormError("Only JPG, JPEG, PNG, and WebP images are supported.");
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setFormError("Image file size must be 5 MB or smaller.");
      return;
    }
    setFormError("");
    setUploadProgress(0);
    try {
      const res = await uploadProjectImage(file, setUploadProgress, "services");
      setForm((prev) => ({ ...prev, image: res.url }));
      showToast({ title: "Image uploaded", message: "Service image saved to storage." });
    } catch (err) {
      setFormError(err.message);
      showToast({ type: "error", title: "Upload failed", message: err.message });
    } finally {
      setTimeout(() => setUploadProgress(null), 500);
    }
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setFormError("Please enter a service title.");
      return;
    }
    if (!form.short.trim()) {
      setFormError("Please enter a short summary.");
      return;
    }

    setSaving(true);
    setFormError("");
    const payload = {
      ...form,
      title: form.title.trim(),
      slug: form.slug.trim(),
      short: form.short.trim(),
      description: (form.description || form.short).trim(),
      deliverables: form.deliverables.map((d) => d.trim()).filter(Boolean),
      ctaText: form.ctaText.trim() || "Start a Project",
      ctaLink: form.ctaLink.trim(),
      displayOrder: Number(form.displayOrder) || 1,
    };

    try {
      if (editingId) {
        await updateAdminService(editingId, payload);
        showToast({ title: "Service updated", message: `"${payload.title}" is now synced on the website.` });
      } else {
        await createAdminService(payload);
        showToast({ title: "Service added", message: `"${payload.title}" is now live on the website.` });
      }
      await Promise.all([loadServices(), refreshContent()]);
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleEnabled = async (item) => {
    try {
      await updateAdminService(item.id, { enabled: !item.enabled });
      await Promise.all([loadServices(), refreshContent()]);
      showToast({
        title: !item.enabled ? "Service enabled" : "Service disabled",
        message: `"${item.title}" ${!item.enabled ? "is now visible" : "is hidden"} on public pages.`,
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
      const res = await reorderAdminServices(reordered.map((s) => s.id));
      setItems(res.items || reordered);
      await refreshContent();
      showToast({ title: "Order updated", message: "Service display order saved." });
    } catch (err) {
      showToast({ type: "error", title: "Reorder failed", message: err.message });
      loadServices();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminService(deleteTarget.id);
      await Promise.all([loadServices(), refreshContent()]);
      showToast({ title: "Service deleted", message: `"${deleteTarget.title}" was removed.` });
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
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Services Management</h1>
          <p className="mt-1 text-sm text-muted">
            Add, edit, reorder, or enable/disable digital marketing services displayed across the website.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark-dark"
        >
          <Plus className="size-4" /> Add Service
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
            placeholder="Search services by title, slug, or description…"
            className="h-11 w-full rounded-xl border border-line bg-mist/60 pr-4 pl-10 text-sm text-ink placeholder:text-muted focus:border-spark focus:bg-paper focus:outline-none"
          />
        </div>
        <p className="shrink-0 font-sub text-sm font-medium text-muted">
          {filtered.length} of {items.length} services
        </p>
      </div>

      {loading ? (
        <div className="grid min-h-60 place-items-center rounded-3xl border border-line bg-paper">
          <LoaderCircle className="size-7 animate-spin text-spark" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-16 text-center">
          <Briefcase className="size-10 text-muted/60" />
          <h2 className="mt-4 font-display text-lg font-semibold text-ink">No services found</h2>
          <p className="mt-1 text-sm text-muted">
            {search ? "Try clearing your search query." : "Add your first service to publish it on the website."}
          </p>
          {!search && (
            <button
              type="button"
              onClick={openCreate}
              className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white"
            >
              <Plus className="size-4" /> Add Service
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-line bg-paper shadow-soft">
          <ul className="divide-y divide-line">
            {filtered.map((item) => {
              const actualIndex = items.findIndex((s) => s.id === item.id);
              const Icon = resolveServiceIcon(item.iconName);

              return (
                <li key={item.id} className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-4">
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-mist text-ink ring-1 ring-line">
                      <Icon className="size-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-sub text-xs font-semibold text-muted tabular-nums">
                          #{String(item.displayOrder).padStart(2, "0")}
                        </span>
                        <h2 className="font-display text-base font-semibold text-ink sm:text-lg">{item.title}</h2>
                        <span
                          className={cn(
                            "rounded-full px-2.5 py-0.5 font-sub text-[11px] font-semibold",
                            item.enabled ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700",
                          )}
                        >
                          {item.enabled ? "Active" : "Disabled"}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-sm text-muted">{item.short}</p>
                      <p className="mt-1.5 text-xs text-muted">
                        Slug: <code className="rounded bg-mist px-1.5 py-0.5 text-ink">/services/{item.slug}</code> ·{" "}
                        {item.deliverables?.length || 0} bullet points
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
                          aria-label={`Move ${item.title} up`}
                          className="grid size-9 place-items-center rounded-xl border border-line text-ink transition-colors hover:bg-mist disabled:opacity-35"
                        >
                          <ArrowUp className="size-4" />
                        </button>
                        <button
                          type="button"
                          disabled={actualIndex === items.length - 1}
                          onClick={() => handleMove(actualIndex, 1)}
                          aria-label={`Move ${item.title} down`}
                          className="grid size-9 place-items-center rounded-xl border border-line text-ink transition-colors hover:bg-mist disabled:opacity-35"
                        >
                          <ArrowDown className="size-4" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(item)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 font-sub text-xs font-semibold text-ink transition-colors hover:bg-mist"
                    >
                      {item.enabled ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      {item.enabled ? "Disable" : "Enable"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line px-3 font-sub text-xs font-semibold text-ink transition-colors hover:border-spark hover:text-spark"
                    >
                      <Pencil className="size-3.5" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.title}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-red-200 px-3 font-sub text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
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
          aria-labelledby="service-modal-title"
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-xs sm:py-10"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-2xl rounded-3xl border border-line bg-paper p-5 shadow-lift sm:p-7">
            <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
              <h2 id="service-modal-title" className="font-display text-xl font-semibold text-ink">
                {editingId ? "Edit Service" : "Add New Service"}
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

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Service Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. Performance Marketing"
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">URL Slug</label>
                  <input
                    type="text"
                    value={form.slug}
                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="auto-generated-from-title"
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block font-sub text-sm font-semibold text-ink">Service Icon</label>
                <div className="grid grid-cols-5 gap-2 sm:grid-cols-8">
                  {SERVICE_ICON_OPTIONS.map(({ name, icon: IconOpt }) => (
                    <button
                      key={name}
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, iconName: name }))}
                      title={name}
                      className={cn(
                        "grid h-11 place-items-center rounded-xl border transition-colors",
                        form.iconName === name
                          ? "border-spark bg-spark text-white"
                          : "border-line bg-mist/50 text-ink hover:border-ink/40",
                      )}
                    >
                      <IconOpt className="size-4" />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">
                  Service Image <span className="font-normal text-muted">(optional)</span>
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-line bg-mist/60 px-4 font-sub text-xs font-semibold text-ink transition-colors hover:border-spark">
                    <ImagePlus className="size-4 text-spark" />
                    Upload Image (JPG/PNG/WebP)
                    <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={handleImageFile} />
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                    placeholder="Or paste CDN image URL (https://cdn.socialspark.digital/...)"
                    className="h-10 flex-1 rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                  {form.image && (
                    <button
                      type="button"
                      onClick={() => setForm((p) => ({ ...p, image: "" }))}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                {uploadProgress !== null && (
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-mist">
                    <div className="h-full bg-spark transition-all" style={{ width: `${uploadProgress}%` }} />
                  </div>
                )}
                {form.image && (
                  <img
                    src={form.image}
                    alt="Service preview"
                    className="mt-3 h-28 w-44 rounded-xl border border-line object-cover"
                  />
                )}
              </div>

              <div>
                <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Short Summary *</label>
                <textarea
                  rows={2}
                  required
                  value={form.short}
                  onChange={(e) => setForm((p) => ({ ...p, short: e.target.value }))}
                  placeholder="Displayed on service cards and page header"
                  className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Full Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Detailed service overview shown on /services/:slug"
                  className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-sub text-sm font-semibold text-ink">Service Features / Bullet Points</label>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, deliverables: [...p.deliverables, ""] }))}
                    className="inline-flex items-center gap-1 font-sub text-xs font-semibold text-spark hover:underline"
                  >
                    <Plus className="size-3.5" /> Add Feature
                  </button>
                </div>
                <div className="space-y-2">
                  {form.deliverables.map((feat, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        value={feat}
                        onChange={(e) => {
                          const next = [...form.deliverables];
                          next[idx] = e.target.value;
                          setForm((p) => ({ ...p, deliverables: next }));
                        }}
                        placeholder={`Feature ${idx + 1}`}
                        className="h-10 flex-1 rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                      />
                      {form.deliverables.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              deliverables: p.deliverables.filter((_, i) => i !== idx),
                            }))
                          }
                          aria-label="Remove feature"
                          className="grid size-10 shrink-0 place-items-center rounded-xl border border-line text-muted hover:text-red-600"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">CTA Button Text</label>
                  <input
                    type="text"
                    value={form.ctaText}
                    onChange={(e) => setForm((p) => ({ ...p, ctaText: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">CTA Link</label>
                  <input
                    type="text"
                    value={form.ctaLink}
                    onChange={(e) => setForm((p) => ({ ...p, ctaLink: e.target.value }))}
                    placeholder="/?service=meta-ads#contact"
                    className="h-10 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Display Order</label>
                  <input
                    type="number"
                    min={1}
                    value={form.displayOrder}
                    onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-mist/50 p-3.5">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
                  className="size-4 accent-spark"
                />
                <span className="text-sm font-medium text-ink">
                  Enable service on public website (Home, Services page & Contact dropdown)
                </span>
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
                  {editingId ? "Save Changes" : "Create Service"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete service?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? It will be removed from the public Services page immediately.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
