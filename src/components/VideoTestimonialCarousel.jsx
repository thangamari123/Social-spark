import { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import TestimonialPhone from "./TestimonialPhone";
import useMediaQuery from "../hooks/useMediaQuery";
import { cn } from "../utils/cn";

const SPRING = { type: "spring", stiffness: 260, damping: 30 };
const AUTOPLAY_MS = 6500;
const SWIPE_DISTANCE = 60;
const SWIPE_VELOCITY = 400;

// x is a percentage of one phone's width.
const layouts = {
  desktop: { x: 74, scale: 0.85, rotate: 18, hiddenX: 125, showSides: true },
  tablet: { x: 62, scale: 0.78, rotate: 14, hiddenX: 115, showSides: true },
  mobile: { x: 112, scale: 0.9, rotate: 0, hiddenX: 112, showSides: false },
};

const wrap = (index, count) => ((index % count) + count) % count;

// Shortest signed distance from the active slide, e.g. -1 = previous, 1 = next.
function offsetFrom(index, active, count) {
  let distance = wrap(index - active, count);
  if (distance > count / 2) distance -= count;
  return distance;
}

function slotFor(offset, layout) {
  const dir = Math.sign(offset);
  if (offset === 0) return { x: "0%", scale: 1, rotateY: 0, opacity: 1 };
  if (Math.abs(offset) === 1 && layout.showSides) {
    return { x: `${dir * layout.x}%`, scale: layout.scale, rotateY: -dir * layout.rotate, opacity: 0.6 };
  }
  return { x: `${dir * layout.hiddenX}%`, scale: 0.7, rotateY: -dir * layout.rotate, opacity: 0 };
}

export default function VideoTestimonialCarousel({ testimonials }) {
  const count = testimonials.length;
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const isTablet = useMediaQuery("(min-width: 768px)");
  const layout = isDesktop ? layouts.desktop : isTablet ? layouts.tablet : layouts.mobile;
  const reduceMotion = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [playingId, setPlayingId] = useState(null);
  const [inView, setInView] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const stageRef = useRef(null);
  const dragged = useRef(false);

  const goTo = useCallback(
    (index, fromUser = true) => {
      setActiveIndex(wrap(index, count));
      setPlayingId(null);
      if (fromUser) setInteracted(true);
    },
    [count],
  );

  const step = useCallback(
    (delta, fromUser = true) => {
      setActiveIndex((index) => wrap(index + delta, count));
      setPlayingId(null);
      if (fromUser) setInteracted(true);
    },
    [count],
  );

  const handlePlayingChange = useCallback((id, isPlaying) => {
    setPlayingId((current) => (isPlaying ? id : current === id ? null : current));
    if (isPlaying) setInteracted(true);
  }, []);

  // Pause everything when the section scrolls out of view.
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (!entry.isIntersecting) setPlayingId(null);
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Gentle auto-advance until the visitor interacts; never while a video plays.
  useEffect(() => {
    if (reduceMotion || interacted || hovered || !inView || playingId || count < 2) return;
    const timer = setTimeout(() => step(1, false), AUTOPLAY_MS);
    return () => clearTimeout(timer);
  }, [activeIndex, reduceMotion, interacted, hovered, inView, playingId, count, step]);

  const onKeyDown = (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    }
  };

  const onDragEnd = (_, { offset, velocity }) => {
    if (offset.x < -SWIPE_DISTANCE || velocity.x < -SWIPE_VELOCITY) step(1);
    else if (offset.x > SWIPE_DISTANCE || velocity.x > SWIPE_VELOCITY) step(-1);
    // Swallow the click that follows a swipe so it doesn't hit a play button.
    setTimeout(() => (dragged.current = false), 50);
  };

  const current = testimonials[activeIndex];
  if (!count) return null;

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Client video testimonials"
      tabIndex={0}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setInteracted(true)}
      className="relative rounded-[2rem] focus-visible:outline-offset-8"
    >
      <motion.div
        ref={stageRef}
        className="relative mx-auto grid touch-pan-y justify-items-center"
        style={{ perspective: 1600 }}
        drag={isDesktop || count < 2 ? false : "x"}
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.2}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={onDragEnd}
        onClickCapture={(event) => {
          if (dragged.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        {testimonials.map((testimonial, index) => {
          const offset = offsetFrom(index, activeIndex, count);
          const isActive = offset === 0;
          const isSide = Math.abs(offset) === 1 && layout.showSides;

          return (
            <motion.div
              key={testimonial.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${count}: ${testimonial.name}`}
              aria-hidden={!isActive}
              initial={false}
              animate={slotFor(offset, layout)}
              transition={SPRING}
              className={cn(
                "relative w-[min(220px,64vw)] [grid-area:1/1] sm:w-[250px] lg:w-[290px]",
                !isActive && !isSide && "pointer-events-none",
              )}
              style={{ zIndex: 10 - Math.abs(offset), transformStyle: "preserve-3d" }}
            >
              <div inert={!isActive}>
                <TestimonialPhone
                  testimonial={testimonial}
                  active={isActive}
                  canPlay={playingId === testimonial.id}
                  onPlayingChange={handlePlayingChange}
                />
              </div>
              {isSide && (
                <button
                  type="button"
                  tabIndex={-1}
                  aria-hidden="true"
                  onClick={() => step(offset)}
                  className="absolute inset-0 z-40 cursor-pointer rounded-[2.75rem]"
                />
              )}
            </motion.div>
          );
        })}
      </motion.div>

      {count > 1 && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:mt-10 sm:gap-x-6 sm:gap-y-3">
          <button
            type="button"
            onClick={() => step(-1)}
            aria-label="Previous testimonial"
            className="order-2 grid size-10 place-items-center rounded-full border border-white/15 text-white transition-colors duration-300 hover:border-white hover:bg-white hover:text-ink sm:order-1 sm:size-12"
          >
            <ChevronLeft aria-hidden="true" className="size-4 sm:size-5" />
          </button>

          <div role="group" aria-label="Choose a testimonial" className="order-1 flex basis-full flex-wrap justify-center sm:order-2 sm:basis-auto">
            {testimonials.map((testimonial, index) => (
              <button
                key={testimonial.id}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Show testimonial ${index + 1}: ${testimonial.name}`}
                aria-current={index === activeIndex ? "true" : undefined}
                className="group grid size-8 place-items-center sm:size-11"
              >
                <span
                  className={cn(
                    "block h-1.5 rounded-full transition-[width,background-color] duration-500 sm:h-2",
                    index === activeIndex ? "w-6 bg-spark sm:w-7" : "w-1.5 bg-white/30 group-hover:bg-white/60 sm:w-2",
                  )}
                />
              </button>
            ))}
          </div>

          <span aria-hidden="true" className="order-2 min-w-12 text-center font-sub text-xs font-medium text-white/60 tabular-nums sm:hidden">
            {String(activeIndex + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
          </span>

          <button
            type="button"
            onClick={() => step(1)}
            aria-label="Next testimonial"
            className="order-3 grid size-10 place-items-center rounded-full border border-white/15 text-white transition-colors duration-300 hover:border-white hover:bg-white hover:text-ink sm:size-12"
          >
            <ChevronRight aria-hidden="true" className="size-4 sm:size-5" />
          </button>
        </div>
      )}

      <p className="sr-only" aria-live={interacted ? "polite" : "off"}>
        Testimonial {activeIndex + 1} of {count}: {current.name}, {current.role} at {current.company}
      </p>
    </div>
  );
}
