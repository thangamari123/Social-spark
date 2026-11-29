import {
  BarChart3,
  Camera,
  Clapperboard,
  Code2,
  Globe,
  Layers,
  Magnet,
  MapPin,
  Megaphone,
  MousePointerClick,
  PenTool,
  Search,
  Share2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { GoogleAds, LeadGeneration, Meta, SocialMediaMarketing, ContentCreation, SeoIcon, WebsiteDevelopment, GoogleBusinessProfile, BrandingDesign } from "../components/BrandIcons";

export const SERVICE_ICONS = {
  Meta,
  GoogleAds,
  LeadGeneration,
  SocialMediaMarketing,
  ContentCreation,
  SeoIcon,
  WebsiteDevelopment,
  GoogleBusinessProfile,
  BrandingDesign,
  Megaphone,
  MousePointerClick,
  Magnet,
  Share2,
  Clapperboard,
  Search,
  Code2,
  MapPin,
  PenTool,
  Sparkles,
  TrendingUp,
  Layers,
  Globe,
  Camera,
  BarChart3,
};

export const SERVICE_ICON_OPTIONS = Object.keys(SERVICE_ICONS).map((name) => ({
  name,
  icon: SERVICE_ICONS[name],
}));

const BRAND_SERVICE_ICONS = new Set(["GoogleAds", "Meta", "LeadGeneration", "SocialMediaMarketing", "ContentCreation", "SeoIcon", "WebsiteDevelopment", "GoogleBusinessProfile", "BrandingDesign"]);

export function isBrandServiceIcon(iconName) {
  return BRAND_SERVICE_ICONS.has(iconName);
}

export function resolveServiceIcon(iconName, fallbackIcon) {
  if (iconName && SERVICE_ICONS[iconName]) return SERVICE_ICONS[iconName];
  return fallbackIcon || Sparkles;
}
