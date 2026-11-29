import { ArrowUpRight } from "lucide-react";
import Button from "../components/Button";
import Reveal, { RevealItem } from "../components/Reveal";
import { SparkMark } from "../components/Logo";
import { approach } from "../data/approach";

function AboutVisual() {
  return (
    <div className="relative mx-auto w-full max-w-[300px] pb-8 sm:max-w-[520px] sm:pb-14">
      <div aria-hidden="true" className="absolute -top-4 -left-3 size-20 rounded-2xl bg-spark sm:-top-6 sm:-left-6 sm:size-36 sm:rounded-[2rem]" />
      <div aria-hidden="true" className="dot-grid absolute -right-1 bottom-0 h-28 w-28 sm:-right-6 sm:h-40 sm:w-40" />

      <img
        src="/images/about-1.svg"
        alt="Moodboard of campaign concepts, brand colours and a growth chart"
        width={800}
        height={1000}
        loading="lazy"
        decoding="async"
        className="relative aspect-[4/5] w-[82%] rounded-2xl object-cover shadow-lift ring-1 ring-ink/5 sm:rounded-3xl"
      />
      <img
        src="/images/about-2.svg"
        alt="Analytics dashboard showing a rising performance curve"
        width={800}
        height={640}
        loading="lazy"
        decoding="async"
        className="absolute right-0 bottom-0 aspect-[5/4] w-[58%] rounded-2xl border-4 border-paper object-cover shadow-lift sm:rounded-3xl sm:border-[6px]"
      />

      <div className="absolute top-[40%] right-0 sm:top-[42%] sm:-right-4">
        <div
          className="flex animate-float items-center gap-1.5 rounded-full bg-ink py-1.5 pr-3 pl-2.5 font-sub text-[11px] font-semibold text-white shadow-lift sm:gap-2.5 sm:py-2.5 sm:pr-4 sm:pl-3 sm:text-sm"
          style={{ animationDuration: "7s" }}
        >
          <SparkMark className="size-4 sm:size-5" />
          Strategy × Creativity × Tech
        </div>
      </div>
    </div>
  );
}

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="overflow-hidden bg-paper py-12 sm:py-20 md:py-28 lg:py-32">
      <div className="container-x grid items-center gap-8 sm:gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <AboutVisual />
        </Reveal>

        <Reveal stagger className="min-w-0">
          <RevealItem as="p" className="mb-3 inline-flex items-center gap-2.5 font-sub text-xs font-semibold tracking-[0.16em] text-ink uppercase sm:mb-5 sm:gap-3 sm:text-sm sm:tracking-[0.18em]">
            <span aria-hidden="true" className="h-px w-6 bg-spark sm:w-8" />
            About Social Spark
          </RevealItem>
          <RevealItem as="h2" id="about-title" className="text-h2 text-balance max-sm:text-[1.25rem] max-sm:leading-[1.18]">
            Not Just Marketing. We Bring You Customers.
          </RevealItem>
          <RevealItem as="p" className="mt-3 text-sm leading-relaxed text-pretty text-body sm:mt-6 sm:text-lead">
            At Social Spark digital marketing agency, we believe marketing should do more than get attention. As the best
            digital marketing company in Chennai, from your first ad to your next customer, our digital marketing
            experts in Chennai are here to make every step count.
          </RevealItem>
          <RevealItem as="p" className="mt-3 text-xs leading-relaxed text-pretty text-muted sm:mt-4 sm:text-base">
            We operate as a creative agency in Chennai that focuses purely on what matters to your business.
          </RevealItem>

          <RevealItem as="h3" className="mt-6 font-sub text-xs font-semibold tracking-[0.16em] text-ink uppercase sm:mt-10 sm:text-sm sm:tracking-[0.18em]">
            Our Approach
          </RevealItem>
          <RevealItem as="ol" className="mt-3 space-y-2.5 sm:mt-5 sm:space-y-3">
            {approach.map((item) => (
              <li key={item.step} className="flex items-start gap-3 rounded-xl border border-line bg-mist/60 p-3.5 sm:gap-4 sm:rounded-2xl sm:p-5">
                <span className="grid h-7 shrink-0 place-items-center rounded-full bg-ink px-2.5 font-sub text-xs font-semibold text-white tabular-nums sm:h-9 sm:px-3.5 sm:text-sm">
                  {item.step}
                </span>
                <span className="min-w-0">
                  <span className="block font-display text-base font-semibold text-ink sm:text-lg">{item.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-muted sm:mt-1 sm:text-[15px]">{item.text}</span>
                </span>
              </li>
            ))}
          </RevealItem>

          <RevealItem className="mt-6 sm:mt-10">
            <Button to="/about-us" size="lg" icon={ArrowUpRight} className="h-11 w-full px-5 text-sm sm:h-14 sm:w-auto sm:px-8 sm:text-base">
              Get to Know Us
            </Button>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}
