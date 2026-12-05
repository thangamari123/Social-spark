import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  Eye,
  EyeOff,
  FolderKanban,
  ImagePlus,
  LoaderCircle,
  Pencil,
  Plus,
  Search,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import {
  createAdminProject,
  deleteAdminProject,
  fetchAdminProjects,
  reorderAdminProjects,
  updateAdminProject,
  uploadProjectImage,
} from "../../services/cmsApi";
import { useContent } from "../../context/ContentContext";
import { cn } from "../../utils/cn";
import ConfirmDialog from "../components/ConfirmDialog";
import { useToast } from "../components/ToastContext";

const CATEGORIES = ["Social Media", "Meta Ads", "Branding", "Websites", "Video Content"];
const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

const EMPTY_FORM = {
  title: "",
  client: "",
  slug: "",
  category: "Social Media",
  short: "",
  image: "",
  projectUrl: "",
  size: "square",
  challenge: "",
  solution: "",
  results: [""],
  displayOrder: 1,
  enabled: true,
};

export default function AdminProjects() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { refreshContent } = useContent();
  const { showToast } = useToast();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [previewUrl, setPreviewUrl] = useState("");
  const [pendingFile, setPendingFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetchAdminProjects();
      setItems(res.items || []);
    } catch (err) {
      showToast({ type: "error", title: "Failed to load projects", message: err.message });
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (searchParams.get("new") === "1" && !loading) {
      openCreate();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, loading]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== "All" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.client.toLowerCase().includes(q) ||
        item.short.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [items, search, categoryFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, displayOrder: items.length + 1 });
    setPreviewUrl("");
    setPendingFile(null);
    setUploadProgress(null);
    setFormError("");
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditingId(item.id);
    setForm({
      title: item.title,
      client: item.client,
      slug: item.slug,
      category: item.category,
      short: item.short,
      image: item.image,
      projectUrl: item.projectUrl || "",
      size: item.size || "square",
      challenge: item.challenge || "",
      solution: item.solution || "",
      results: item.results?.length ? item.results : [""],
      displayOrder: item.displayOrder ?? 1,
      enabled: item.enabled !== false,
    });
    setPreviewUrl(item.image || "");
    setPendingFile(null);
    setUploadProgress(null);
    setFormError("");
    setModalOpen(true);
  };

  const selectImageFile = (file) => {
    if (!file) return;
    if (!ALLOWED_TYPES.has(file.type)) {
      setFormError("Invalid image format. Please choose a JPG, JPEG, PNG, or WebP file.");
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setFormError("Image is too large. Maximum allowed size is 5 MB.");
      return;
    }
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }
    setFormError("");
    setPendingFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setFormError("Project title is required.");
      return;
    }
    if (!form.client.trim()) {
      setFormError("Client name is required.");
      return;
    }
    if (!form.short.trim()) {
      setFormError("Project description is required.");
      return;
    }
    if (!pendingFile && !form.image.trim()) {
      setFormError("Please upload a project image (JPG, PNG, or WebP).");
      return;
    }

    setSaving(true);
    setFormError("");

    try {
      let imageUrl = form.image.trim();

      if (pendingFile) {
        setUploadProgress(0);
        const uploaded = await uploadProjectImage(pendingFile, setUploadProgress, "projects");
        imageUrl = uploaded.url;
      }

      const payload = {
        ...form,
        title: form.title.trim(),
        client: form.client.trim(),
        slug: form.slug.trim(),
        short: form.short.trim(),
        image: imageUrl,
        projectUrl: form.projectUrl.trim(),
        challenge: (form.challenge || form.short).trim(),
        solution: (form.solution || form.short).trim(),
        results: form.results.map((r) => r.trim()).filter(Boolean),
        displayOrder: Number(form.displayOrder) || 1,
      };

      if (editingId) {
        await updateAdminProject(editingId, payload);
        showToast({ title: "Project updated", message: `"${payload.title}" updated on Our Work.` });
      } else {
        await createAdminProject(payload);
        showToast({ title: "Project added", message: `"${payload.title}" published to Our Work.` });
      }

      await Promise.all([loadProjects(), refreshContent()]);
      setModalOpen(false);
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
      setUploadProgress(null);
    }
  };

  const handleToggleEnabled = async (item) => {
    try {
      await updateAdminProject(item.id, { enabled: !item.enabled });
      await Promise.all([loadProjects(), refreshContent()]);
      showToast({
        title: !item.enabled ? "Project enabled" : "Project disabled",
        message: `"${item.title}" ${!item.enabled ? "is now visible" : "is hidden"} on Our Work.`,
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
      const res = await reorderAdminProjects(reordered.map((p) => p.id));
      setItems(res.items || reordered);
      await refreshContent();
      showToast({ title: "Order updated", message: "Project display order saved." });
    } catch (err) {
      showToast({ type: "error", title: "Reorder failed", message: err.message });
      loadProjects();
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminProject(deleteTarget.id);
      await Promise.all([loadProjects(), refreshContent()]);
      showToast({ title: "Project deleted", message: `"${deleteTarget.title}" was removed.` });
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
          <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Our Work Management</h1>
          <p className="mt-1 text-sm text-muted">
            Upload project images, manage portfolio case studies, categories, and display order.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark-dark"
        >
          <Plus className="size-4" /> Add Project
        </button>
      </div>

      {/* Filters */}
      <div className="space-y-3 rounded-3xl border border-line bg-paper p-4 shadow-soft">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects by title, client, or category…"
              className="h-11 w-full rounded-xl border border-line bg-mist/60 pr-4 pl-10 text-sm text-ink placeholder:text-muted focus:border-spark focus:bg-paper focus:outline-none"
            />
          </div>
          <p className="shrink-0 font-sub text-sm font-medium text-muted">
            {filtered.length} of {items.length} projects
          </p>
        </div>

        <div className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
          {["All", ...CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 font-sub text-xs font-semibold transition-colors",
                categoryFilter === cat
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-mist/50 text-ink hover:border-ink/40",
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid min-h-60 place-items-center rounded-3xl border border-line bg-paper">
          <LoaderCircle className="size-7 animate-spin text-spark" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-paper px-6 py-16 text-center">
          <FolderKanban className="size-10 text-muted/60" />
          <h2 className="mt-4 font-display text-lg font-semibold text-ink">No projects found</h2>
          <p className="mt-1 text-sm text-muted">Upload a new case study to showcase it on Our Work.</p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-spark px-5 font-sub text-sm font-semibold text-white"
          >
            <Plus className="size-4" /> Add Project
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => {
            const actualIndex = items.findIndex((p) => p.id === item.id);
            const canReorder = !search && categoryFilter === "All";

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-line bg-paper shadow-soft"
              >
                <div className="relative aspect-[16/10] bg-ink">
                  <img src={item.image} alt={item.title} className="size-full object-cover" />
                  <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 p-3">
                    <span className="rounded-full bg-white/90 px-3 py-1 font-sub text-xs font-semibold text-ink backdrop-blur">
                      {item.category}
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 font-sub text-[11px] font-semibold backdrop-blur",
                        item.enabled ? "bg-emerald-600/90 text-white" : "bg-amber-500/90 text-white",
                      )}
                    >
                      {item.enabled ? "Active" : "Disabled"}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-sub text-xs font-semibold tracking-[0.12em] text-spark uppercase">
                      {item.client}
                    </p>
                    <span className="font-sub text-xs font-semibold text-muted tabular-nums">
                      #{String(item.displayOrder).padStart(2, "0")}
                    </span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg leading-snug font-semibold text-ink">{item.title}</h2>
                  <p className="mt-2 line-clamp-2 text-sm text-muted">{item.short}</p>
                  {item.projectUrl && (
                    <a
                      href={item.projectUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-spark hover:underline"
                    >
                      {item.projectUrl}
                      <ExternalLink className="size-3" />
                    </a>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-line pt-4">
                    {canReorder && (
                      <>
                        <button
                          type="button"
                          disabled={actualIndex === 0}
                          onClick={() => handleMove(actualIndex, -1)}
                          aria-label={`Move ${item.title} earlier`}
                          className="grid size-8 place-items-center rounded-lg border border-line text-ink hover:bg-mist disabled:opacity-35"
                        >
                          <ArrowUp className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={actualIndex === items.length - 1}
                          onClick={() => handleMove(actualIndex, 1)}
                          aria-label={`Move ${item.title} later`}
                          className="grid size-8 place-items-center rounded-lg border border-line text-ink hover:bg-mist disabled:opacity-35"
                        >
                          <ArrowDown className="size-3.5" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => handleToggleEnabled(item)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 font-sub text-xs font-semibold text-ink hover:bg-mist"
                    >
                      {item.enabled ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                      {item.enabled ? "Hide" : "Show"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="ml-auto inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 font-sub text-xs font-semibold text-ink hover:border-spark hover:text-spark"
                    >
                      <Pencil className="size-3.5" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.title}`}
                      className="grid size-8 place-items-center rounded-lg border border-red-200 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="project-modal-title"
          className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-ink/60 p-4 backdrop-blur-xs sm:py-10"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-2xl rounded-3xl border border-line bg-paper p-5 shadow-lift sm:p-7">
            <div className="flex items-center justify-between gap-4 border-b border-line pb-4">
              <h2 id="project-modal-title" className="font-display text-xl font-semibold text-ink">
                {editingId ? "Edit Project" : "Add New Project"}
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

              {/* Image Upload */}
              <div>
                <label className="mb-2 block font-sub text-sm font-semibold text-ink">
                  Project Image * <span className="font-normal text-muted">(JPG, JPEG, PNG, WebP · max 5 MB)</span>
                </label>

                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    selectImageFile(e.dataTransfer.files?.[0]);
                  }}
                  className="rounded-2xl border-2 border-dashed border-line bg-mist/50 p-4 transition-colors hover:border-spark/60"
                >
                  {previewUrl ? (
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                      <img
                        src={previewUrl}
                        alt="Project preview"
                        className="h-32 w-full rounded-xl border border-line object-cover sm:w-48"
                      />
                      <div className="flex-1 space-y-2">
                        <p className="text-sm font-medium text-ink">
                          {pendingFile ? `Selected: ${pendingFile.name}` : "Current stored image"}
                        </p>
                        {pendingFile && (
                          <p className="text-xs text-muted">
                            {(pendingFile.size / 1024).toFixed(0)} KB · Ready to upload to Cloudflare R2 CDN
                          </p>
                        )}
                        <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-paper px-4 font-sub text-xs font-semibold text-ink hover:border-spark">
                          <ImagePlus className="size-3.5 text-spark" />
                          Replace Image
                          <input
                            type="file"
                            accept=".jpg,.jpeg,.png,.webp"
                            className="hidden"
                            onChange={(e) => {
                              selectImageFile(e.target.files?.[0]);
                              e.target.value = "";
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center justify-center py-6 text-center">
                      <UploadCloud className="size-8 text-spark" />
                      <span className="mt-2 font-sub text-sm font-semibold text-ink">
                        Click to choose or drag & drop an image
                      </span>
                      <span className="mt-1 text-xs text-muted">
                        Stored on Cloudflare R2 and served via CDN (JPG, PNG, WebP up to 5 MB)
                      </span>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.webp"
                        className="hidden"
                        onChange={(e) => {
                          selectImageFile(e.target.files?.[0]);
                          e.target.value = "";
                        }}
                      />
                    </label>
                  )}

                  {uploadProgress !== null && (
                    <div className="mt-3">
                      <div className="flex justify-between text-xs font-semibold text-spark">
                        <span>Uploading image…</span>
                        <span>{uploadProgress}%</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-paper">
                        <div
                          className="h-full bg-spark transition-all duration-150"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Project Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                    placeholder="e.g. A lead engine for EV showrooms"
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Client Name *</label>
                  <input
                    type="text"
                    required
                    value={form.client}
                    onChange={(e) => setForm((p) => ({ ...p, client: e.target.value }))}
                    placeholder="e.g. Volt Motors Chennai"
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Card Aspect</label>
                  <select
                    value={form.size}
                    onChange={(e) => setForm((p) => ({ ...p, size: e.target.value }))}
                    className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  >
                    <option value="square">Square</option>
                    <option value="tall">Tall</option>
                    <option value="wide">Wide</option>
                  </select>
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
                <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">
                  Project URL <span className="font-normal text-muted">(optional live website or campaign link)</span>
                </label>
                <input
                  type="url"
                  value={form.projectUrl}
                  onChange={(e) => setForm((p) => ({ ...p, projectUrl: e.target.value }))}
                  placeholder="https://example.com"
                  className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Project Description *</label>
                <textarea
                  rows={2}
                  required
                  value={form.short}
                  onChange={(e) => setForm((p) => ({ ...p, short: e.target.value }))}
                  placeholder="Short project summary shown on portfolio cards"
                  className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Challenge</label>
                  <textarea
                    rows={3}
                    value={form.challenge}
                    onChange={(e) => setForm((p) => ({ ...p, challenge: e.target.value }))}
                    placeholder="What problem did the client face?"
                    className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Solution</label>
                  <textarea
                    rows={3}
                    value={form.solution}
                    onChange={(e) => setForm((p) => ({ ...p, solution: e.target.value }))}
                    placeholder="How did Social Spark solve it?"
                    className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="font-sub text-sm font-semibold text-ink">Key Results / Outcomes</label>
                  <button
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, results: [...p.results, ""] }))}
                    className="inline-flex items-center gap-1 font-sub text-xs font-semibold text-spark hover:underline"
                  >
                    <Plus className="size-3.5" /> Add Result
                  </button>
                </div>
                <div className="space-y-2">
                  {form.results.map((res, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        type="text"
                        value={res}
                        onChange={(e) => {
                          const next = [...form.results];
                          next[idx] = e.target.value;
                          setForm((p) => ({ ...p, results: next }));
                        }}
                        placeholder={`Outcome ${idx + 1}`}
                        className="h-10 flex-1 rounded-xl border border-line bg-mist/60 px-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
                      />
                      {form.results.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({ ...p, results: p.results.filter((_, i) => i !== idx) }))
                          }
                          aria-label="Remove outcome"
                          className="grid size-10 shrink-0 place-items-center rounded-xl border border-line text-muted hover:text-red-600"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line bg-mist/50 p-3.5">
                <input
                  type="checkbox"
                  checked={form.enabled}
                  onChange={(e) => setForm((p) => ({ ...p, enabled: e.target.checked }))}
                  className="size-4 accent-spark"
                />
                <span className="text-sm font-medium text-ink">Enable project on public Our Work pages</span>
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
                  {editingId ? "Save Changes" : "Create Project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete project?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? It will be removed from the public Our Work page.`}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
