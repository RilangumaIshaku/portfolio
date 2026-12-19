import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";
import { getProjects, withUploadedImages } from "@/lib/projects";
import { getSiteContentAsync } from "@/lib/siteContent";
import { hasVisuals } from "@/lib/project-visuals";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();

  // Use the same project list the pages render, so admin edits show up here too.
  const [content, storedProjects] = await Promise.all([
    getSiteContentAsync(),
    getProjects(),
  ]);
  const projects = withUploadedImages(storedProjects, content.images.projects);

  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "monthly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/work`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...projects.flatMap((project) => {
      const page = {
        url: `${SITE_URL}/work/${project.id}`,
        lastModified,
        changeFrequency: "yearly" as const,
        priority: 0.6,
      };

      // Only projects with imagery get a visuals route.
      if (!hasVisuals(project, content.images.projects)) return [page];

      return [
        page,
        {
          url: `${SITE_URL}/work/${project.id}/visuals`,
          lastModified,
          changeFrequency: "yearly" as const,
          priority: 0.4,
        },
      ];
    }),
  ];
}
