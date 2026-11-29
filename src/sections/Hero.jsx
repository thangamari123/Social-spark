import { Fragment } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, ArrowUpRight, Heart, TrendingUp } from "lucide-react";
import Button from "../components/Button";
import { SparkMark } from "../components/Logo";
import { EASE } from "../components/Reveal";
import { Facebook, Instagram, Linkedin, WhatsApp, Youtube } from "../components/BrandIcons";
import { useContent } from "../context/ContentContext";

const HEADLINE = [
  "We",
  "help",
  "businesses",
  "reach",
  "the",
  "right",
  "people,",
  "generate",
  "quality",
  "leads,",
  "and",
  "turn",
  "clicks",
  "into",
  "customers.",
];
const HIGHLIGHT = "customers.";

const headline = { hidden: {}, show: { transition: { staggerChildren: 0.04, delayChildren: 0.12 } } };
const word = { hidden: { y: "110%" }, show: { y: "0%", transition: { duration: 0.75, ease: EASE } } };
const fadeUp = (delay) => ({
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.7, ease: EASE, delay },
});

// Glass chips orbiting the centre mark; each bobs on its own loop.
const chips = [
  { icon: Instagram, label: "Instagram", className: "top-[9%] left-[10%]", delay: "0s", duration: "6s" },
  { icon: Heart, label: "Likes", className: "top-[2%] left-[56%]", delay: "-1.5s", duration: "7s", accent: true },
  { icon: Facebook, label: "Facebook", className: "top-[30%] right-[1%]", delay: "-3s", duration: "6.5s" },
  { icon: Linkedin, label: "LinkedIn", className: "top-[46%] left-[0%]", delay: "-2s", duration: "7.5s" },
  { icon: Youtube, label: "YouTube", className: "right-[8%] bottom-[20%]", delay: "-4s", duration: "6.2s" },
  { icon: TrendingUp, label: "Growth", className: "bottom-[2%] left-[50%]", delay: "-0.8s", duration: "6.8s", accent: true },
];

function HeroVisual() {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1, ease: EASE, delay: 0.55 }}
      className="relative mx-auto aspect-square w-full max-w-[340px] sm:max-w-[440px] lg:max-w-[520px]"
      aria-hidden="true"
    >
      {/* Drifting gradient blobs */}
      <div className="absolute top-[2%] right-[4%] size-[62%] animate-drift rounded-full bg-spark/55 blur-3xl will-change-transform" />
      <div className="absolute bottom-[4%] left-[2%] size-[55%] animate-drift-slow rounded-full bg-spark-2/55 blur-3xl will-change-transform" />
      <div className="absolute top-[30%] left-[24%] size-[42%] animate-drift rounded-full bg-[#93c5fd]/70 blur-3xl will-change-transform [animation-delay:-6s]" />

      {/* Orbit rings */}
      <svg viewBox="0 0 100 100" className="absolute inset-0 size-full text-ink/15">
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="0.25" strokeDasharray="0.8 1.6" />
        <circle cx="50" cy="50" r="33" fill="none" stroke="currentColor" strokeWidth="0.25" />
      </svg>

      {/* Centre mark */}
      <div className="absolute inset-[29%] grid place-items-center rounded-[2.25rem] bg-ink shadow-[0_40px_80px_-24px_rgba(17,17,17,0.55)] ring-1 ring-white/10">
        <div className="absolute inset-0 rounded-[2.25rem] bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.14),transparent_55%)]" />
        <span className="absolute inset-0 animate-pulse-ring rounded-[2.25rem] ring-2 ring-spark/50" />
        <SparkMark className="relative size-[46%]" />
      </div>

      {chips.map(({ icon: Icon, label, className, delay, duration, accent }) => (
        <div key={label} className={`absolute ${className}`}>
          <div
            className="grid size-12 animate-float place-items-center rounded-2xl bg-white/65 text-ink shadow-soft ring-1 ring-white/80 backdrop-blur-xl sm:size-14"
            style={{ animationDelay: delay, animationDuration: duration }}
          >
            <Icon size={22} strokeWidth={1.9} className={accent ? "fill-spark/20 text-ink" : undefined} />
          </div>
        </div>
      ))}

      {/* Floating metric card */}
      <div className="absolute bottom-[13%] left-0 sm:-left-[4%]">
        <div
          className="flex animate-float items-center gap-3 rounded-2xl bg-white/80 p-3 pr-4 shadow-lift ring-1 ring-white backdrop-blur-xl"
          style={{ animationDelay: "-2.6s", animationDuration: "7.2s" }}
        >
          <span className="grid size-10 place-items-center rounded-xl bg-spark text-white">
            <TrendingUp size={20} strokeWidth={2.2} />
          </span>
          <span className="leading-tight">
            <span className="block font-sub text-sm font-semibold text-ink">Engagement ↑</span>
            <svg viewBox="0 0 80 20" className="mt-1 h-4 w-20">
              <path d="M1 17 L14 13 L26 15 L40 8 L54 10 L66 4 L79 2" fill="none" stroke="var(--color-spark)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>

      {/* Live campaign pill */}
      <div className="absolute top-[54%] -right-[3%] hidden sm:block">
        <div
          className="flex animate-float items-center gap-2 rounded-full bg-ink px-3.5 py-2 font-sub text-sm font-medium text-white shadow-lift"
          style={{ animationDelay: "-4.4s", animationDuration: "8s" }}
        >
          <span className="relative flex size-2">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-whatsapp" />
            <span className="relative size-2 rounded-full bg-whatsapp" />
          </span>
          Campaign live
        </div>
      </div>
    </motion.div>
  );
}

export default function Hero() {
  const { whatsappUrl } = useContent();

  return (
    <section
      id="home"
      aria-labelledby="hero-title"
      className="grain relative flex items-center overflow-hidden bg-paper pt-28 pb-24 sm:pt-32 lg:min-h-[100svh] lg:pt-28"
    >
      <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_40%,#000_20%,transparent_75%)]" />
      <div aria-hidden="true" className="absolute -top-40 -left-40 -z-10 size-[520px] rounded-full bg-spark-2/15 blur-3xl" />

      <div className="container-x grid items-center gap-14 lg:grid-cols-12 lg:gap-8">
        <div className="lg:col-span-7">
          <motion.p
            {...fadeUp(0)}
            className="inline-flex items-center gap-2 rounded-full border border-ink/10 bg-white/70 px-4 py-2 font-sub text-sm font-medium text-ink shadow-soft backdrop-blur"
          >
            <span aria-hidden="true" className="text-spark">✦</span>
            More Leads. More Sales. More Growth.
          </motion.p>

          <motion.h1
            id="hero-title"
            variants={headline}
            initial="hidden"
            animate="show"
            className="mt-5 max-w-2xl text-hero font-semibold text-ink"
            aria-label={HEADLINE.join(" ")}
          >
            {HEADLINE.map((text, index) => (
              <Fragment key={`${text}-${index}`}>
                <span aria-hidden="true" className="relative inline-block">
                  <span className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
                    <motion.span variants={word} className="inline-block">
                      {text}
                    </motion.span>
                  </span>
                  {text === HIGHLIGHT && (
                    <svg
                      viewBox="0 0 300 24"
                      preserveAspectRatio="none"
                      className="absolute -bottom-[0.14em] left-0 h-[0.22em] w-full overflow-visible"
                    >
                      <motion.path
                        d="M4 15.5C58 6.5 132 3.5 200 6.5c38 1.7 70 5.2 96 9.5"
                        fill="none"
                        stroke="var(--color-spark)"
                        strokeWidth="7"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.9, ease: EASE, delay: 0.95 }}
                      />
                    </svg>
                  )}
                </span>
                {index < HEADLINE.length - 1 && " "}
              </Fragment>
            ))}
          </motion.h1>

          <motion.div {...fadeUp(0.75)} className="mt-5 max-w-xl space-y-1.5">
            <h2 className="font-display text-base font-semibold text-ink sm:text-lg">
              Best Digital Marketing Agency in Chennai
            </h2>
            <p className="text-lead text-pretty text-muted">
              We bring 5+ years of proven digital marketing for small businesses in Chennai.
            </p>
          </motion.div>

          <motion.div {...fadeUp(0.9)} className="mt-7 flex flex-wrap items-center gap-3">
            <Button to="/#contact" size="lg" icon={ArrowUpRight}>
              Grow My Business
            </Button>
            <Button to="/work" size="lg" variant="outline" icon={ArrowRight}>
              See Our Work
            </Button>
            <Button href={whatsappUrl} target="_blank" rel="noopener noreferrer" size="lg" variant="outline">
              <WhatsApp size={18} />
              WhatsApp Us
            </Button>
          </motion.div>

          <motion.ul {...fadeUp(1.05)} className="mt-10 flex flex-wrap gap-x-6 gap-y-2 font-sub text-sm font-medium text-muted">
            {["Meta Ads", "Google Ads", "Websites", "Video Production"].map((item) => (
              <li key={item} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-spark" />
                {item}
              </li>
            ))}
          </motion.ul>
        </div>

        <div className="lg:col-span-5">
          <HeroVisual />
        </div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.4, duration: 0.8 }}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 md:block"
      >
        <Link to="/#services" className="flex flex-col items-center gap-2 font-sub text-sm font-medium tracking-[0.2em] text-muted uppercase transition-colors hover:text-ink">
          Scroll
          <span aria-hidden="true" className="flex h-9 w-5 justify-center rounded-full border border-ink/25 pt-1.5">
            <span className="size-1.5 animate-scroll-dot rounded-full bg-spark" />
          </span>
        </Link>
      </motion.div>
    </section>
  );
}
