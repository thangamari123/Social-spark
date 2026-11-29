import { Instagram, Facebook, Linkedin } from "./BrandIcons";
import { useContent } from "../context/ContentContext";
import { cn } from "../utils/cn";

const networks = [
  { key: "instagram", label: "Instagram", icon: Instagram },
  { key: "facebook", label: "Facebook", icon: Facebook },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin },
];

export default function SocialLinks({ theme = "light", className }) {
  const { settings } = useContent();
  const dark = theme === "dark";
  return (
    <ul className={cn("flex items-center gap-2", className)}>
      {networks
        .filter(({ key }) => settings.socials?.[key])
        .map(({ key, label, icon: Icon }) => (
          <li key={key}>
            <a
              href={settings.socials[key]}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${settings.name} on ${label} (opens in a new tab)`}
              className={cn(
                "grid size-11 place-items-center rounded-full border transition-colors duration-300",
                dark
                  ? "border-white/15 text-white hover:border-spark hover:bg-spark hover:text-white"
                  : "border-ink/10 text-ink hover:border-ink hover:bg-ink hover:text-white",
              )}
            >
              <Icon size={18} />
            </a>
          </li>
        ))}
    </ul>
  );
}
