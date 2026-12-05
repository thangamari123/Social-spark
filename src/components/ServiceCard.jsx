import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "../utils/cn";
import { isBrandServiceIcon } from "../utils/iconMap";

export default function ServiceCard({ service, index, className }) {
  const Icon = service.icon;
  const isBrandIcon = isBrandServiceIcon(service.iconName);

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-2xl border border-line bg-paper p-5 shadow-soft transition-[transform,box-shadow,border-color] duration-500 ease-out-expo hover:-translate-y-1.5 hover:border-spark/40 hover:shadow-glow focus-within:border-spark/40 sm:rounded-3xl sm:p-7 lg:p-8",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "grid size-12 shrink-0 place-items-center rounded-xl bg-mist text-ink ring-1 ring-line transition-[background-color,color,box-shadow] duration-500 sm:size-14 sm:rounded-2xl",
            isBrandIcon
              ? "group-hover:bg-paper group-hover:ring-spark/40"
              : "group-hover:bg-spark group-hover:text-white group-hover:ring-spark",
          )}
        >
          <Icon aria-hidden="true" className={isBrandIcon ? "size-6 sm:size-7" : "size-5 sm:size-6"} strokeWidth={1.75} />
        </span>
        {index != null && (
          <span aria-hidden="true" className="font-display text-sm font-medium text-ink/35 tabular-nums">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
      </div>

      <h3 className="mt-5 text-h3 sm:mt-8">{service.title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-3 sm:text-[15px]">{service.short}</p>

      {service.image && (
        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-mist">
          <img src={service.image} alt={service.title} loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
        </div>
      )}

      <Link
        to={`/services/${service.slug}`}
        className="mt-auto inline-flex min-h-11 items-center gap-2 pt-4 font-sub text-sm font-semibold text-ink after:absolute after:inset-0 after:rounded-2xl after:content-[''] sm:pt-6 sm:text-[15px] sm:after:rounded-3xl"
      >
        Learn More<span className="sr-only"> about {service.title}</span>
        <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5" />
      </Link>
    </article>
  );
}
