import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import SectionHeading from "../components/SectionHeading";
import Button from "../components/Button";
import Reveal, { EASE } from "../components/Reveal";
import { imageSizes, projectCategories } from "../data/projects";
import { useContent } from "../context/ContentContext";
import { cn } from "../utils/cn";

const pad = (n) => String(n).padStart(2, "0");

function FilterPills({ value, onChange, projects }) {
  const countFor = (category) =>
    category === "All" ? projects.length : projects.filter((project) => project.category === category).length;

  return (
    <div
      role="group"
      aria-label="Filter projects by category"
      className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
    >
      {projectCategories.map((category) => {
        const active = value === category;
        return (
          <button
            key={category}
            type="button"
            onClick={() => onChange(category)}
            aria-pressed={active}
            className={cn(
              "relative isolate inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-sub text-xs font-medium transition-colors duration-300 sm:min-h-11 sm:gap-2 sm:px-5 sm:text-[15px]",
              active ? "border-ink text-white" : "border-ink/10 bg-paper text-ink hover:border-ink/40",
            )}
          >
            {active && (
              <motion.span
                layoutId="portfolio-filter"
                aria-hidden="true"
                className="absolute -inset-px -z-10 rounded-full bg-ink"
                transition={{ type: "spring", stiffness: 380, damping: 32 }}
              />
            )}
            {category}
            <span aria-hidden="true" className={cn("text-[11px] tabular-nums sm:text-sm", active ? "text-spark-2" : "text-muted")}>
              {countFor(category)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Desktop (≥1024px): editorial index + sticky preview ---------- */
function ProjectIndex({ items }) {
  const [activeSlug, setActiveSlug] = useState(items[0]?.slug);
  const active = items.find((project) => project.slug === activeSlug) ?? items[0];
  const activeIndex = items.indexOf(active);

  if (!active) {
    return <p className="hidden py-10 text-sm text-muted lg:block">No projects found in this category.</p>;
  }

  return (
    <div className="hidden gap-10 lg:grid lg:grid-cols-12 xl:gap-16">
      <ul className="border-t border-line lg:col-span-7">
        <AnimatePresence mode="popLayout" initial={false}>
          {items.map((project, index) => {
            const isActive = project.slug === active.slug;
            return (
              <motion.li
                key={project.slug}
                layout
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: EASE }}
                className="relative border-b border-line"
              >
                <Link
                  to={`/work/${project.slug}`}
                  onMouseEnter={() => setActiveSlug(project.slug)}
                  onFocus={() => setActiveSlug(project.slug)}
                  className="group grid grid-cols-[3rem_1fr_auto] items-center gap-6 py-7"
                >
                  <span className={cn("font-sub text-sm font-semibold tabular-nums transition-colors", isActive ? "text-ink" : "text-muted")}>
                    {pad(index + 1)}
                  </span>
                  <span
                    className={cn(
                      "min-w-0 transition-transform duration-500 ease-out-expo",
                      isActive && "translate-x-2",
                    )}
                  >
                    <span
                      className={cn(
                        "block font-display text-[clamp(1.6rem,2.4vw,2.25rem)] leading-[1.1] font-semibold tracking-[-0.025em] text-balance transition-colors duration-300",
                        isActive ? "text-ink" : "text-ink/60",
                      )}
                    >
                      {project.title}
                    </span>
                    <span className="mt-2 flex items-center gap-2 text-[15px] text-muted">
                      {project.client}
                      <span aria-hidden="true" className="size-1 rounded-full bg-spark" />
                      {project.category}
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    className={cn(
                      "grid size-12 place-items-center rounded-full border transition-[background-color,border-color,color,transform] duration-500 ease-out-expo",
                      isActive ? "-rotate-45 border-spark bg-spark text-white" : "border-ink/15 text-ink",
                    )}
                  >
                    <ArrowRight className="size-5" />
                  </span>
                </Link>
                {isActive && (
                  <motion.span
                    layoutId="work-index-bar"
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-px h-0.5 bg-ink"
                    transition={{ type: "spring", stiffness: 380, damping: 34 }}
                  />
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      <div className="lg:col-span-5">
        <div className="sticky top-28">
          <Link
            to={`/work/${active.slug}`}
            tabIndex={-1}
            aria-hidden="true"
            className="group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-ink shadow-lift"
          >
            {items.map((project) => {
              const { width, height } = imageSizes[project.size] ?? imageSizes.square;
              return (
                <img
                  key={project.slug}
                  src={project.image}
                  alt=""
                  width={width}
                  height={height}
                  loading="lazy"
                  decoding="async"
                  className={cn(
                    "absolute inset-0 size-full object-cover transition-[opacity,transform] duration-700 ease-out-expo",
                    project.slug === active.slug ? "scale-100 opacity-100 group-hover:scale-[1.04]" : "scale-110 opacity-0",
                  )}
                />
              );
            })}
            <div className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/0 via-45% to-ink/20" />
            <div className="absolute inset-x-0 top-0 flex items-center justify-between p-5">
              <span className="rounded-full bg-white/90 px-3 py-1 font-sub text-sm font-semibold text-ink backdrop-blur">
                {active.category}
              </span>
              <span className="rounded-full bg-ink/60 px-3 py-1 font-sub text-sm font-medium text-white tabular-nums backdrop-blur">
                {pad(activeIndex + 1)} / {pad(items.length)}
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
              <span className="font-display text-2xl leading-tight font-semibold text-white">{active.client}</span>
              <span className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 font-sub text-sm font-semibold text-ink transition-colors group-hover:bg-spark group-hover:text-white">
                View case study <ArrowUpRight className="size-4" />
              </span>
            </div>
          </Link>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={active.slug}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="mt-5 text-[15px] leading-relaxed text-muted"
            >
              {active.short}
            </motion.p>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ---------- Mobile & tablet (<1024px): swipeable snap carousel ---------- */
function ProjectCarousel({ items }) {
  const trackRef = useRef(null);
  const frame = useRef(0);
  const [index, setIndex] = useState(0);
  const reduceMotion = useReducedMotion();
  const count = items.length;

  const stepWidth = (track) =>
    track.children.length > 1 ? track.children[1].offsetLeft - track.children[0].offsetLeft : track.children[0].offsetWidth;

  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const track = trackRef.current;
      if (!track?.children.length) return;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      const next = atEnd ? count - 1 : Math.round(track.scrollLeft / stepWidth(track));
      setIndex(Math.min(Math.max(next, 0), count - 1));
    });
  };

  const scrollToIndex = (target) => {
    const track = trackRef.current;
    if (!track?.children.length) return;
    const clamped = Math.min(Math.max(target, 0), count - 1);
    track.scrollTo({
      left: track.children[clamped].offsetLeft - track.children[0].offsetLeft,
      behavior: reduceMotion ? "instant" : "smooth",
    });
  };

  return (
    <div className="lg:hidden">
      <ul
        ref={trackRef}
        onScroll={onScroll}
        aria-label="Projects"
        className="scrollbar-none -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-3.5 overflow-x-auto overscroll-x-contain px-5 pb-1 sm:-mx-8 sm:scroll-px-8 sm:gap-5 sm:px-8 sm:pb-2"
      >
        {items.map((project, i) => {
          const { width, height } = imageSizes[project.size] ?? imageSizes.square;
          return (
            <motion.li
              key={project.slug}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: EASE, delay: Math.min(i, 3) * 0.06 }}
              className="w-[72%] shrink-0 snap-start sm:w-[calc(50%-0.625rem)]"
            >
              <article className="group relative flex h-full flex-col">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-ink shadow-soft sm:aspect-[4/5] sm:rounded-3xl">
                  <img
                    src={project.image}
                    alt={`${project.client}: ${project.title}`}
                    width={width}
                    height={height}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 size-full object-cover transition-transform duration-700 ease-out-expo group-active:scale-[1.03]"
                  />
                  <div aria-hidden="true" className="absolute inset-x-0 top-0 flex items-center justify-between p-2.5 sm:p-4">
                    <span className="rounded-full bg-white/90 px-2.5 py-0.5 font-sub text-xs font-semibold text-ink backdrop-blur sm:px-3 sm:py-1 sm:text-sm">
                      {project.category}
                    </span>
                    <span className="grid size-8 place-items-center rounded-full bg-ink/60 font-sub text-xs font-semibold text-white tabular-nums backdrop-blur sm:size-11 sm:text-sm">
                      {pad(i + 1)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col px-0.5 pt-3 sm:px-1 sm:pt-5">
                  <p className="font-sub text-[11px] font-semibold tracking-[0.12em] text-muted uppercase sm:text-sm sm:tracking-[0.14em]">{project.client}</p>
                  <h3 className="mt-1 text-base leading-snug text-balance sm:mt-2 sm:text-xl sm:leading-tight md:text-2xl">{project.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted sm:mt-2 sm:text-[15px]">{project.short}</p>
                  <Link
                    to={`/work/${project.slug}`}
                    className="mt-auto inline-flex min-h-10 items-center gap-1.5 pt-2 font-sub text-xs font-semibold text-ink after:absolute after:inset-0 after:content-[''] sm:min-h-11 sm:pt-3 sm:text-[15px]"
                  >
                    View Project<span className="sr-only">: {project.title}</span>
                    <ArrowUpRight aria-hidden="true" className="size-3.5 sm:size-4" />
                  </Link>
                </div>
              </article>
            </motion.li>
          );
        })}
      </ul>

      {count > 1 && (
        <div className="mt-4 flex items-center gap-3 sm:mt-6 sm:gap-4">
          <div aria-hidden="true" className="relative h-0.5 flex-1 overflow-hidden rounded-full bg-line">
            <span
              className="absolute inset-0 origin-left rounded-full bg-ink transition-transform duration-500 ease-out-expo"
              style={{ transform: `scaleX(${(index + 1) / count})` }}
            />
          </div>
          <span className="font-sub text-xs font-medium text-muted tabular-nums sm:text-sm">
            {pad(index + 1)} / {pad(count)}
          </span>
          <div className="flex gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => scrollToIndex(index - 1)}
              disabled={index === 0}
              aria-label="Previous project"
              className="grid size-10 place-items-center rounded-full border border-ink/15 text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:opacity-35 disabled:hover:border-ink/15 disabled:hover:bg-transparent disabled:hover:text-ink sm:size-12"
            >
              <ArrowLeft aria-hidden="true" className="size-4 sm:size-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollToIndex(index + 1)}
              disabled={index === count - 1}
              aria-label="Next project"
              className="grid size-10 place-items-center rounded-full border border-ink/15 text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white disabled:opacity-35 disabled:hover:border-ink/15 disabled:hover:bg-transparent disabled:hover:text-ink sm:size-12"
            >
              <ArrowRight aria-hidden="true" className="size-4 sm:size-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Portfolio() {
  const { projects } = useContent();
  const [filter, setFilter] = useState("All");
  const visible = filter === "All" ? projects : projects.filter((project) => project.category === filter);

  return (
    <section id="work" aria-labelledby="work-title" className="overflow-x-clip bg-paper py-12 sm:py-20 md:py-28 lg:py-32">
      <div className="container-x">
        <div className="flex flex-col gap-4 sm:gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <SectionHeading
              id="work-title"
              eyebrow="Our Work"
              title="Creative Work. Measurable Impact."
              description="A selection of campaigns, brands and digital experiences built to perform. Filter by what you're interested in."
            />
          </div>
          <Reveal className="w-full shrink-0 sm:w-auto">
            <Button to="/work" variant="dark" icon={ArrowUpRight} className="h-11 w-full px-5 text-sm sm:h-12 sm:w-auto sm:px-6 sm:text-[15px]">
              View All Works
            </Button>
          </Reveal>
        </div>

        <Reveal className="mt-6 flex flex-col gap-3 border-b border-line pb-5 sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-8 lg:mb-4 lg:border-b-0 lg:pb-6">
          <FilterPills value={filter} onChange={setFilter} projects={projects} />
          <p aria-live="polite" className="shrink-0 font-sub text-xs font-medium text-muted sm:text-sm">
            Showing <span className="text-ink tabular-nums">{pad(visible.length)}</span>{" "}
            {visible.length === 1 ? "project" : "projects"}
          </p>
        </Reveal>

        <Reveal className="mt-5 sm:mt-8 lg:mt-0">
          <ProjectIndex items={visible} />
          <ProjectCarousel key={filter} items={visible} />
        </Reveal>
      </div>
    </section>
  );
}
