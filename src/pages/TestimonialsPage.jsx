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
      <section aria-labelledby="testimonials-page-title" className="grain relative overflow-hidden bg-paper pt-28 pb-14 md:pt-36 md:pb-20">
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000,transparent_75%)]" />
        <div aria-hidden="true" className="absolute -top-32 -right-32 -z-10 size-[520px] rounded-full bg-spark/15 blur-3xl" />

        <div className="container-x">
          <BackLink to="/">Back to Home</BackLink>

          <Reveal stagger className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-8">
              <p className="mb-4 inline-flex items-center gap-3 font-sub text-sm font-semibold tracking-[0.18em] text-ink uppercase">
                <span aria-hidden="true" className="h-px w-8 bg-spark" />
                Client Stories
              </p>
              <h1
                id="testimonials-page-title"
                className="text-[clamp(1.5rem,2.8vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance text-ink"
              >
                Don&apos;t Just Take <span className="text-gradient-spark">Our Word</span> For It.
              </h1>
              <p className="mt-5 max-w-2xl text-lead text-pretty text-muted">
                Real clients. Real experiences. Real growth from businesses we partner with on Meta Ads, Google Ads,
                websites, branding, and video production.
              </p>
            </div>

            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Button to="/#contact" size="lg" icon={ArrowUpRight}>
                Book Free Consultation
              </Button>
              <Button href={whatsappUrl} target="_blank" rel="noopener noreferrer" size="lg" variant="outline">
                <WhatsApp size={18} />
                WhatsApp Us
              </Button>
            </div>
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="video-stories-title" className="grain relative overflow-hidden bg-ink py-16 md:py-24 lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[50%] left-1/2 size-[min(1100px,150vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,0.28),rgba(59,130,246,0.08)_55%,transparent_78%)]"
        />
        <div className="container-x relative">
          <SectionHeading
            id="video-stories-title"
            theme="dark"
            align="center"
            eyebrow="Video Testimonials"
            title="Hear Directly From Our Clients"
            description="Watch every client story from founders, marketers, and business owners growing with Social Spark."
          />

          <Reveal
            key={testimonials.map((t) => t.id).join(",")}
            stagger
            as="ul"
            className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:mt-16 lg:grid-cols-6 lg:gap-8"
          >
            {testimonials.map((item, index) => (
              <RevealItem
                as="li"
                key={item.id}
                className={cn(
                  "flex flex-col items-center rounded-3xl border border-white/10 bg-white/[0.03] p-6 sm:p-7 lg:col-span-2",
                  testimonials.length % 3 === 2 && index === lastRowStart && "lg:col-start-2",
                )}
              >
                <div className="w-full max-w-[260px]">
                  <TestimonialPhone
                    testimonial={item}
                    active
                    canPlay={playingId === item.id}
                    onPlayingChange={handlePlayingChange}
                  />
                </div>
                <div className="mt-6 text-center">
                  {item.title && <p className="mb-1 text-xs font-semibold text-spark-2">{item.title}</p>}
                  <p className="font-sub text-base font-semibold text-white">{item.name}</p>
                  {(item.role || item.company) && (
                    <p className="mt-0.5 text-sm text-white/60">
                      {[item.role, item.company].filter(Boolean).join(", ")}
                    </p>
                  )}
                </div>
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="written-reviews-title" className="bg-paper py-16 md:py-24 lg:py-28">
        <div className="container-x">
          <SectionHeading
            id="written-reviews-title"
            eyebrow="Client Feedback"
            title="What Our Partners Say"
            description="Consistent execution, transparent reporting, and measurable growth across industries."
          />

          <Reveal
            key={`reviews-${testimonials.map((t) => t.id).join(",")}`}
            stagger
            as="ul"
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:mt-12 lg:grid-cols-3 lg:gap-6"
          >
            {testimonials.map((item) => (
              <RevealItem as="li" key={item.id}>
                <figure className="flex h-full flex-col rounded-3xl border border-line bg-mist/60 p-6 shadow-soft sm:p-8">
                  <Quote aria-hidden="true" className="size-6 fill-spark text-spark" />
                  {item.title && <h3 className="mt-3 font-display text-base font-semibold text-ink">{item.title}</h3>}
                  <blockquote className="mt-3 flex-1 text-[15px] leading-relaxed text-body">
                    “{item.quote}”
                  </blockquote>
                  <figcaption className="mt-6 flex items-center gap-3 border-t border-line/80 pt-5">
                    <span
                      aria-hidden="true"
                      className="grid size-10 shrink-0 place-items-center rounded-full bg-spark font-sub text-sm font-bold text-white"
                    >
                      {initialsOf(item.name)}
                    </span>
                    <span className="min-w-0">
                      <span className="block font-sub font-semibold text-ink">{item.name}</span>
                      {(item.role || item.company) && (
                        <span className="block text-sm text-muted">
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
