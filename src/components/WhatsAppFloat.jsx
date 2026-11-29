import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { WhatsApp } from "./BrandIcons";
import { useContent } from "../context/ContentContext";

// Hidden while any [data-hide-whatsapp] area (contact form, footer bar) is on screen,
// so it never covers form buttons or footer controls on small screens.
export default function WhatsAppFloat() {
  const { pathname } = useLocation();
  const { whatsappUrl } = useContent();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const targets = document.querySelectorAll("[data-hide-whatsapp]");
    const visible = new Set();
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => (entry.isIntersecting ? visible.add(entry.target) : visible.delete(entry.target)));
        setHidden(visible.size > 0);
      },
      { threshold: 0.1 },
    );
    targets.forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      setHidden(false);
    };
  }, [pathname]);

  return (
    <AnimatePresence>
      {!hidden && (
        <motion.a
          key="whatsapp-float"
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp (opens in a new tab)"
          initial={{ opacity: 0, scale: 0.8, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 16 }}
          transition={{ type: "spring", stiffness: 320, damping: 26 }}
          className="fixed z-30 grid size-14 place-items-center rounded-full bg-whatsapp text-ink shadow-lift transition-transform hover:scale-105"
          style={{
            right: "max(1rem, env(safe-area-inset-right))",
            bottom: "calc(1rem + env(safe-area-inset-bottom))",
          }}
        >
          <span aria-hidden="true" className="absolute inset-0 animate-pulse-ring rounded-full bg-whatsapp" />
          <WhatsApp size={26} className="relative" />
        </motion.a>
      )}
    </AnimatePresence>
  );
}
