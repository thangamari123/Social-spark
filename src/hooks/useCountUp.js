import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";

const easeOutQuart = (t) => 1 - Math.pow(1 - t, 4);

// Counts from 0 to `target` once `start` becomes true. Shows the final value instantly
// when the user prefers reduced motion.
export default function useCountUp(target, { start = false, duration = 1800 } = {}) {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (!start || reduceMotion) return;
    let frame;
    const startedAt = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - startedAt) / duration, 1);
      setValue(Math.round(target * easeOutQuart(progress)));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [start, target, duration, reduceMotion]);

  return reduceMotion ? target : value;
}
