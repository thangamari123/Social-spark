import { Link } from "react-router-dom";
import { ArrowUp, Clock, Globe, Mail, MapPin, Phone } from "lucide-react";
import Logo from "./Logo";
import SocialLinks from "./SocialLinks";
import { WhatsApp } from "./BrandIcons";
import { footerQuickLinks, footerServiceLinks } from "../config/site";
import { useContent } from "../context/ContentContext";

const headingClass = "font-sub text-xs font-semibold tracking-[0.16em] text-white uppercase sm:text-sm";
const linkClass =
  "inline-flex min-h-8 items-center py-0.5 text-[13px] text-white/70 transition-colors hover:text-white sm:min-h-9 sm:py-1 sm:text-sm";

export default function Footer() {
  const { services, settings, emailUrl, phoneUrl, whatsappUrl } = useContent();
  const year = Math.max(2026, new Date().getFullYear());
  const serviceLinks =
    services.length > 0
      ? services.slice(0, 6).map((s) => ({ label: s.title, to: `/services/${s.slug}` }))
      : footerServiceLinks;

  const backToTop = () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" });
  };

  return (
    <footer className="grain relative overflow-hidden border-t border-white/10 bg-ink text-white/70">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-48 left-1/2 size-[520px] -translate-x-1/2 rounded-full bg-spark/12 blur-3xl"
      />

      <div className="container-x relative">
        <div className="grid grid-cols-1 gap-6 py-8 sm:grid-cols-2 sm:gap-8 sm:py-12 md:py-16 lg:grid-cols-12">
          <div className="min-w-0 sm:col-span-2 lg:col-span-4">
            <Logo light />
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-white/65 sm:mt-4 sm:text-sm">
              {settings.description}
            </p>
            <SocialLinks theme="dark" className="mt-4 sm:mt-5" />
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-6 sm:contents sm:border-0 sm:pt-0">
            <nav aria-label="Quick links" className="min-w-0 lg:col-span-2">
              <h2 className={headingClass}>Quick Links</h2>
              <ul className="mt-2.5 space-y-0.5 sm:mt-3">
                {footerQuickLinks.map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className={linkClass}>
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav aria-label="Services" className="min-w-0 lg:col-span-3">
              <h2 className={headingClass}>Services</h2>
              <ul className="mt-2.5 space-y-0.5 sm:mt-3">
                {serviceLinks.map((service) => (
                  <li key={service.to}>
                    <Link to={service.to} className={linkClass}>
                      {service.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="min-w-0 border-t border-white/10 pt-6 sm:col-span-2 sm:border-0 sm:pt-0 lg:col-span-3">
            <h2 className={headingClass}>Contact</h2>
            <ul className="mt-2.5 space-y-0.5 sm:mt-3 sm:space-y-1">
              {settings.whatsapp && (
                <li>
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={`${linkClass} gap-2.5`}>
                    <WhatsApp size={15} className="shrink-0 text-spark-2 sm:size-4" /> WhatsApp us
                  </a>
                </li>
              )}
              {settings.email && (
                <li>
                  <a href={emailUrl} className={`${linkClass} gap-2.5 break-all`}>
                    <Mail aria-hidden="true" className="size-3.5 shrink-0 text-spark-2 sm:size-4" /> {settings.email}
                  </a>
                </li>
              )}
              {settings.phone && (
                <li>
                  <a href={phoneUrl} className={`${linkClass} gap-2.5`}>
                    <Phone aria-hidden="true" className="size-3.5 shrink-0 text-spark-2 sm:size-4" /> {settings.phone}
                  </a>
                </li>
              )}
              {settings.website && (
                <li>
                  <a href={settings.websiteUrl || `https://${settings.website}`} target="_blank" rel="noopener noreferrer" className={`${linkClass} gap-2.5`}>
                    <Globe aria-hidden="true" className="size-3.5 shrink-0 text-spark-2 sm:size-4" /> {settings.website}
                  </a>
                </li>
              )}
              {settings.address && (
                <li className="flex items-start gap-2.5 py-0.5 text-[13px] sm:py-1 sm:text-sm">
                  <MapPin aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-spark-2 sm:size-4" />
                  <span>{settings.address}</span>
                </li>
              )}
              {settings.hours && (
                <li className="flex items-center gap-2.5 py-0.5 text-[13px] sm:py-1 sm:text-sm">
                  <Clock aria-hidden="true" className="size-3.5 shrink-0 text-spark-2 sm:size-4" />
                  <span>{settings.hours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div
          data-hide-whatsapp
          className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 py-5 text-xs sm:py-6 sm:text-sm"
        >
          <p>
            © {year} {settings.name}. All Rights Reserved.
          </p>
          <button
            type="button"
            onClick={backToTop}
            className="group inline-flex min-h-9 items-center gap-2 font-medium text-white transition-colors hover:text-spark-2 sm:min-h-10 sm:gap-2.5"
          >
            Back to top
            <span className="grid size-8 place-items-center rounded-full border border-white/15 transition-colors group-hover:border-spark-2 sm:size-9">
              <ArrowUp aria-hidden="true" className="size-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 sm:size-4" />
            </span>
          </button>
        </div>
      </div>
    </footer>
  );
}
