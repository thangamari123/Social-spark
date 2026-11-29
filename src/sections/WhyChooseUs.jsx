import SectionHeading from "../components/SectionHeading";
import Reveal, { RevealItem } from "../components/Reveal";
import { whyChooseUs } from "../data/whyChooseUs";
import { cn } from "../utils/cn";

export default function WhyChooseUs() {
  const lastRowStart = whyChooseUs.length - (whyChooseUs.length % 3 || 3);

  return (
    <section aria-labelledby="why-title" className="bg-mist py-20 md:py-28 lg:py-32">
      <div className="container-x">
        <SectionHeading
          id="why-title"
          eyebrow="Why Social Spark?"
          title="Why Social Spark Is a Full Service Digital Marketing Agency"
          description="Your Business Deserves Better Marketing."
          align="center"
        />

        <Reveal stagger as="ul" className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-6 lg:gap-6">
          {whyChooseUs.map(({ title, icon: Icon, description }, index) => (
            <RevealItem
              as="li"
              key={title}
              className={cn(
                "group relative overflow-hidden rounded-3xl border border-line bg-paper p-7 shadow-soft transition-[transform,box-shadow] duration-500 ease-out-expo hover:-translate-y-1 hover:shadow-lift sm:p-8 lg:col-span-2",
                whyChooseUs.length % 3 === 2 && index === lastRowStart && "lg:col-start-2",
              )}
            >
              <span
                aria-hidden="true"
                className="absolute -top-4 -right-1 font-display text-8xl leading-none font-semibold text-ink/[0.04] transition-colors duration-500 group-hover:text-spark/15"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="relative grid size-14 place-items-center rounded-2xl bg-ink text-spark transition-transform duration-500 ease-out-expo group-hover:-rotate-6">
                <Icon aria-hidden="true" className="size-6" strokeWidth={1.75} />
              </span>
              <h3 className="relative mt-7 text-h3">{title}</h3>
              <p className="relative mt-3 text-[15px] leading-relaxed text-muted">{description}</p>
            </RevealItem>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
