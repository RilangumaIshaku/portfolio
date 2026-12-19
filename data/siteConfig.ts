export const siteConfig = {
  name: "David Ishaku",
  brand: "David",
  tagline: "Frontend Engineer & Product Designer",
  description:
    "Frontend engineer and product designer based in Nigeria, working remotely. I design and build product interfaces with React, Next.js, TypeScript and Tailwind CSS.",

  email: "davidishaku560@gmail.com",

  // Username-based Telegram — never expose a phone number publicly.
  telegram: "https://t.me/rilanguma",

  // Optional CV link. Leave empty until a file exists in public/ (e.g. "/resume.pdf").
  resumeUrl: "",

  socials: {
    github: "https://github.com/RilangumaIshaku",
    linkedin: "https://linkedin.com/in/Rilanguma",
    twitter: "https://twitter.com/rilanguma",
  },

  seo: {
    title: "David Ishaku — Frontend Engineer & Product Designer",
    description:
      "Frontend engineer and product designer building clear, polished product interfaces — dashboards, SaaS tools and web apps — with React, Next.js, TypeScript and Tailwind CSS.",
    // Empty → the generated /opengraph-image card is used for og: and twitter:.
    ogImage: "",
  },
} as const;
