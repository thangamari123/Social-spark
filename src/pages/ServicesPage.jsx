import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import BackLink from "../components/BackLink";
import Button from "../components/Button";
import CtaBand from "../components/CtaBand";
import Reveal, { EASE } from "../components/Reveal";
import { WhatsApp } from "../components/BrandIcons";
import Faq from "../sections/Faq";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";
import { cn } from "../utils/cn";
import { isBrandServiceIcon } from "../utils/iconMap";

const serviceCategories = [
  { label: "All", slugs: null },
  { label: "Paid Ads & Leads", slugs: ["meta-ads", "google-ads", "lead-generation"] },
  { label: "Social & Video", slugs: ["social-media-marketing", "video-production", "branding-design"] },
  { label: "Web & SEO", slugs: ["seo", "website-development", "google-business-profile"] },
];

const pad = (n) => String(n).padStart(2, "0");

export default function ServicesPage() {
  const { services, settings, whatsappUrl } = useContent();
  useDocumentTitle(`Digital Marketing Services in Chennai | ${settings.name}`);
  const [activeCategory, setActiveCategory] = useState("All");

  const selected = serviceCategories.find((c) => c.label === activeCategory);
  const visibleServices = selected?.slugs
    ? services.filter((s) => selected.slugs.includes(s.slug))
    : services;

  return (
    <>
      <section aria-labelledby="services-page-title" className="grain relative overflow-hidden bg-paper pt-24 pb-14 sm:pt-28 sm:pb-16 md:pt-36 md:pb-24">
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000,transparent_75%)]" />
        <div aria-hidden="true" className="absolute -top-32 -right-32 -z-10 size-[520px] rounded-full bg-spark/15 blur-3xl" />

        <div className="container-x">
          <BackLink to="/">Back to Home</BackLink>

          <Reveal stagger className="mt-6 grid gap-6 sm:mt-8 sm:gap-8 lg:grid-cols-12 lg:items-end">
            <div className="min-w-0 lg:col-span-8">
              <p className="mb-3 inline-flex items-center gap-3 font-sub text-xs font-semibold tracking-[0.18em] text-ink uppercase sm:mb-4 sm:text-sm">
                <span aria-hidden="true" className="h-px w-8 bg-spark" />
                What We Do
              </p>
              <h1
                id="services-page-title"
                className="text-[clamp(1.375rem,2.8vw,2.75rem)] leading-[1.12] font-semibold tracking-[-0.03em] text-balance text-ink sm:leading-[1.08]"
              >
                Digital Marketing Services in Chennai - Everything Your Brand Needs to Grow
              </h1>
              <p className="mt-4 max-w-2xl text-lead text-pretty text-muted sm:mt-5">
                Strategy, creative production, paid ads, SEO, and custom websites under one roof—built to generate
                quality leads and measurable ROI.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-span-4 lg:justify-end">
              <Button to="/#contact" size="lg" icon={ArrowUpRight} className="h-12 w-full px-6 text-[15px] sm:h-14 sm:w-auto sm:px-8 sm:text-base">
                Book Free Consultation
              </Button>
              <Button href={whatsappUrl} target="_blank" rel="noopener noreferrer" size="lg" variant="outline" className="h-12 w-full px-6 text-[15px] sm:h-14 sm:w-auto sm:px-8 sm:text-base">
                <WhatsApp size={18} />
                WhatsApp Us
              </Button>
            </div>
          </Reveal>

          <Reveal className="mt-10 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div
              role="group"
              aria-label="Filter services by category"
              className="scrollbar-none -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
            >
              {serviceCategories.map((category) => {
                const active = activeCategory === category.label;
                const count = category.slugs ? category.slugs.length : services.length;
                return (
                  <button
                    key={category.label}
                    type="button"
                    onClick={() => setActiveCategory(category.label)}
                    aria-pressed={active}
                    className={cn(
                      "relative isolate inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full border px-4 font-sub text-sm font-medium transition-colors duration-300 sm:px-5 sm:text-[15px]",
                      active ? "border-ink text-white" : "border-ink/10 bg-paper text-ink hover:border-ink/40",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="services-page-filter"
                        aria-hidden="true"
                        className="absolute -inset-px -z-10 rounded-full bg-ink"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    {category.label}
                    <span aria-hidden="true" className={cn("text-xs tabular-nums sm:text-sm", active ? "text-spark-2" : "text-muted")}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <p aria-live="polite" className="shrink-0 font-sub text-sm font-medium text-muted">
              Showing <span className="text-ink tabular-nums">{pad(visibleServices.length)}</span>{" "}
              {visibleServices.length === 1 ? "service" : "services"}
            </p>
          </Reveal>

          <motion.ul layout className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:mt-12 lg:grid-cols-3 lg:gap-6">
            <AnimatePresence mode="popLayout" initial={false}>
              {visibleServices.map((service, index) => {
                const Icon = service.icon;
                const isBrandIcon = isBrandServiceIcon(service.iconName);
                return (
                  <motion.li
                    key={service.slug}
                    layout
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.4, ease: EASE }}
                    className="min-w-0"
                  >
                    <article className="group relative flex h-full flex-col rounded-2xl border border-line bg-mist/60 p-5 shadow-soft transition-[transform,box-shadow,border-color,background-color] duration-500 ease-out-expo hover:-translate-y-1.5 hover:border-spark/40 hover:bg-paper hover:shadow-glow focus-within:border-spark/40 sm:rounded-3xl sm:p-8">
                      <div className="flex items-start justify-between gap-3">
                        <span
                          className={cn(
                            "grid size-12 shrink-0 place-items-center rounded-xl bg-paper text-ink ring-1 ring-line transition-[background-color,color,box-shadow] duration-500 sm:size-14 sm:rounded-2xl",
                            isBrandIcon
                              ? "group-hover:bg-paper group-hover:ring-spark/40"
                              : "group-hover:bg-spark group-hover:text-white group-hover:ring-spark",
                          )}
                        >
                          <Icon aria-hidden="true" className={isBrandIcon ? "size-6 sm:size-7" : "size-5 sm:size-6"} strokeWidth={1.75} />
                        </span>
                        <span aria-hidden="true" className="font-display text-sm font-medium text-ink/35 tabular-nums">
                          {pad(index + 1)}
                        </span>
                      </div>

                      <h2 className="mt-5 text-h3 sm:mt-7">{service.title}</h2>
                      <p className="mt-2 text-sm leading-relaxed text-muted sm:mt-3 sm:text-[15px]">{service.short}</p>

                      {service.image && (
                        <div className="mt-4 overflow-hidden rounded-xl border border-line bg-paper">
                          <img src={service.image} alt={service.title} loading="lazy" decoding="async" className="aspect-[16/9] w-full object-cover" />
                        </div>
                      )}

                      <ul className="mt-4 space-y-2 border-t border-line/80 pt-4 sm:mt-5 sm:pt-5">
                        {service.deliverables.slice(0, 3).map((item) => (
                          <li key={item} className="flex items-start gap-2.5 text-sm text-body">
                            <span className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-spark/15 text-spark">
                              <Check aria-hidden="true" className="size-2.5" strokeWidth={3} />
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-auto flex flex-wrap items-center gap-4 pt-4 sm:pt-6">
                        <Link
                          to={`/services/${service.slug}`}
                          className="inline-flex min-h-11 items-center gap-2 font-sub text-sm font-semibold text-ink after:absolute after:inset-0 after:rounded-2xl after:content-[''] sm:text-[15px] sm:after:rounded-3xl"
                        >
                          Learn More<span className="sr-only"> about {service.title}</span>
                          <ArrowRight
                            aria-hidden="true"
                            className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5"
                          />
                        </Link>
                      </div>
                    </article>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </motion.ul>
        </div>
      </section>

      <Faq />

      <div className="bg-mist">
        <CtaBand
          title="Not sure which service fits best?"
          text="Tell us your business goals and we'll recommend the right mix of Meta Ads, Google Ads, SEO, video, and web."
        />
      </div>
    </>
  );
}
