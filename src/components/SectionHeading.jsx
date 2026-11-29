import Reveal, { RevealItem } from "./Reveal";
import { cn } from "../utils/cn";

export default function SectionHeading({ id, eyebrow, title, description, align = "left", theme = "light", className }) {
  const dark = theme === "dark";
  const centered = align === "center";

  return (
    <Reveal stagger className={cn("max-w-3xl", centered && "mx-auto text-center", className)}>
      {eyebrow && (
        <RevealItem
          as="p"
          className={cn(
            "mb-5 inline-flex items-center gap-3 font-sub text-sm font-semibold tracking-[0.18em] uppercase",
            dark ? "text-spark-2" : "text-ink",
          )}
        >
          <span aria-hidden="true" className="h-px w-8 bg-spark" />
          {eyebrow}
        </RevealItem>
      )}
      <RevealItem as="h2" id={id} className={cn("text-h2 text-balance", dark ? "text-white" : "text-ink")}>
        {title}
      </RevealItem>
      {description && (
        <RevealItem
          as="p"
          className={cn("mt-5 text-lead text-pretty", dark ? "text-white/65" : "text-muted", centered && "mx-auto max-w-2xl")}
        >
          {description}
        </RevealItem>
      )}
    </Reveal>
  );
}
