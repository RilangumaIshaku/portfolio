import type { Project, ProjectGalleryItem } from "@/data/projects";

// These two uploaded files contain the same image under different names.
const imageAliases: Record<string, string> = {
  "/uploads/project-kasuwa-1787472899158.png": "/uploads/project-kasuwa-image-1787472764271.png",
};

function imageKey(src: string): string {
  return imageAliases[src] || src;
}

/**
 * Every image a project actually has: the hero (with any admin override) first,
 * then the gallery, with duplicates removed. Used by the visuals route, the
 * "Visuals only" toggle and the per-project gallery links, so all three agree
 * on what counts as an image.
 */
export function getProjectVisuals(
  project: Project,
  uploadedImages: Record<string, string> = {}
): ProjectGalleryItem[] {
  const hero = uploadedImages[project.id] || project.image;
  const items: ProjectGalleryItem[] = [];

  if (hero) {
    const matching = project.gallery?.find((item) => item?.src && imageKey(item.src) === imageKey(hero));
    items.push({ ...matching, src: hero });
  }

  for (const item of project.gallery ?? []) {
    if (!item?.src) continue;
    if (items.some((existing) => imageKey(existing.src) === imageKey(item.src))) continue;
    items.push(item);
  }

  return items;
}

export function hasVisuals(
  project: Project,
  uploadedImages: Record<string, string> = {}
): boolean {
  return getProjectVisuals(project, uploadedImages).length > 0;
}
