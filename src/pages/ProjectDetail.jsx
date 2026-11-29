import { Link, useParams } from "react-router-dom";
import { ArrowUpRight, Sparkles } from "lucide-react";
import BackLink from "../components/BackLink";
import CtaBand from "../components/CtaBand";
import ProjectCard from "../components/ProjectCard";
import Reveal, { RevealItem } from "../components/Reveal";
import SectionHeading from "../components/SectionHeading";
import NotFound from "./NotFound";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { useContent } from "../context/ContentContext";
import { categoryService, imageSizes } from "../data/projects";

export default function ProjectDetail() {
  const { slug } = useParams();
  const { projects, settings, getProjectBySlug, getServiceBySlug } = useContent();
  const project = getProjectBySlug(slug);
  useDocumentTitle(project ? `${project.client}: ${project.title} | ${settings.name}` : null);

  if (!project) return <NotFound />;

  const service = getServiceBySlug(categoryService[project.category]);
  const others = projects.filter((item) => item.slug !== project.slug);
  const related = [
    ...others.filter((item) => item.category === project.category),
    ...others.filter((item) => item.category !== project.category),
  ].slice(0, 3);
  const { width, height } = imageSizes[project.size] ?? imageSizes.square;

  const meta = [
    { label: "Client", value: project.client },
    { label: "Category", value: project.category },
    {
      label: "Service",
      value: service ? (
        <Link to={`/services/${service.slug}`} className="underline decoration-spark decoration-2 underline-offset-4 hover:decoration-ink">
          {service.title}
        </Link>
      ) : (
        project.category
      ),
    },
  ];

  return (
    <>
      <section aria-labelledby="project-title" className="grain relative overflow-hidden bg-paper pt-28 pb-12 md:pt-36 md:pb-16">
        <div aria-hidden="true" className="absolute -top-32 -left-32 -z-10 size-[480px] rounded-full bg-spark-2/20 blur-3xl" />

        <div className="container-x">
          <BackLink to="/work">All work</BackLink>

          <Reveal stagger className="mt-10 max-w-4xl">
            <RevealItem className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-ink px-3.5 py-1.5 font-sub text-sm font-semibold text-white">{project.category}</span>
              <span className="rounded-full border border-ink/10 px-3.5 py-1.5 font-sub text-sm font-medium text-ink">{project.client}</span>
            </RevealItem>
            <RevealItem
              as="h1"
              id="project-title"
              className="mt-6 text-[clamp(1.5rem,2.8vw,2.75rem)] leading-[1.08] font-semibold tracking-[-0.03em] text-balance"
            >
              {project.title}
            </RevealItem>
            <RevealItem as="p" className="mt-6 max-w-2xl text-lead text-pretty text-muted">
              {project.short}
            </RevealItem>
            {project.projectUrl && (
              <RevealItem className="mt-6">
                <a
                  href={project.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-spark px-6 font-sub text-sm font-semibold text-white transition-colors hover:bg-spark-dark"
                >
                  Visit Live Project
                  <ArrowUpRight aria-hidden="true" className="size-4" />
                </a>
              </RevealItem>
            )}
          </Reveal>

          <Reveal as="dl" className="mt-10 grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
            {meta.map((item) => (
              <div key={item.label}>
                <dt className="font-sub text-sm font-semibold tracking-[0.14em] text-muted uppercase">{item.label}</dt>
                <dd className="mt-1.5 font-medium text-ink">{item.value}</dd>
              </div>
            ))}
          </Reveal>
        </div>
      </section>

      <div className="bg-paper">
        <Reveal className="container-x">
          <div className="overflow-hidden rounded-3xl bg-ink shadow-lift">
            <img
              src={project.image}
              alt={`${project.client}: ${project.title}`}
              width={width}
              height={height}
              fetchPriority="high"
              decoding="async"
              className="aspect-[4/3] w-full object-cover md:aspect-[16/9]"
            />
          </div>
        </Reveal>
      </div>

      <section aria-label="Case study" className="bg-paper py-20 md:py-28">
        <div className="container-x grid gap-12 md:grid-cols-2 lg:gap-20">
          {[
            { title: "The challenge", text: project.challenge },
            { title: "Our solution", text: project.solution },
          ].map((block, index) => (
            <Reveal key={block.title} delay={index * 0.08}>
              <p className="flex items-center gap-3 font-sub text-sm font-semibold tracking-[0.18em] text-ink uppercase">
                <span aria-hidden="true" className="h-px w-8 bg-spark" />
                {String(index + 1).padStart(2, "0")}
              </p>
              <h2 className="mt-4 text-h2">{block.title}</h2>
              <p className="mt-5 text-lead text-pretty">{block.text}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section aria-labelledby="outcomes-title" className="grain relative overflow-hidden bg-ink py-20 md:py-28">
        <div aria-hidden="true" className="pointer-events-none absolute top-0 left-1/2 size-[640px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-spark/20 blur-3xl" />
        <div className="container-x relative">
          <SectionHeading
            id="outcomes-title"
            theme="dark"
            eyebrow="Outcomes"
            title="What changed"
            description="Placeholder outcomes. Replace them with real, verified results for this project."
          />
          <Reveal stagger as="ul" className="mt-12 grid gap-5 md:grid-cols-3">
            {project.results.map((result) => (
              <RevealItem as="li" key={result} className="rounded-3xl border border-white/10 bg-white/[0.04] p-7">
                <span className="grid size-11 place-items-center rounded-xl bg-spark text-white">
                  <Sparkles aria-hidden="true" className="size-5" />
                </span>
                <p className="mt-6 text-lg leading-snug text-white">{result}</p>
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <section aria-labelledby="related-work-title" className="bg-mist py-20 md:py-28">
        <div className="container-x">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <SectionHeading id="related-work-title" eyebrow="More work" title="You might also like" />
            <Link
              to="/work"
              className="group inline-flex min-h-11 shrink-0 items-center gap-2 font-sub text-[15px] font-semibold text-ink"
            >
              View all projects
              <ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </Link>
          </div>
          <Reveal stagger as="ul" className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {related.map((item) => (
              <RevealItem as="li" key={item.slug} className="h-[380px]">
                <ProjectCard project={item} />
              </RevealItem>
            ))}
          </Reveal>
        </div>
      </section>

      <div className="bg-mist">
        <CtaBand
          title="Want results like these?"
          text="Let's turn your next idea into work people remember and numbers you can be proud of."
        />
      </div>
    </>
  );
}
