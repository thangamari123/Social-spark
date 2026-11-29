import { ArrowUpRight } from "lucide-react";
import Button from "./Button";
import Reveal from "./Reveal";
import { useContent } from "../context/ContentContext";

// Closing call-to-action used at the bottom of detail pages.
export default function CtaBand({ title, text, to = "/#contact" }) {
  const { whatsappUrl } = useContent();
  return (
    <section aria-label="Start a project" className="pb-20 md:pb-28">
      <div className="container-x">
        <Reveal className="grain relative overflow-hidden rounded-[2rem] bg-ink px-6 py-14 sm:px-12 md:py-20">
          <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-spark/30 blur-3xl" />
          <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-h2 text-balance text-white">{title}</h2>
              <p className="mt-4 text-lead text-white/70">{text}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button to={to} size="lg" icon={ArrowUpRight}>
                Start Your Project
              </Button>
              <Button href={whatsappUrl} target="_blank" rel="noopener noreferrer" size="lg" variant="outline-light">
                Chat on WhatsApp
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
