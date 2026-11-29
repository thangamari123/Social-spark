import { useParams } from "react-router-dom";
import { ArrowUpRight, Check } from "lucide-react";
import BackLink from "../components/BackLink";
import Button from "../components/Button";
import CtaBand from "../components/CtaBand";
import Reveal, { RevealItem } from "../components/Reveal";
import SectionHeading from "../components/SectionHeading";
import ServiceCard from "../components/ServiceCard";
import { WhatsApp } from "../components/BrandIcons";
import NotFound from "./NotFound";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";
import { approach } from "../data/approach";
import { isBrandServiceIcon } from "../utils/iconMap";

export default function ServiceDetail() {
  const { slug } = useParams();
  const { services, settings, whatsappUrl, getServiceBySlug } = useContent();
  const service = getServiceBySlug(slug);
  useDocumentTitle(service ? `${service.title} | ${settings.name}` : null);

  if (!service) return <NotFound />;

  const Icon = service.icon;
  const isBrandIcon = isBrandServiceIcon(service.iconName);
  const index = services.findIndex((s) => s.slug === service.slug);
  const safeIndex = index >= 0 ? index : 0;
  const related =
    services.length > 1
      ? [1, 2, 3]
          .slice(0, Math.min(3, services.length - 1))
          .map((offset) => services[(safeIndex + offset) % services.length])
      : [];
  const contactLink = service.ctaLink || `/?service=${service.slug}#contact`;

  return (
    <>
      <section aria-labelledby="service-title" className="grain relative overflow-hidden bg-mist pt-28 pb-16 md:pt-36 md:pb-24">
        <div aria-hidden="true" className="absolute -top-32 -right-32 -z-10 size-[520px] rounded-full bg-spark/20 blur-3xl" />
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000,transparent_80%)]" />

        <div className="container-x">
          <BackLink to="/services">All services</BackLink>

          <Reveal stagger className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <RevealItem className="flex items-center gap-4">
                <span
                  className={
                    isBrandIcon
                      ? "grid size-14 place-items-center rounded-2xl bg-paper ring-1 ring-line shadow-soft"
                      : "grid size-14 place-items-center rounded-2xl bg-ink text-spark"
                  }
                >
                  <Icon aria-hidden="true" className={isBrandIcon ? "size-7" : "size-6"} strokeWidth={1.75} />
                </span>
                <span className="font-sub text-sm font-semibold tracking-[0.18em] text-ink uppercase">Service</span>
              </RevealItem>
              <RevealItem
                as="h1"
                id="service-title"
                className="mt-6 text-[clamp(1.5rem,2.8vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance"
              >
                {service.title}
              </RevealItem>
              <RevealItem as="p" className="mt-6 max-w-2xl text-lead text-pretty text-muted">
                {service.short}
              </RevealItem>
            </div>
            <RevealItem className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:flex-col lg:items-end">
              <Button to={contactLink} size="lg" icon={ArrowUpRight}>
                {service.ctaText || "Start a Project"}
              </Button>
              <Button href={whatsappUrl} target="_blank" rel="noopener noreferrer" size="lg" variant="outline">
                <WhatsApp size={18} /> Ask on WhatsApp
              </Button>
            </RevealItem>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="overview-title" className="bg-paper py-20 md:py-28">
        <div className="container-x grid gap-14 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-7">
            <h2 id="overview-title" className="text-h2 text-balance">
              How we approach it
            </h2>
            {service.image && (
              <div className="mt-6 overflow-hidden rounded-3xl border border-line bg-mist">
                <img src={service.image} alt={service.title} className="aspect-[16/9] w-full object-cover" />
              </div>
            )}
            <p className="mt-6 text-lead text-pretty">{service.description}</p>

            <h3 className="mt-12 font-sub text-sm font-semibold tracking-[0.18em] text-ink uppercase">What&apos;s included</h3>
            <ul className="mt-5 grid gap-3 sm:grid-cols-2">
              {service.deliverables.map((item) => (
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
            <aside aria-labelledby="process-title" className="grain relative overflow-hidden rounded-3xl bg-ink p-7 text-white sm:p-9 lg:sticky lg:top-28">
              <div aria-hidden="true" className="pointer-events-none absolute -right-20 -bottom-20 size-64 rounded-full bg-spark/25 blur-3xl" />
              <h3 id="process-title" className="relative text-h3 text-white">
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
              <Button to={contactLink} size="lg" icon={ArrowUpRight} className="relative mt-8 w-full">
                Get a Proposal
              </Button>
            </aside>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="related-services-title" className="bg-mist py-20 md:py-28">
        <div className="container-x">
          <SectionHeading id="related-services-title" eyebrow="Explore more" title="Related services" />
          <Reveal stagger as="ul" className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {related.map((item) => (
              <RevealItem as="li" key={item.slug}>
                <ServiceCard service={item} />
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <div className="bg-mist">
        <CtaBand
          to={contactLink}
          title={`Let's talk ${service.title.toLowerCase()}.`}
          text="Tell us where you are and where you want to be. We'll come back with a clear, honest plan."
        />
      </div>
    </>
  );
}
