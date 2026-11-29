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
    <section id="services" aria-labelledby="services-title" className="bg-mist py-20 md:py-28 lg:py-32">
      <div className="container-x">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeading
            id="services-title"
            eyebrow="What We Do"
            title="Digital Marketing Services in Chennai - Everything Your Brand Needs to Grow"
            description="Strategy, creative and performance under one roof, so every channel works together towards the same goal."
          />
          <Reveal className="shrink-0">
            <Button to="/services" variant="dark" icon={ArrowUpRight}>
              Explore All Services
            </Button>
          </Reveal>
        </div>

        <Reveal
          key={services.map((s) => s.slug).join(",")}
          stagger
          as="ul"
          className="mt-14 grid gap-5 md:grid-cols-2 lg:grid-cols-6 lg:gap-6"
        >
          {services.map((service, index) => (
            <RevealItem
              as="li"
              key={service.slug}
              className={cn(
                "lg:col-span-2",
                services.length % 3 === 2 && index === lastRowStart && "lg:col-start-2",
              )}
            >
              <ServiceCard service={service} index={index} />
            </RevealItem>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
