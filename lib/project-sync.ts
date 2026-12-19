import type { Project } from "@/data/projects";

/**
 * Add the repository's projects in their curated order. Saved fields take
 * precedence, and projects created in the admin remain in the list.
 */
export function mergeProjectDefaults(saved: Project[], defaults: Project[]): Project[] {
  const byId = new Map(saved.filter((project) => project?.id).map((project) => [project.id, project]));
  const merged = defaults.map((project) => {
    const existing = byId.get(project.id);
    byId.delete(project.id);
    return existing ? { ...project, ...existing } : project;
  });
  return [...merged, ...byId.values()];
}
