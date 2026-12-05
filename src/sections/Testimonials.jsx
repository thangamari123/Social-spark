import SectionHeading from "../components/SectionHeading";
import VideoTestimonialCarousel from "../components/VideoTestimonialCarousel";
import Reveal from "../components/Reveal";
import { useContent } from "../context/ContentContext";

export default function Testimonials() {
  const { testimonials } = useContent();

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-title"
      className="grain relative overflow-hidden bg-ink py-12 sm:py-20 md:py-28 lg:py-32"
    >
      {/* Ambient light: blue radial glow behind the phones + oversized backdrop word */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[58%] left-1/2 size-[min(1100px,150vw)] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(37,99,235,0.34),rgba(59,130,246,0.1)_55%,transparent_78%)]"
      />
      <p
        aria-hidden="true"
        className="pointer-events-none absolute top-[52%] left-1/2 -translate-x-1/2 font-display text-[22vw] leading-none font-semibold tracking-[-0.05em] whitespace-nowrap text-white/[0.035] select-none"
      >
        stories
      </p>

      <div className="container-x relative">
        <SectionHeading
          id="testimonials-title"
          theme="dark"
          align="center"
          compactMobile
          eyebrow="Client Stories"
          title={
            <>
              Don&apos;t Just Take <span className="text-gradient-spark">Our Word</span> For It.
            </>
          }
          description="Real clients. Real experiences. Real growth."
        />

        <Reveal className="mt-8 sm:mt-14 md:mt-20">
          {testimonials.length === 0 ? (
            <p className="rounded-2xl border border-white/10 bg-white/[0.03] p-8 text-center text-sm text-white/60">
              Client stories are being updated. Check back soon.
            </p>
          ) : (
            <VideoTestimonialCarousel testimonials={testimonials} />
          )}
        </Reveal>

        {testimonials.length > 0 && (
          <p className="mt-4 text-center text-xs text-white/55 md:hidden">Swipe or use the arrows to see more stories</p>
        )}
      </div>
    </section>
  );
}
