import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import SectionHeading from "../components/SectionHeading";
import Reveal, { EASE, RevealItem } from "../components/Reveal";
import { faqs } from "../data/faq";
import { cn } from "../utils/cn";

export default function Faq() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" aria-labelledby="faq-title" className="bg-mist py-16 md:py-24 lg:py-28">
      <div className="container-x">
        <div className="grid gap-8 md:gap-10 lg:grid-cols-12 lg:items-start lg:gap-16">
          <div className="min-w-0 lg:sticky lg:top-28 lg:col-span-5">
            <SectionHeading
              id="faq-title"
              eyebrow="FAQ"
              title="Frequently Asked Questions"
              description="Everything you need to know about our digital marketing services, pricing, timelines, and reporting in Chennai."
            />
          </div>

          <Reveal stagger as="dl" className="min-w-0 space-y-3 sm:space-y-4 lg:col-span-7">
            {faqs.map((item, index) => {
              const isOpen = openIndex === index;
              const panelId = `faq-panel-${index}`;
              const buttonId = `faq-button-${index}`;

              return (
                <RevealItem
                  as="div"
                  key={item.question}
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-paper transition-colors duration-300 sm:rounded-3xl",
                    isOpen ? "border-spark/40 shadow-soft" : "border-line",
                  )}
                >
                  <dt>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? -1 : index)}
                      className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-4 text-left sm:gap-4 sm:px-7 sm:py-5"
                    >
                      <span className="min-w-0 font-display text-[15px] leading-snug font-semibold text-ink sm:text-lg lg:text-xl">
                        {item.question}
                      </span>
                      <span
                        aria-hidden="true"
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-full border transition-colors duration-300 sm:size-10",
                          isOpen ? "border-spark bg-spark text-white" : "border-ink/15 text-ink",
                        )}
                      >
                        <ChevronDown
                          className={cn("size-4 transition-transform duration-300 ease-out-expo", isOpen && "rotate-180")}
                        />
                      </span>
                    </button>
                  </dt>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.dd
                        id={panelId}
                        aria-labelledby={buttonId}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.35, ease: EASE }}
                        className="overflow-hidden"
                      >
                        <p className="px-4 pb-4 text-sm leading-relaxed text-muted sm:px-7 sm:pb-6 sm:text-[15px]">
                          {item.answer}
                        </p>
                      </motion.dd>
                    )}
                  </AnimatePresence>
                </RevealItem>
              );
            })}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
