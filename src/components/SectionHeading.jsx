import Reveal, { RevealItem } from "./Reveal";
import { cn } from "../utils/cn";

export default function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = "left",
  theme = "light",
  compactMobile = false,
  className,
}) {
  const dark = theme === "dark";
  const centered = align === "center";

  return (
    <Reveal stagger className={cn("max-w-3xl", centered && "mx-auto text-center", className)}>
      {eyebrow && (
        <RevealItem
          as="p"
          className={cn(
            "inline-flex items-center gap-3 font-sub font-semibold tracking-[0.18em] uppercase",
            compactMobile ? "mb-3 text-xs sm:mb-5 sm:text-sm" : "mb-5 text-sm",
            dark ? "text-spark-2" : "text-ink",
          )}
        >
          <span aria-hidden="true" className="h-px w-8 bg-spark" />
          {eyebrow}
        </RevealItem>
      )}
      <RevealItem
        as="h2"
        id={id}
        className={cn(
          "text-h2 text-balance",
          compactMobile && "max-sm:text-[1.25rem] max-sm:leading-[1.18]",
          dark ? "text-white" : "text-ink",
        )}
      >
        {title}
      </RevealItem>
      {description && (
        <RevealItem
          as="p"
          className={cn(
            "text-pretty",
            compactMobile ? "mt-3 text-sm leading-relaxed sm:mt-5 sm:text-lead" : "mt-5 text-lead",
            dark ? "text-white/65" : "text-muted",
            centered && "mx-auto max-w-2xl",
          )}
        >
          {description}
        </RevealItem>
      )}
    </Reveal>
  );
}
