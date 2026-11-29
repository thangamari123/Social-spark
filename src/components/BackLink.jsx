import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

export default function BackLink({ to, children }) {
  return (
    <Link
      to={to}
      className="group inline-flex min-h-11 items-center gap-2 font-sub text-[15px] font-semibold text-ink"
    >
      <span className="grid size-9 place-items-center rounded-full border border-ink/15 bg-paper transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-white">
        <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-300 group-hover:-translate-x-0.5" />
      </span>
      {children}
    </Link>
  );
}
