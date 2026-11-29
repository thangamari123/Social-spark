import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "../utils/cn";

export default function ServiceCard({ service, index, className }) {
  const Icon = service.icon;

  return (
    <article
      className={cn(
        "group relative flex h-full flex-col rounded-3xl border border-line bg-paper p-7 shadow-soft transition-[transform,box-shadow,border-color] duration-500 ease-out-expo hover:-translate-y-1.5 hover:border-spark/40 hover:shadow-glow focus-within:border-spark/40 sm:p-8",
        className,
      )}
    >
      <div className="flex items-start justify-between">
        <span className="grid size-14 place-items-center rounded-2xl bg-mist text-ink ring-1 ring-line transition-[background-color,color,box-shadow] duration-500 group-hover:bg-spark group-hover:text-white group-hover:ring-spark">
          <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
        </span>
        {index != null && (
          <span aria-hidden="true" className="font-display text-sm font-medium text-ink/35 tabular-nums">
            {String(index + 1).padStart(2, "0")}
          </span>
        )}
      </div>

      <h3 className="mt-8 text-h3">{service.title}</h3>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">{service.short}</p>

      <Link
        to={`/services/${service.slug}`}
        className="mt-auto inline-flex min-h-11 items-center gap-2 pt-6 font-sub text-[15px] font-semibold text-ink after:absolute after:inset-0 after:rounded-3xl after:content-['']"
      >
        Learn More<span className="sr-only"> about {service.title}</span>
        <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5" />
      </Link>
    </article>
  );
}
