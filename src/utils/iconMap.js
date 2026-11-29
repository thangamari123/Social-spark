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

export const SERVICE_ICONS = {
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

export function resolveServiceIcon(iconName, fallbackIcon) {
  if (iconName && SERVICE_ICONS[iconName]) return SERVICE_ICONS[iconName];
  return fallbackIcon || Sparkles;
}
