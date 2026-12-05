import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { services as defaultServices } from "../data/services";
import { projects as defaultProjects } from "../data/projects";
import { testimonials as defaultTestimonials } from "../data/testimonials";
import { site as defaultSite } from "../config/site";
import { fetchPublicContent } from "../services/cmsApi";
import { resolveServiceIcon } from "../utils/iconMap";

const ContentContext = createContext(null);

const SLUG_ICON_DEFAULTS = {
  "meta-ads": "Meta",
  "google-ads": "GoogleAds",
  "lead-generation": "LeadGeneration",
  "social-media-marketing": "SocialMediaMarketing",
  "video-production": "ContentCreation",
  seo: "SeoIcon",
  "website-development": "WebsiteDevelopment",
  "google-business-profile": "GoogleBusinessProfile",
  "branding-design": "BrandingDesign",
};

const LEGACY_SERVICE_ALIASES = {
  "meta-ads-management": "meta-ads",
  "google-ads-ppc": "google-ads",
  "branding-graphic-design": "branding-design",
  "content-creation-video-editing": "video-production",
};

function hydrateService(item) {
  const iconName = item.iconName || SLUG_ICON_DEFAULTS[item.slug] || "Sparkles";
  return {
    ...item,
    iconName,
    icon: resolveServiceIcon(iconName, item.icon),
    deliverables: Array.isArray(item.deliverables) ? item.deliverables : [],
    ctaText: item.ctaText || "Start a Project",
    ctaLink: item.ctaLink || `/?service=${item.slug}#contact`,
    enabled: item.enabled !== false,
  };
}

export function ContentProvider({ children }) {
  const [services, setServices] = useState(() => defaultServices.map(hydrateService));
  const [projects, setProjects] = useState(() => defaultProjects);
  const [testimonials, setTestimonials] = useState(() => defaultTestimonials);
  const [settings, setSettings] = useState(() => defaultSite);
  const [loading, setLoading] = useState(true);
  const [synced, setSynced] = useState(false);

  const refreshContent = useCallback(async () => {
    try {
      const data = await fetchPublicContent();
      if (Array.isArray(data.services)) setServices(data.services.map(hydrateService));
      if (Array.isArray(data.projects)) setProjects(data.projects);
      if (Array.isArray(data.testimonials)) setTestimonials(data.testimonials);
      if (data.settings) setSettings((prev) => ({ ...prev, ...data.settings }));
      setSynced(true);
    } catch (err) {
      if (typeof console !== "undefined") {
        console.warn("CMS public content sync fell back to defaults:", err?.message || err);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshContent();

    const onFocus = () => {
      if (document.visibilityState === "visible") {
        refreshContent();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [refreshContent]);

  const value = useMemo(() => {
    const getServiceBySlug = (slug) => {
      const direct = services.find((s) => s.slug === slug);
      if (direct) return direct;
      if (slug === "video-editing") {
        const videoProd = services.find((s) => s.slug === "video-production");
        if (videoProd) {
          return {
            ...videoProd,
            slug: "video-editing",
            title: "Video Editing",
            short:
              "Reels editing services, ad video editing for brands, motion graphics, and snappy hooks crafted by our in-house creative studio in Chennai.",
          };
        }
      }
      const mapped = LEGACY_SERVICE_ALIASES[slug];
      return mapped ? services.find((s) => s.slug === mapped) : undefined;
    };

    const getProjectBySlug = (slug) => projects.find((p) => p.slug === slug);

    const whatsappUrl = `https://wa.me/${settings.whatsapp}?text=${encodeURIComponent(
      settings.whatsappMessage || defaultSite.whatsappMessage,
    )}`;
    const phoneUrl = `tel:${String(settings.phone || defaultSite.phone).replace(/[^\d+]/g, "")}`;
    const emailUrl = `mailto:${settings.email || defaultSite.email}`;

    return {
      services,
      projects,
      testimonials,
      settings,
      whatsappUrl,
      phoneUrl,
      emailUrl,
      loading,
      synced,
      refreshContent,
      getServiceBySlug,
      getProjectBySlug,
    };
  }, [services, projects, testimonials, settings, loading, synced, refreshContent]);

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent() {
  const ctx = useContext(ContentContext);
  if (!ctx) {
    throw new Error("useContent must be used inside ContentProvider");
  }
  return ctx;
}
