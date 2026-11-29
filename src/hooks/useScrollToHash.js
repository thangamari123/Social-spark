import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

const MAX_ATTEMPTS = 40; // ~0.6s of frames while a lazy page renders

// Scrolls to `#section` links (also when arriving from another route) and scrolls to the
// top on plain route changes. Section offsets come from `scroll-margin-top` in CSS.
export default function useScrollToHash() {
  const { pathname, hash, key } = useLocation();
  const previousPath = useRef(pathname);

  useEffect(() => {
    const changedPage = previousPath.current !== pathname;
    previousPath.current = pathname;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = changedPage || reduceMotion ? "instant" : "smooth";

    if (!hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }

    const id = decodeURIComponent(hash.slice(1));
    let frame;
    let attempts = 0;

    const scroll = () => {
      if (id === "home") {
        window.scrollTo({ top: 0, left: 0, behavior });
        return;
      }
      const target = document.getElementById(id);
      if (target) target.scrollIntoView({ behavior, block: "start" });
      else if (attempts++ < MAX_ATTEMPTS) frame = requestAnimationFrame(scroll);
    };

    frame = requestAnimationFrame(scroll);
    return () => cancelAnimationFrame(frame);
  }, [pathname, hash, key]);
}
