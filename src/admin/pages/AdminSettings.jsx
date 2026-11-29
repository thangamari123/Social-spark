import { useEffect, useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { fetchAdminSettings, updateAdminSettings } from "../../services/cmsApi";
import { useContent } from "../../context/ContentContext";
import { useToast } from "../components/ToastContext";

export default function AdminSettings() {
  const { refreshContent } = useContent();
  const { showToast } = useToast();

  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchAdminSettings()
      .then((res) => {
        if (active && res.settings) setForm(res.settings);
      })
      .catch((err) => {
        if (active) setError(err.message || "Failed to load settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form?.name?.trim()) {
      setError("Agency name is required.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const res = await updateAdminSettings(form);
      setForm(res.settings);
      await refreshContent();
      showToast({ title: "Settings saved", message: "Website contact, branding & SEO settings updated." });
    } catch (err) {
      setError(err.message);
      showToast({ type: "error", title: "Save failed", message: err.message });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <LoaderCircle className="size-8 animate-spin text-spark" />
      </div>
    );
  }

  if (!form) {
    return (
      <div className="rounded-3xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        {error || "Unable to load website settings."}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">Website Settings</h1>
        <p className="mt-1 text-sm text-muted">
          Update business contact details, social links, footer copy, and homepage SEO meta tags.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        )}

        <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-7">
          <h2 className="font-display text-lg font-semibold text-ink">Agency Identity</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Business Name *</label>
              <input
                type="text"
                required
                value={form.name || ""}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Tagline</label>
              <input
                type="text"
                value={form.tagline || ""}
                onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Footer Description</label>
              <textarea
                rows={3}
                value={form.description || ""}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-7">
          <h2 className="font-display text-lg font-semibold text-ink">Contact & Location</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Email</label>
              <input
                type="email"
                value={form.email || ""}
                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Phone</label>
              <input
                type="text"
                value={form.phone || ""}
                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">WhatsApp Number (digits only)</label>
              <input
                type="text"
                value={form.whatsapp || ""}
                onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value.replace(/\D/g, "") }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Working Hours</label>
              <input
                type="text"
                value={form.hours || ""}
                onChange={(e) => setForm((p) => ({ ...p, hours: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Studio Address</label>
              <input
                type="text"
                value={form.address || ""}
                onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">WhatsApp Default Message</label>
              <input
                type="text"
                value={form.whatsappMessage || ""}
                onChange={(e) => setForm((p) => ({ ...p, whatsappMessage: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-7">
          <h2 className="font-display text-lg font-semibold text-ink">Social Links & Website</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Website Display Text</label>
              <input
                type="text"
                value={form.website || ""}
                onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Website URL</label>
              <input
                type="url"
                value={form.websiteUrl || ""}
                onChange={(e) => setForm((p) => ({ ...p, websiteUrl: e.target.value }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Instagram URL</label>
              <input
                type="url"
                value={form.socials?.instagram || ""}
                onChange={(e) => setForm((p) => ({ ...p, socials: { ...p.socials, instagram: e.target.value } }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Facebook URL</label>
              <input
                type="url"
                value={form.socials?.facebook || ""}
                onChange={(e) => setForm((p) => ({ ...p, socials: { ...p.socials, facebook: e.target.value } }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">LinkedIn URL</label>
              <input
                type="url"
                value={form.socials?.linkedin || ""}
                onChange={(e) => setForm((p) => ({ ...p, socials: { ...p.socials, linkedin: e.target.value } }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-paper p-5 shadow-soft sm:p-7">
          <h2 className="font-display text-lg font-semibold text-ink">Homepage SEO Setup</h2>
          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Meta Title</label>
              <input
                type="text"
                value={form.seo?.title || ""}
                onChange={(e) => setForm((p) => ({ ...p, seo: { ...p.seo, title: e.target.value } }))}
                className="h-11 w-full rounded-xl border border-line bg-mist/60 px-3.5 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block font-sub text-sm font-semibold text-ink">Meta Description</label>
              <textarea
                rows={2}
                value={form.seo?.description || ""}
                onChange={(e) => setForm((p) => ({ ...p, seo: { ...p.seo, description: e.target.value } }))}
                className="w-full rounded-xl border border-line bg-mist/60 p-3 text-sm text-ink focus:border-spark focus:bg-paper focus:outline-none"
              />
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-spark px-7 font-sub text-sm font-semibold text-white shadow-soft transition-colors hover:bg-spark-dark disabled:opacity-60"
          >
            {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
            Save Website Settings
          </button>
        </div>
      </form>
    </div>
  );
}
