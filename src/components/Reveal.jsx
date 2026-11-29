import { motion } from "motion/react";

export const EASE = [0.22, 1, 0.36, 1];

export const revealItem = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

const viewport = { once: true, margin: "-80px" };

// Fades and lifts its content into view once. With `stagger`, direct <RevealItem>
// children animate one after another (0.08s apart).
export default function Reveal({ as = "div", stagger = false, delay = 0, children, ...rest }) {
  const Component = motion[as];
  const variants = stagger
    ? { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: delay } } }
    : { hidden: revealItem.hidden, show: { ...revealItem.show, transition: { ...revealItem.show.transition, delay } } };

  return (
    <Component initial="hidden" whileInView="show" viewport={viewport} variants={variants} {...rest}>
      {children}
    </Component>
  );
}

export function RevealItem({ as = "div", children, ...rest }) {
  const Component = motion[as];
  return (
    <Component variants={revealItem} {...rest}>
      {children}
    </Component>
  );
}
