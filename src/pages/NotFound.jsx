import { ArrowRight, ArrowUpRight } from "lucide-react";
import Button from "../components/Button";
import { SparkMark } from "../components/Logo";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { site } from "../config/site";

export default function NotFound() {
  useDocumentTitle(`Page not found | ${site.name}`);

  return (
    <section
      aria-labelledby="not-found-title"
      className="grain relative flex min-h-[85svh] items-center overflow-hidden bg-paper pt-32 pb-24"
    >
      <div aria-hidden="true" className="dot-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_70%)]" />
      <div aria-hidden="true" className="absolute top-1/3 left-1/2 -z-10 size-[480px] -translate-x-1/2 rounded-full bg-spark/20 blur-3xl" />

      <div className="container-x text-center">
        <p
          aria-hidden="true"
          className="flex items-center justify-center font-display text-[clamp(7rem,28vw,17rem)] leading-none font-semibold tracking-[-0.06em] text-ink"
        >
          4
          <SparkMark className="mx-[0.04em] size-[0.78em] animate-[spin_14s_linear_infinite]" />4
        </p>
        <h1 id="not-found-title" className="mt-6 text-h2 text-balance">
          This page took a wrong turn.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lead text-muted">
          The page you&apos;re looking for doesn&apos;t exist or has moved. Let&apos;s get you back to something that sparks.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
          <Button to="/" size="lg" icon={ArrowUpRight}>
            Back to Home
          </Button>
          <Button to="/work" size="lg" variant="outline" icon={ArrowRight}>
            See Our Work
          </Button>
        </div>
      </div>
    </section>
  );
}
