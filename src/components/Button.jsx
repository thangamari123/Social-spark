import { Link } from "react-router-dom";
import { cn } from "../utils/cn";

const base =
  "group/btn relative inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full font-sub font-semibold tracking-[-0.01em] whitespace-nowrap transition-[background-color,color,border-color,box-shadow,transform] duration-300 ease-out-expo active:scale-[0.98] disabled:pointer-events-none disabled:opacity-60";

// Primary uses white text on #2563EB (meets WCAG AA contrast) and darkens to #1E3A8A on hover.
const variants = {
  primary:
    "bg-spark text-white shadow-[0_10px_30px_-12px_rgba(37,99,235,0.65)] hover:bg-spark-dark hover:shadow-[0_14px_36px_-12px_rgba(30,58,138,0.75)]",
  dark: "bg-ink text-white hover:bg-[#262626] shadow-[0_10px_30px_-14px_rgba(17,17,17,0.6)]",
  outline: "border border-ink/15 bg-white/60 text-ink backdrop-blur hover:border-ink hover:bg-ink hover:text-white",
  "outline-light": "border border-white/20 text-white hover:border-white hover:bg-white hover:text-ink",
  ghost: "text-ink hover:bg-ink/5",
};

const sizes = {
  sm: "h-11 px-5 text-sm",
  md: "h-12 px-6 text-[15px]",
  lg: "h-14 px-8 text-base",
};

export default function Button({
  as,
  to,
  href,
  variant = "primary",
  size = "md",
  icon: Icon,
  className,
  children,
  ...rest
}) {
  const classes = cn(base, variants[variant], sizes[size], className);
  const content = (
    <>
      {children}
      {Icon && (
        <Icon
          aria-hidden="true"
          className="size-[1.1em] transition-transform duration-300 ease-out-expo group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
          strokeWidth={2.25}
        />
      )}
    </>
  );

  const Component = as ?? (to ? Link : href ? "a" : "button");

  if (Component === Link) {
    return (
      <Link to={to} className={classes} {...rest}>
        {content}
      </Link>
    );
  }
  if (Component === "a") {
    return (
      <a href={href} className={classes} {...rest}>
        {content}
      </a>
    );
  }
  return (
    <Component type={Component === "button" ? (rest.type ?? "button") : undefined} className={classes} {...rest}>
      {content}
    </Component>
  );
}
