import Link from "next/link";
import { SectionLabel } from "@/components/section-label";
import { ProjectEntry } from "@/components/project-entry";
import type { Project } from "@/data/projects";
import { hasVisuals } from "@/lib/project-visuals";
import { LetterMotion } from "@/components/letter-motion";

/** Keep the featured highlight, followed by up to six project previews. */
export function Work({
  projects,
  labels,
}: {
  projects: Project[];
  labels: { highlights: string; projects: string };
}) {
  if (projects.length === 0) return null;

  const [highlight, ...rest] = projects;

  return (
    <>
      <section id="work" className="mt-11 scroll-mt-16">
        <div data-reveal>
          <SectionLabel>{labels.highlights}</SectionLabel>
        </div>
        <div className="mt-6">
          <ProjectEntry
            project={highlight}
            priority
            highlight
            visuals={hasVisuals(highlight)}
          />
        </div>
      </section>

      {rest.length > 0 && (
        <section id="projects" className="project-section mt-14 scroll-mt-16">
          <div data-reveal>
            <SectionLabel>{labels.projects}</SectionLabel>
          </div>
          <div className="project-grid mt-6">
            {rest.slice(0, 6).map((project) => (
              <ProjectEntry
                key={project.id}
                project={project}
                visuals={hasVisuals(project)}
              />
            ))}
          </div>
        </section>
      )}

      <div className="mt-8">
        <Link href="/work" className="pill pill--quiet">
          <LetterMotion text="See more / Gallery →" />
        </Link>
      </div>
    </>
  );
}
