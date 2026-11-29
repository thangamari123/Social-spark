import { useRef } from "react";
import { motion, useInView } from "motion/react";
import SectionHeading from "../components/SectionHeading";
import Reveal, { EASE, RevealItem } from "../components/Reveal";
import useCountUp from "../hooks/useCountUp";
import { stats } from "../data/stats";
import { cn } from "../utils/cn";

const formatIndian = (num) => num.toLocaleString("en-IN");

function StatCard({ stat, featured }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const value = useCountUp(stat.value, { start: inView });

  return (
    <div
      ref={ref}
      className={cn(
        "relative flex h-full min-h-[175px] flex-col overflow-hidden rounded-2xl border p-4 sm:min-h-[210px] sm:rounded-3xl sm:p-5 xl:p-6",
        featured ? "border-ink bg-ink text-white" : "border-line bg-paper shadow-soft",
      )}
    >
      {featured && (
        <div aria-hidden="true" className="absolute -top-16 -right-16 size-48 rounded-full bg-spark/30 blur-3xl" />
      )}
      <p
        className={cn(
          "relative font-sub text-[11px] leading-snug font-semibold tracking-[0.1em] uppercase sm:text-xs",
          featured ? "text-spark-2" : "text-muted",
        )}
      >
        {stat.label}
      </p>
      <p
        className={cn(
          "relative mt-3 font-display text-[1.35rem] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap tabular-nums sm:mt-4 sm:text-[1.75rem] lg:text-[1.5rem] xl:text-[1.85rem]",
          featured ? "text-white" : "text-ink",
        )}
      >
        <span className="sr-only">
          {stat.prefix}
          {formatIndian(stat.value)}
          {stat.suffix}
        </span>
        <span aria-hidden="true">
          {stat.prefix}
          {formatIndian(value)}
          <span className={featured ? "text-spark-2" : "text-spark"}>{stat.suffix}</span>
        </span>
      </p>
      <p
        className={cn(
          "relative mt-2.5 text-xs leading-relaxed sm:mt-3 sm:text-sm",
          featured ? "text-white/70" : "text-muted",
        )}
      >
        {stat.note}
      </p>
      <div className="relative mt-auto pt-4 sm:pt-5">
        <div className={cn("relative h-1 overflow-hidden rounded-full", featured ? "bg-white/10" : "bg-line")}>
          <motion.span
            className="absolute inset-0 origin-left rounded-full bg-spark"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: inView ? 1 : 0 }}
            transition={{ duration: 1.6, ease: EASE, delay: 0.2 }}
          />
        </div>
      </div>
    </div>
  );
}

export default function Results() {
  return (
    <section id="numbers" aria-labelledby="results-title" className="bg-mist py-14 md:py-20 lg:py-24">
      <div className="container-x">
        <SectionHeading
          id="results-title"
          eyebrow="Our Numbers"
          title="We Let Our Work Speak."
          description="Every campaign is measured against real business goals. Here's what that adds up to so far."
        />

        <Reveal stagger className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-4 md:grid-cols-3 lg:mt-12 lg:grid-cols-5 lg:gap-5">
          {stats.map((stat, index) => (
            <RevealItem key={stat.label} className="min-w-0">
              <StatCard stat={stat} featured={index === 0} />
            </RevealItem>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
