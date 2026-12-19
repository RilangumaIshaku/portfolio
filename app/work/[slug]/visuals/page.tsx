import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/components/navbar";
import { CaseViewToggle } from "@/components/case-view-toggle";
import { BackToTop } from "@/components/back-to-top";
import { Footer } from "@/components/footer";
import { ctaHref, getSiteContentAsync } from "@/lib/siteContent";
import { projects } from "@/data/projects";
import { getProjectAsync, getProjects } from "@/lib/projects";
import { getProjectVisuals } from "@/lib/project-visuals";
import { LetterMotion } from "@/components/letter-motion";
import { GalleryProjectNav } from "@/components/gallery-project-nav";

export const revalidate = 60;

export function generateStaticParams() {
  return projects.map((project) => ({ slug: project.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectAsync(slug);

  if (!project) return { title: "Project not found — David Ishaku" };

  return {
    title: `${project.title} — Visuals — David Ishaku`,
    description: `${project.title}: ${project.tagline ?? project.description}`,
    alternates: { canonical: `/work/${project.id}/visuals` },
    ...(getProjectVisuals(project, (await getSiteContentAsync()).images.projects).length === 0
      ? { robots: { index: false, follow: true } }
      : {}),
  };
}

/**
 * The imagery on its own, with the same header, title and toggle as the case
 * study so the two modes feel like one page rather than two.
 */
export default async function ProjectVisualsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [allProjects, content] = await Promise.all([
    getProjects(),
    getSiteContentAsync(),
  ]);
  const project = allProjects.find((item) => item.id === slug);

  if (!project) notFound();

  const visuals = getProjectVisuals(project, content.images.projects);

  return (
    <>
      <div className="shell-wide pt-12">
        <SiteHeader
          site={content.site}
          profileImage={content.images.profile}
          ctaHref={ctaHref(content.links.ctaTarget, true)}
          variant="detail"
          backHref="/work"
          backLabel="Back to the work gallery"
        />

        <main className="mx-auto mt-4 w-full max-w-[700px] pb-4">
          <header className="px-4 text-center md:px-0">
            <div className="flex flex-wrap items-center justify-center gap-[0.625rem]">
              <h1 className="display-serif text-[1.5rem] leading-[1.5]">
                <LetterMotion text={project.title} />
              </h1>
              {project.url && (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full bg-panel px-1.5 py-1 text-[0.75rem] leading-none text-ink transition-colors hover:bg-panel-soft"
                >
                  <LetterMotion text="Visit" />
                  <ArrowUpRight size={11} strokeWidth={1.8} />
                </a>
              )}
            </div>

            <p className="mt-4 text-meta text-ink-faint">{project.year}</p>

            <CaseViewToggle slug={project.id} active="visuals" />
          </header>

          <div className="mt-8 space-y-6 px-4 md:px-0">
            {visuals.length === 0 && (
              <div className="gallery-empty">
                <p><LetterMotion text="No visuals have been added for this project yet." /></p>
                <Link href={"/work/" + project.id} className="pill pill--quiet">
                  <LetterMotion text="Read case study" />
                </Link>
              </div>
            )}
            {visuals.map((item, index) => (
              <figure key={item.src + index} id={"visual-" + index} className="scroll-mt-6">
                <div className="stage stage-natural" data-media-cursor="eye">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.src}
                    alt={item.caption ?? `${project.title} — ${project.category}`}
                    loading={index === 0 ? "eager" : "lazy"}
                    decoding="async"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
                {item.caption && (
                  <figcaption className="mt-2.5 text-center text-meta text-ink-faint">
                    <LetterMotion text={item.caption} />
                  </figcaption>
                )}
              </figure>
            ))}
          </div>
          <GalleryProjectNav
            projects={allProjects}
            activeId={project.id}
            uploadedImages={content.images.projects}
            label="Continue browsing"
          />
        </main>
      </div>

      <BackToTop />
      <Footer site={content.site} />
    </>
  );
}
