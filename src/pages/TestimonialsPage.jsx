import { useCallback, useState } from "react";
import { ArrowUpRight, Quote } from "lucide-react";
import BackLink from "../components/BackLink";
import Button from "../components/Button";
import CtaBand from "../components/CtaBand";
import Reveal, { RevealItem } from "../components/Reveal";
import SectionHeading from "../components/SectionHeading";
import TestimonialPhone from "../components/TestimonialPhone";
import { WhatsApp } from "../components/BrandIcons";
import TrustedClients from "../sections/TrustedClients";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";
import { cn } from "../utils/cn";

const initialsOf = (name) =>
  name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

export default function TestimonialsPage() {
  const { testimonials, settings, whatsappUrl } = useContent();
  useDocumentTitle(`Client Testimonials & Reviews | ${settings.name}`);
  const [playingId, setPlayingId] = useState(null);

  const handlePlayingChange = useCallback((id, isPlaying) => {
    setPlayingId((current) => (isPlaying ? id : current === id ? null : current));
  }, []);

  const lastRowStart = testimonials.length - (testimonials.length % 3 || 3);

  return (
    <>
      <section aria-labelledby="testimonials-page-title" className="grain relative overflow-hidden bg-paper pt-24 pb-10 sm:pt-28 sm:pb-14 md:pt-36 md:pb-20">
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000,transparent_75%)]" />
        <div aria-hidden="true" className="absolute -top-32 -right-32 -z-10 size-[520px] rounded-full bg-spark/15 blur-3xl" />

        <div className="container-x">
          <BackLink to="/">Back to Home</BackLink>

          <Reveal stagger className="mt-6 grid gap-5 sm:mt-8 sm:gap-8 lg:grid-cols-12 lg:items-end">
            <div className="min-w-0 lg:col-span-8">
              <p className="mb-3 inline-flex items-center gap-3 font-sub text-xs font-semibold tracking-[0.18em] text-ink uppercase sm:mb-4 sm:text-sm">
                <span aria-hidden="true" className="h-px w-8 bg-spark" />
                Client Stories
              </p>
              <h1
                id="testimonials-page-title"
                className="text-[clamp(1.25rem,2.8vw,2.75rem)] leading-[1.15] font-semibold tracking-[-0.03em] text-balance text-ink sm:leading-[1.08]"
              >
                Don&apos;t Just Take <span className="text-gradient-spark">Our Word</span> For It.
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-pretty text-muted sm:mt-5 sm:text-lead">
                Real clients. Real experiences. Real growth from businesses we partner with on Meta Ads, Google Ads,
                websites, branding, and video production.
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-span-4 lg:justify-end">
              <Button to="/#contact" size="lg" icon={ArrowUpRight} className="h-11 w-full px-5 text-sm sm:h-14 sm:w-auto sm:px-8 sm:text-base">
                Book Free Consultation
              </Button>
              <Button href={whatsappUrl} target="_blank" rel="noopener noreferrer" size="lg" variant="outline" className="h-11 w-full px-5 text-sm sm:h-14 sm:w-auto sm:px-8 sm:text-base">
                <WhatsApp size={18} />
                WhatsApp Us
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="video-stories-title" className="grain relative overflow-hidden bg-ink py-12 sm:py-16 md:py-24 lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[50%] left-1/2 size-[min(1100px,150vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,0.28),rgba(59,130,246,0.08)_55%,transparent_78%)]"
        />
        <div className="container-x relative">
          <SectionHeading
            id="video-stories-title"
            theme="dark"
            align="center"
            compactMobile
            eyebrow="Video Testimonials"
            title="Hear Directly From Our Clients"
            description="Watch every client story from founders, marketers, and business owners growing with Social Spark."
          />

          <Reveal
            key={testimonials.map((t) => t.id).join(",")}
            stagger
            as="ul"
            className="mt-8 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-6 lg:mt-16 lg:grid-cols-6 lg:gap-8"
          >
            {testimonials.map((item, index) => (
              <RevealItem
                as="li"
                key={item.id}
                className={cn(
                  "flex flex-col items-center rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:rounded-3xl sm:p-7 lg:col-span-2",
                  testimonials.length % 3 === 2 && index === lastRowStart && "lg:col-start-2",
                )}
              >
                <div className="w-full max-w-[200px] sm:max-w-[260px]">
                  <TestimonialPhone
                    testimonial={item}
                    active
                    canPlay={playingId === item.id}
                    onPlayingChange={handlePlayingChange}
                  />
                </div>
                <div className="mt-4 text-center sm:mt-6">
                  {item.title && <p className="mb-0.5 text-[11px] font-semibold text-spark-2 sm:mb-1 sm:text-xs">{item.title}</p>}
                  <p className="font-sub text-sm font-semibold text-white sm:text-base">{item.name}</p>
                  {(item.role || item.company) && (
                    <p className="mt-0.5 text-xs text-white/60 sm:text-sm">
                      {[item.role, item.company].filter(Boolean).join(", ")}
                    </p>
                  )}
                </div>
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="written-reviews-title" className="bg-paper py-12 sm:py-16 md:py-24 lg:py-28">
        <div className="container-x">
          <SectionHeading
            id="written-reviews-title"
            compactMobile
            eyebrow="Client Feedback"
            title="What Our Partners Say"
            description="Consistent execution, transparent reporting, and measurable growth across industries."
          />

          <Reveal
            key={`reviews-${testimonials.map((t) => t.id).join(",")}`}
            stagger
            as="ul"
            className="mt-7 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:mt-12 lg:grid-cols-3 lg:gap-6"
          >
            {testimonials.map((item) => (
              <RevealItem as="li" key={item.id}>
                <figure className="flex h-full flex-col rounded-2xl border border-line bg-mist/60 p-5 shadow-soft sm:rounded-3xl sm:p-8">
                  <Quote aria-hidden="true" className="size-5 fill-spark text-spark sm:size-6" />
                  {item.title && <h3 className="mt-2.5 font-display text-sm font-semibold text-ink sm:mt-3 sm:text-base">{item.title}</h3>}
                  <blockquote className="mt-2 flex-1 text-sm leading-relaxed text-body sm:mt-3 sm:text-[15px]">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="mt-4 flex items-center gap-3 border-t border-line/80 pt-4 sm:mt-6 sm:pt-5">
                    <span
                      aria-hidden="true"
                      className="grid size-9 shrink-0 place-items-center rounded-full bg-spark font-sub text-xs font-bold text-white sm:size-10 sm:text-sm"
                    >
                      {initialsOf(item.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-sub text-sm font-semibold text-ink sm:text-base">{item.name}</span>
                      {(item.role || item.company) && (
                        <span className="block text-xs text-muted sm:text-sm">
                          {[item.role, item.company].filter(Boolean).join(", ")}
                        </span>
                      )}
                    </span>
                  </figcaption>
                </figure>
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <TrustedClients />

      <div className="bg-paper pt-16 md:pt-20">
        <CtaBand
          title="Ready to write your brand's growth story?"
          text="Book a free digital marketing consultation and let's map out a strategy built around your goals."
        />
      </div>
    </>
  );
}
