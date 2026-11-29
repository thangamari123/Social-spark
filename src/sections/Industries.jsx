import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import SectionHeading from "../components/SectionHeading";
import Reveal, { RevealItem } from "../components/Reveal";
import { industries } from "../data/industries";

export default function Industries() {
  return (
    <section id="industries" aria-labelledby="industries-title" className="bg-paper py-20 md:py-28 lg:py-32">
      <div className="container-x">
        <SectionHeading
          id="industries-title"
          eyebrow="Industries We Work With"
          title="Industries We Serve - Different Businesses. One Goal. Growth."
          description="We provide specialized digital marketing for industries in Chennai:"
        />

        <Reveal stagger as="ul" className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {industries.map((industry, index) => {
            const Icon = industry.icon;
            const to = industry.slug ? `/industries/${industry.slug}` : "/#contact";
            const ctaLabel = industry.slug ? "Explore Industry" : "Discuss Your Industry";

            return (
              <RevealItem as="li" key={industry.title}>
                <article className="group relative flex h-full flex-col rounded-3xl border border-line bg-mist/60 p-7 shadow-soft transition-[transform,box-shadow,border-color,background-color] duration-500 ease-out-expo hover:-translate-y-1.5 hover:border-spark/40 hover:bg-paper hover:shadow-glow focus-within:border-spark/40 sm:p-8">
                  <div className="flex items-start justify-between">
                    <span className="grid size-14 place-items-center rounded-2xl bg-paper text-ink ring-1 ring-line transition-[background-color,color,box-shadow] duration-500 group-hover:bg-spark group-hover:text-white group-hover:ring-spark">
                      <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
                    </span>
                    <span aria-hidden="true" className="font-display text-sm font-medium text-ink/35 tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </div>

                  <h3 className="mt-8 text-h3">{industry.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{industry.description}</p>

                  <Link
                    to={to}
                    className="mt-auto inline-flex min-h-11 items-center gap-2 pt-6 font-sub text-[15px] font-semibold text-ink after:absolute after:inset-0 after:rounded-3xl after:content-['']"
                  >
                    {ctaLabel}
                    <span className="sr-only"> for {industry.title}</span>
                    {industry.slug ? (
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5"
                      />
                    ) : (
                      <ArrowUpRight
                        aria-hidden="true"
                        className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    )}
                  </Link>
                </article>
              </RevealItem>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
