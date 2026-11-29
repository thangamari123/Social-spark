import { useParams } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import BackLink from "../components/BackLink";
import Button from "../components/Button";
import CtaBand from "../components/CtaBand";
import Reveal, { RevealItem } from "../components/Reveal";
import SectionHeading from "../components/SectionHeading";
import NotFound from "./NotFound";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";
import { getIndustry, industries } from "../data/industries";
import { approach } from "../data/approach";
import { WhatsApp } from "../components/BrandIcons";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";

export default function IndustryDetail() {
  const { slug } = useParams();
  const { settings, whatsappUrl } = useContent();
  const industry = getIndustry(slug);
  useDocumentTitle(industry ? `${industry.title} Digital Marketing in Chennai | ${settings.name}` : null);

  if (!industry) return <NotFound />;

  const Icon = industry.icon;
  const related = industries.filter((item) => item.slug && item.slug !== industry.slug).slice(0, 3);

  return (
    <>
      <section aria-labelledby="industry-title" className="grain relative overflow-hidden bg-mist pt-28 pb-16 md:pt-36 md:pb-24">
        <div aria-hidden="true" className="absolute -top-32 -right-32 -z-10 size-[520px] rounded-full bg-spark/20 blur-3xl" />
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000,transparent_80%)]" />

        <div className="container-x">
          <BackLink to="/#industries">All industries</BackLink>

          <Reveal stagger className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <RevealItem className="flex items-center gap-4">
                <span className="grid size-14 place-items-center rounded-2xl bg-ink text-spark">
                  <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
                </span>
                <span className="font-sub text-sm font-semibold tracking-[0.18em] text-ink uppercase">
                  Industry Focus
                </span>
              </RevealItem>
              <RevealItem
                as="h1"
                id="industry-title"
                className="mt-6 text-[clamp(1.5rem,2.8vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance"
              >
                {industry.title}
              </RevealItem>
              <RevealItem as="p" className="mt-6 max-w-2xl text-lead text-pretty text-muted">
                {industry.description}
              </RevealItem>
            </div>
            <RevealItem className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-end">
              <Button to="/#contact" size="lg" icon={ArrowUpRight}>
                Book Free Consultation
              </Button>
              <Button href={whatsappUrl} target="_blank" rel="noopener noreferrer" size="lg" variant="outline">
                <WhatsApp size={18} /> WhatsApp Us
              </Button>
            </RevealItem>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="industry-overview-title" className="bg-paper py-20 md:py-28">
        <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-7">
            <h2 id="industry-overview-title" className="text-h2 text-balance">
              How we help {industry.title.toLowerCase()} grow
            </h2>
            <p className="mt-6 text-lead text-pretty">{industry.overview}</p>

            <h3 className="mt-12 font-sub text-sm font-semibold tracking-[0.18em] text-ink uppercase">
              Key deliverables
            </h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {industry.highlights.map((item) => (
                <li key={item} className="flex items-start gap-3 rounded-2xl border border-line bg-mist/60 p-4 text-[15px] text-ink">
                  <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-spark text-white">
                    <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </Reveal>

          <Reveal className="lg:col-span-5" delay={0.1}>
            <aside aria-labelledby="industry-process-title" className="grain relative overflow-hidden rounded-3xl bg-ink p-7 text-white sm:p-9 lg:sticky lg:top-28">
              <div aria-hidden="true" className="pointer-events-none absolute -right-20 -bottom-20 size-64 rounded-full bg-spark/25 blur-3xl" />
              <h3 id="industry-process-title" className="relative text-h3 text-white">
                How we work together
              </h3>
              <ol className="relative mt-6 space-y-5">
                {approach.map((item) => (
                  <li key={item.step} className="flex gap-4">
                    <span className="grid h-9 shrink-0 place-items-center rounded-full bg-spark px-3.5 font-sub text-sm font-semibold text-white tabular-nums">
                      {item.step}
                    </span>
                    <span>
                      <span className="block font-display text-lg font-semibold">{item.title}</span>
                      <span className="mt-1 block text-[15px] leading-relaxed text-white/70">{item.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <Button to="/#contact" size="lg" icon={ArrowUpRight} className="relative mt-8 w-full">
                Get a Custom Strategy
              </Button>
            </aside>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="related-industries-title" className="bg-mist py-20 md:py-28">
        <div className="container-x">
          <SectionHeading id="related-industries-title" eyebrow="More Sectors" title="Other industries we serve" />
          <Reveal stagger as="ul" className="mt-12 grid gap-5 md:grid-cols-3 lg:gap-6">
            {related.map((item) => {
              const RelIcon = item.icon;
              return (
                <RevealItem as="li" key={item.slug}>
                  <article className="group relative flex h-full flex-col rounded-3xl border border-line bg-paper p-7 shadow-soft transition-[transform,box-shadow,border-color] duration-500 ease-out-expo hover:-translate-y-1.5 hover:border-spark/40 hover:shadow-glow sm:p-8">
                    <span className="grid size-14 place-items-center rounded-2xl bg-mist text-ink ring-1 ring-line transition-colors duration-500 group-hover:bg-spark group-hover:text-white group-hover:ring-spark">
                      <RelIcon aria-hidden="true" className="size-6" strokeWidth={1.75} />
                    </span>
                    <h3 className="mt-8 text-h3">{item.title}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-muted">{item.description}</p>
                    <Link
                      to={`/industries/${item.slug}`}
                      className="mt-auto inline-flex min-h-11 items-center gap-2 pt-6 font-sub text-[15px] font-semibold text-ink after:absolute after:inset-0 after:rounded-3xl after:content-['']"
                    >
                      Explore Industry
                      <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-500 ease-out-expo group-hover:translate-x-1.5" />
                    </Link>
                  </article>
                </RevealItem>
              );
            })}
          </Reveal>
        </div>
      </section>

      <div className="bg-mist">
        <CtaBand
          title="Ready to grow your business in Chennai?"
          text="Tell us about your market and goals. We'll map out a tailored lead generation and marketing plan."
        />
      </div>
    </>
  );
}
