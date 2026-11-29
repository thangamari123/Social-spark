import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import Logo from "./Logo";
import Button from "./Button";
import SocialLinks from "./SocialLinks";
import { EASE } from "./Reveal";
import useMediaQuery from "../hooks/useMediaQuery";
import { navLinks } from "../config/site";
import { useContent } from "../context/ContentContext";
import { cn } from "../utils/cn";

const sectionIds = navLinks.map((link) => link.id);

// Highlights the section currently crossing the middle of the viewport (home page only).
function useActiveSection(enabled) {
  const [active, setActive] = useState(sectionIds[0]);

  useEffect(() => {
    if (!enabled) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(entry.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [enabled]);

  return enabled ? active : null;
}

const menuList = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.08 } } };
const menuItem = {
  hidden: { opacity: 0, y: 28 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } },
};

export default function Navbar() {
  const { pathname } = useLocation();
  const { settings, emailUrl } = useContent();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const active = useActiveSection(pathname === "/");
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const menuOpen = open && !isDesktop;
  const toggleRef = useRef(null);
  const menuRef = useRef(null);

  const closeMenu = () => setOpen(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Lock scroll, make the page behind inert, close on Esc.
  useEffect(() => {
    if (!menuOpen) return;
    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    const background = document.querySelectorAll("main, footer");
    const toggle = toggleRef.current;

    root.style.overflow = "hidden";
    background.forEach((el) => (el.inert = true));
    menuRef.current?.querySelector("a")?.focus({ preventScroll: true });

    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      root.style.overflow = previousOverflow;
      background.forEach((el) => (el.inert = false));
      window.removeEventListener("keydown", onKeyDown);
      toggle?.focus({ preventScroll: true });
    };
  }, [menuOpen]);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300",
          menuOpen
            ? "border-transparent bg-paper"
            : scrolled
              ? "border-line/80 bg-white/75 shadow-[0_8px_30px_-18px_rgba(0,0,0,0.25)] backdrop-blur-xl backdrop-saturate-150"
              : "border-transparent bg-transparent",
        )}
      >
        <nav aria-label="Main" className="container-x flex h-18 items-center justify-between gap-6">
          <Logo onClick={closeMenu} />

          <ul className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const target = link.to ?? `/#${link.id}`;
              const isRouteActive = link.to
                ? pathname === link.to || pathname.startsWith(`${link.to}/`) || (link.to === "/work" && pathname === "/portfolio")
                : false;
              const isActive = pathname === "/" ? active === link.id : isRouteActive;
              return (
                <li key={link.id}>
                  <Link
                    to={target}
                    aria-current={isActive ? "location" : undefined}
                    className={cn(
                      "relative isolate inline-flex h-11 items-center rounded-full px-4 font-sub text-[15px] font-medium transition-colors duration-300",
                      isActive ? "text-ink" : "text-ink/60 hover:text-ink",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="nav-active-pill"
                        aria-hidden="true"
                        className="absolute inset-0 -z-10 rounded-full bg-ink/[0.06]"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    {link.label}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center gap-2">
            <div className="hidden sm:block">
              <Button to="/#contact" size="sm" icon={ArrowUpRight} onClick={closeMenu}>
                Let&apos;s Talk
              </Button>
            </div>
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              className="grid size-11 place-items-center rounded-full border border-ink/10 bg-white/70 text-ink backdrop-blur transition-colors hover:bg-ink hover:text-white lg:hidden"
            >
              {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
            </button>
          </div>
        </nav>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            key="mobile-menu"
            id="mobile-menu"
            ref={menuRef}
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            onClick={(event) => event.target === event.currentTarget && closeMenu()}
            className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-paper px-5 pt-24 sm:px-8 lg:hidden"
            style={{ paddingBottom: "max(2rem, env(safe-area-inset-bottom))" }}
          >
            <div aria-hidden="true" className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-spark/25 blur-3xl" />

            <motion.ul variants={menuList} initial="hidden" animate="show" className="relative">
              {navLinks.map((link, index) => (
                <motion.li key={link.id} variants={menuItem}>
                  <Link
                    to={link.to ?? `/#${link.id}`}
                    onClick={closeMenu}
                    className="group flex min-h-16 items-center gap-4 border-b border-line py-3 font-display text-[clamp(2rem,9vw,3rem)] leading-none font-semibold tracking-[-0.03em] text-ink"
                  >
                    <span className="w-7 font-sub text-sm font-medium tracking-normal text-muted tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    {link.label}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="ml-auto size-6 text-ink/30 transition-[color,transform] duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-ink"
                    />
                  </Link>
                </motion.li>
              ))}
            </motion.ul>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45, duration: 0.5, ease: EASE }}
              className="relative mt-auto space-y-6 pt-10"
            >
              <Button to="/#contact" size="lg" icon={ArrowUpRight} onClick={closeMenu} className="w-full">
                Let&apos;s Talk
              </Button>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <a href={emailUrl} className="text-[15px] font-medium text-ink underline-offset-4 hover:underline">
                  {settings.email}
                </a>
                <SocialLinks />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
