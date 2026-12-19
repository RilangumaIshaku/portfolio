import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Project } from "@/data/projects";
import { getProjectVisuals } from "@/lib/project-visuals";
import { LetterMotion } from "@/components/letter-motion";

export function GalleryProjectNav({
  projects,
  activeId,
  uploadedImages,
  label = "Browse projects",
}: {
  projects: Project[];
  activeId: string;
  uploadedImages: Record<string, string>;
  label?: string;
}) {
  return (
    <nav className="gallery-project-nav" aria-label={label}>
      <div className="gallery-project-nav__header">
        <span><LetterMotion text={label} /></span>
        <Link href="/work" className="gallery-project-nav__all">
          <ArrowLeft size={14} aria-hidden="true" />
          <LetterMotion text="All work" />
        </Link>
      </div>
      <ul className="gallery-project-nav__list">
        {projects.map((project) => {
          const image = getProjectVisuals(project, uploadedImages)[0]?.src;
          return (
            <li key={project.id}>
              <Link
                href={"/work/" + project.id + "/visuals"}
                aria-current={project.id === activeId ? "page" : undefined}
                className="gallery-project-nav__link"
              >
                {image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="" loading="lazy" />
                )}
                <LetterMotion text={project.title} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
