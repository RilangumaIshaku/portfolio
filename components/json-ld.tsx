import { getSiteContentAsync } from "@/lib/siteContent";
import { readData } from "@/lib/data-store";
import { SITE_URL } from "@/lib/site-url";
import type { Project } from "@/data/projects";

/**
 * Server component that renders JSON-LD structured data for SEO.
 * Includes: Person, FAQ, and Project schemas.
 *
 * Reads through the data store so admin edits reach the markup on the next
 * revalidation, not only after the next deploy.
 */
export async function JsonLd() {
  const [content, faqs, projects] = await Promise.all([
    getSiteContentAsync(),
    readData<{ question: string; answer: string }[]>("faq", []),
    readData<Project[]>("projects", []),
  ]);

  const siteUrl = SITE_URL;

  // Person / Organization schema
  const personSchema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: content.site.name,
    jobTitle: "Frontend Engineer & Product Designer",
    url: siteUrl,
    email: content.site.email,
    sameAs: [
      content.site.socials.github,
      content.site.socials.linkedin,
      content.site.socials.twitter,
    ].filter(Boolean),
    knowsAbout: [
      "Frontend Engineering",
      "Product Design",
      "UI Design",
      "UX Design",
      "React",
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Design Systems",
      "Dashboard Design",
      "SaaS Product Design",
      "Responsive Web Development",
    ],
    description: content.site.description,
  };

  // FAQ schema (shows rich results in Google)
  const faqSchema =
    faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: {
              "@type": "Answer",
              text: faq.answer,
            },
          })),
        }
      : null;

  // Portfolio / CreativeWork schemas
  const projectSchemas = projects
    .filter((p) => Boolean(p?.id && p?.title))
    .map((project) => ({
      "@context": "https://schema.org",
      "@type": "CreativeWork",
      name: project.title,
      description: project.description,
      url: project.url || `${siteUrl}/work/${project.id}`,
      author: {
        "@type": "Person",
        name: content.site.name,
      },
      about: {
        "@type": "Thing",
        name: project.category,
      },
      keywords: (project.technologies || []).join(", "),
    }));

  // Escape "<" so a string in the data can never close the script tag early.
  const toJson = (value: unknown) =>
    JSON.stringify(value).replace(/</g, "\\u003c");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toJson(personSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJson(faqSchema) }}
        />
      )}
      {projectSchemas.map((schema, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: toJson(schema) }}
        />
      ))}
    </>
  );
}
