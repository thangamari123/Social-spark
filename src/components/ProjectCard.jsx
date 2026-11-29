import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { imageSizes } from "../data/projects";
import { cn } from "../utils/cn";

// On hover-capable devices the info block rests lower with the description and link hidden,
// then slides up on hover/focus. On touch devices all info is always visible.
const slide =
  "transition-transform duration-500 ease-out-expo can-hover:translate-y-24 can-hover:group-hover:translate-y-0 can-hover:group-focus-within:translate-y-0";
const reveal =
  "transition-opacity duration-500 can-hover:opacity-0 can-hover:group-hover:opacity-100 can-hover:group-focus-within:opacity-100";

export default function ProjectCard({ project, className }) {
  const { width, height } = imageSizes[project.size] ?? imageSizes.square;

  return (
    <article className={cn("group relative isolate h-full overflow-hidden rounded-2xl bg-ink shadow-soft sm:rounded-3xl", className)}>
      <img
        src={project.image}
        alt={`${project.client}: ${project.title}`}
        width={width}
        height={height}
        loading="lazy"
        decoding="async"
        className="absolute inset-0 size-full object-cover transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.06]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-ink from-5% via-ink/70 via-40% to-ink/0 to-75%"
      />

      <div className="absolute top-0 left-0 p-3.5 sm:p-5">
        <span className="inline-flex rounded-full bg-white/90 px-2.5 py-0.5 font-sub text-xs font-semibold text-ink backdrop-blur sm:px-3 sm:py-1 sm:text-sm">
          {project.category}
        </span>
      </div>

      <div className={cn("absolute inset-x-0 bottom-0 p-4 sm:p-6", slide)}>
        <p className="font-sub text-xs font-semibold tracking-[0.12em] text-spark-2 uppercase sm:text-sm sm:tracking-[0.14em]">{project.client}</p>
        <h3 className="mt-1 text-lg leading-tight text-balance text-white sm:mt-2 sm:text-xl md:text-2xl">{project.title}</h3>
        <p className={cn("mt-1 line-clamp-2 text-xs leading-relaxed text-white/75 sm:mt-2 sm:text-sm md:text-[15px]", reveal)}>{project.short}</p>
        <Link
          to={`/work/${project.slug}`}
          className={cn(
            "mt-1.5 inline-flex min-h-10 items-center gap-1.5 font-sub text-xs font-semibold text-white after:absolute after:inset-0 after:content-[''] sm:mt-3 sm:min-h-11 sm:text-[15px]",
            reveal,
          )}
        >
          View Project<span className="sr-only">: {project.title}</span>
          <ArrowUpRight aria-hidden="true" className="size-3.5 transition-transform duration-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:size-4" />
        </Link>
      </div>
    </article>
  );
}
