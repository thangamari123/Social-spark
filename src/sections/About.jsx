import { ArrowUpRight } from "lucide-react";
import Button from "../components/Button";
import Reveal, { RevealItem } from "../components/Reveal";
import { SparkMark } from "../components/Logo";
import { approach } from "../data/approach";

function AboutVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[520px] pb-10 sm:pb-14">
      <div aria-hidden="true" className="absolute -top-6 -left-4 size-28 rounded-[2rem] bg-spark sm:-left-6 sm:size-36" />
      <div aria-hidden="true" className="dot-grid absolute -right-2 bottom-0 h-40 w-40 sm:-right-6" />

      <img
        src="/images/about-1.svg"
        alt="Moodboard of campaign concepts, brand colours and a growth chart"
        width={800}
        height={1000}
        loading="lazy"
        decoding="async"
        className="relative aspect-[4/5] w-[82%] rounded-3xl object-cover shadow-lift ring-1 ring-ink/5"
      />
      <img
        src="/images/about-2.svg"
        alt="Analytics dashboard showing a rising performance curve"
        width={800}
        height={640}
        loading="lazy"
        decoding="async"
        className="absolute right-0 bottom-0 aspect-[5/4] w-[58%] rounded-3xl border-[6px] border-paper object-cover shadow-lift"
      />

      <div className="absolute top-[42%] -right-1 sm:-right-4">
        <div
          className="flex animate-float items-center gap-2.5 rounded-full bg-ink py-2.5 pr-4 pl-3 font-sub text-sm font-semibold text-white shadow-lift"
          style={{ animationDuration: "7s" }}
        >
          <SparkMark className="size-5" />
          Strategy × Creativity × Tech
        </div>
      </div>
    </div>
  );
}

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="overflow-hidden bg-paper py-20 md:py-28 lg:py-32">
      <div className="container-x grid items-center gap-16 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <AboutVisual />
        </Reveal>

        <Reveal stagger>
          <RevealItem as="p" className="mb-5 inline-flex items-center gap-3 font-sub text-sm font-semibold tracking-[0.18em] text-ink uppercase">
            <span aria-hidden="true" className="h-px w-8 bg-spark" />
            About Social Spark
          </RevealItem>
          <RevealItem as="h2" id="about-title" className="text-h2 text-balance">
            Not Just Marketing. We Bring You Customers.
          </RevealItem>
          <RevealItem as="p" className="mt-6 text-lead text-pretty text-body">
            At Social Spark digital marketing agency, we believe marketing should do more than get attention. As the best
            digital marketing company in Chennai, from your first ad to your next customer, our digital marketing
            experts in Chennai are here to make every step count.
          </RevealItem>
          <RevealItem as="p" className="mt-4 text-[15px] leading-relaxed text-pretty text-muted sm:text-base">
            We operate as a creative agency in Chennai that focuses purely on what matters to your business.
          </RevealItem>

          <RevealItem as="h3" className="mt-10 font-sub text-sm font-semibold tracking-[0.18em] text-ink uppercase">
            Our Approach
          </RevealItem>
          <RevealItem as="ol" className="mt-5 space-y-3">
            {approach.map((item) => (
              <li key={item.step} className="flex gap-4 rounded-2xl border border-line bg-mist/60 p-4 sm:p-5">
                <span className="grid h-9 shrink-0 place-items-center rounded-full bg-ink px-3.5 font-sub text-sm font-semibold text-white tabular-nums">
                  {item.step}
                </span>
                <span>
                  <span className="block font-display text-lg font-semibold text-ink">{item.title}</span>
                  <span className="mt-1 block text-[15px] leading-relaxed text-muted">{item.text}</span>
                </span>
              </li>
            ))}
          </RevealItem>

          <RevealItem className="mt-10">
            <Button to="/about-us" size="lg" icon={ArrowUpRight}>
              Get to Know Us
            </Button>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}
