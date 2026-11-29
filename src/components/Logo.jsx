import { Link } from "react-router-dom";
import { site } from "../config/site";
import { cn } from "../utils/cn";

export const SPARK_PATH =
  "M16 1.5c.7 7.6 3.9 11.6 13.5 14.5-9.6 2.9-12.8 6.9-13.5 14.5-.7-7.6-3.9-11.6-13.5-14.5C12.1 13.1 15.3 9.1 16 1.5Z";

export function SparkMark({ className }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <path d={SPARK_PATH} fill="var(--color-spark)" />
      <path
        d="M27 2.5c.2 2 .9 3.1 3.5 3.8-2.6.8-3.3 1.8-3.5 3.8-.2-2-.9-3-3.5-3.8 2.6-.7 3.3-1.8 3.5-3.8Z"
        fill="var(--color-spark-2)"
      />
    </svg>
  );
}

export default function Logo({ light = false, onClick, className }) {
  return (
    <Link
      to="/#home"
      onClick={onClick}
      aria-label={`${site.name}, back to home`}
      className={cn("group inline-flex min-h-11 items-center", className)}
    >
      <img
        src={light ? "/logos/social-spark-light.webp" : "/logos/social-spark.webp"}
        alt={site.name}
        width={light ? 782 : 783}
        height={263}
        decoding="async"
        className={cn(
          "w-auto object-contain transition-transform duration-300 ease-out-expo group-hover:scale-[1.02]",
          light ? "h-11 sm:h-13" : "h-9 sm:h-10",
        )}
      />
    </Link>
  );
}
