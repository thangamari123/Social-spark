import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import BackLink from "../components/BackLink";
import CtaBand from "../components/CtaBand";
import ProjectCard from "../components/ProjectCard";
import Reveal, { EASE } from "../components/Reveal";
import Testimonials from "../sections/Testimonials";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";
import { projectCategories } from "../data/projects";
import { cn } from "../utils/cn";

const pad = (n) => String(n).padStart(2, "0");

export default function WorkPage() {
  const { projects, settings } = useContent();
  useDocumentTitle(`Our Work & Case Studies | ${settings.name}`);
  const [filter, setFilter] = useState("All");
  const countFor = (category) =>
    category === "All" ? projects.length : projects.filter((project) => project.category === category).length;
  const visible = filter === "All" ? projects : projects.filter((project) => project.category === filter);

  return (
    <>
      <section aria-labelledby="work-page-title" className="grain relative overflow-hidden bg-paper pt-24 pb-12 sm:pt-28 sm:pb-16 md:pt-36 md:pb-24">
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000,transparent_75%)]" />
        <div aria-hidden="true" className="absolute -top-32 -right-32 -z-10 size-[520px] rounded-full bg-spark/15 blur-3xl" />

        <div className="container-x">
          <BackLink to="/">Back to Home</BackLink>

          <Reveal stagger className="mt-6 max-w-3xl sm:mt-8">
            <p className="mb-3 inline-flex items-center gap-3 font-sub text-xs font-semibold tracking-[0.18em] text-ink uppercase sm:mb-4 sm:text-sm">
              <span aria-hidden="true" className="h-px w-8 bg-spark" />
              Our Work
            </p>
            <h1
              id="work-page-title"
              className="text-[clamp(1.375rem,2.8vw,2.75rem)] leading-[1.12] font-semibold tracking-[-0.03em] text-balance text-ink sm:leading-[1.08]"
            >
              Creative Work. Measurable Impact.
            </h1>
            <p className="mt-3 max-w-2xl text-lead text-pretty text-muted sm:mt-5">
              Explore all our campaigns, brand identities, websites, and video productions built to generate leads and
              grow businesses.
            </p>
          </Reveal>

          <Reveal className="mt-7 flex flex-col gap-3 border-b border-line pb-4 sm:mt-10 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-6">
            <div
              role="group"
              aria-label="Filter works by category"
              className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
            >
              {projectCategories.map((category) => {
                const active = filter === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setFilter(category)}
                    aria-pressed={active}
                    className={cn(
                      "relative isolate inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 font-sub text-xs font-medium transition-colors duration-300 sm:min-h-11 sm:gap-2 sm:px-5 sm:text-[15px]",
                      active ? "border-ink text-white" : "border-ink/10 bg-paper text-ink hover:border-ink/40",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="work-page-filter"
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

            <p aria-live="polite" className="shrink-0 font-sub text-xs font-medium text-muted sm:text-sm">
              Showing <span className="text-ink tabular-nums">{pad(visible.length)}</span>{" "}
              {visible.length === 1 ? "project" : "projects"}
            </p>
          </Reveal>

          <motion.ul layout className="mt-6 grid grid-cols-1 gap-3.5 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:mt-12 lg:grid-cols-3 lg:gap-6">
            <AnimatePresence mode="popLayout" initial={false}>
              {visible.map((project) => (
                <motion.li
                  key={project.slug}
                  layout
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ duration: 0.4, ease: EASE }}
                  className="h-[240px] sm:h-[360px] md:h-[390px] lg:h-[420px]"
                >
                  <ProjectCard project={project} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
        </div>
      </section>

      <Testimonials />

      <div className="bg-paper pt-20 md:pt-28">
        <CtaBand
          title="Want results like these for your brand?"
          text="Let's build a campaign and creative engine designed to deliver measurable leads and sales."
        />
      </div>
    </>
  );
}
