import { ArrowUpRight, Check } from "lucide-react";
import SectionHeading from "../components/SectionHeading";
import Button from "../components/Button";
import Reveal, { RevealItem } from "../components/Reveal";
import Faq from "../sections/Faq";
import CtaBand from "../components/CtaBand";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";
import { cn } from "../utils/cn";

const packages = [
  {
    name: "Starter Growth",
    tag: "Small Business",
    description:
      "Ideal for local businesses in Chennai getting started with consistent social presence and lead generation.",
    features: [
      "Social media management & content calendar",
      "Meta Ads setup & lead generation campaigns",
      "Google Business Profile optimization",
      "Monthly performance & ROAS reporting",
    ],
  },
  {
    name: "Performance Scale",
    tag: "Most Popular",
    featured: true,
    description:
      "Full-funnel Meta Ads, Google Ads, and in-house reels production built to generate daily qualified enquiries.",
    features: [
      "Meta Ads + Google Search & YouTube Ads",
      "In-house reels shoot & ad video editing",
      "High-converting landing page optimization",
      "Conversion tracking & CRM / WhatsApp integration",
      "Dedicated account strategist & weekly check-ins",
    ],
  },
  {
    name: "Website & Brand Launch",
    tag: "Web + SEO",
    description:
      "Custom SEO friendly website design, WordPress or ecommerce development, and local SEO foundations.",
    features: [
      "Custom responsive website design & development",
      "On-page & local SEO setup for Chennai searches",
      "Google Analytics & Tag Manager integration",
      "Brand identity & ad creative design templates",
    ],
  },
];

export default function PricingPage() {
  const { settings } = useContent();
  useDocumentTitle(`Digital Marketing Packages in Chennai | ${settings.name}`);

  return (
    <>
      <section aria-labelledby="pricing-title" className="grain relative overflow-hidden bg-paper pt-32 pb-20 md:pt-40 md:pb-28">
        <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,#000,transparent_75%)]" />
        <div className="container-x">
          <SectionHeading
            id="pricing-title"
            eyebrow="Pricing & Packages"
            title="Affordable Digital Marketing Packages in Chennai"
            description="Customizable digital marketing packages covering social media marketing, Meta Ads, Google Ads, video production, and website design."
          />

          <Reveal stagger className="mt-14 grid gap-6 lg:grid-cols-3">
            {packages.map((pkg) => (
              <RevealItem
                key={pkg.name}
                className={cn(
                  "flex flex-col rounded-3xl border p-8",
                  pkg.featured ? "border-ink bg-ink text-white shadow-lift" : "border-line bg-mist/60 text-ink shadow-soft",
                )}
              >
                <span
                  className={cn(
                    "self-start rounded-full px-3.5 py-1 font-sub text-xs font-semibold tracking-[0.14em] uppercase",
                    pkg.featured ? "bg-spark text-white" : "bg-paper text-muted ring-1 ring-line",
                  )}
                >
                  {pkg.tag}
                </span>
                <h2 className={cn("mt-6 text-h3", pkg.featured ? "text-white" : "text-ink")}>{pkg.name}</h2>
                <p className={cn("mt-3 text-[15px] leading-relaxed", pkg.featured ? "text-white/70" : "text-muted")}>
                  {pkg.description}
                </p>

                <ul className="mt-8 space-y-3">
                  {pkg.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-3 text-[15px]">
                      <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-spark text-white">
                        <Check aria-hidden="true" className="size-3" strokeWidth={3} />
                      </span>
                      <span className={pkg.featured ? "text-white/85" : "text-body"}>{feat}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  to="/#contact"
                  size="lg"
                  variant={pkg.featured ? "primary" : "dark"}
                  icon={ArrowUpRight}
                  className="mt-10 w-full"
                >
                  Request Custom Quote
                </Button>
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <Faq />
      <div className="bg-mist">
        <CtaBand
          title="Need a tailored package for your business?"
          text="Book a free digital marketing consultation and get a transparent proposal built around your budget and goals."
        />
      </div>
    </>
  );
}
