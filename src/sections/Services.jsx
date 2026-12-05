import { ArrowUpRight } from "lucide-react";
import SectionHeading from "../components/SectionHeading";
import ServiceCard from "../components/ServiceCard";
import Button from "../components/Button";
import Reveal, { RevealItem } from "../components/Reveal";
import { useContent } from "../context/ContentContext";
import { cn } from "../utils/cn";

export default function Services() {
  const { services } = useContent();
  // Desktop uses a 6-column grid (3 cards per row); the last row's two cards are centred.
  const lastRowStart = services.length - (services.length % 3 || 3);

  return (
    <section id="services" aria-labelledby="services-title" className="bg-mist py-14 sm:py-20 md:py-28 lg:py-32">
      <div className="container-x">
        <div className="flex flex-col gap-5 sm:gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8">
          <div className="min-w-0">
            <SectionHeading
              id="services-title"
              eyebrow="What We Do"
              title="Digital Marketing Services in Chennai - Everything Your Brand Needs to Grow"
              description="Strategy, creative and performance under one roof, so every channel works together towards the same goal."
            />
          </div>
          <Reveal className="w-full shrink-0 sm:w-auto">
            <Button to="/services" variant="dark" icon={ArrowUpRight} className="w-full sm:w-auto">
              Explore All Services
            </Button>
          </Reveal>
        </div>

        {services.length === 0 ? (
          <p className="mt-10 rounded-2xl border border-line bg-paper p-8 text-center text-sm text-muted">
            Services are currently being updated. Check back soon or contact our team directly.
          </p>
        ) : (
          <Reveal
            key={services.map((s) => s.slug).join(",")}
            stagger
            as="ul"
            className="mt-10 grid grid-cols-1 gap-4 sm:mt-12 sm:grid-cols-2 sm:gap-5 lg:mt-14 lg:grid-cols-6 lg:gap-6"
          >
            {services.map((service, index) => (
              <RevealItem
                as="li"
                key={service.slug}
                className={cn(
                  "min-w-0 lg:col-span-2",
                  services.length % 3 === 2 && index === lastRowStart && "lg:col-start-2",
                )}
              >
                <ServiceCard service={service} index={index} />
              </RevealItem>
            ))}
          </Reveal>
        )}
      </div>
    </section>
  );
}
