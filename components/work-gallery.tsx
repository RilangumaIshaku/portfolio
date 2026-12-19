"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, Columns2, LayoutGrid, Square } from "lucide-react";
import { LetterMotion } from "@/components/letter-motion";
import { getProjectVisuals } from "@/lib/project-visuals";
import { cn } from "@/lib/utils";
import type { Project } from "@/data/projects";

type Density = 1 | 2 | 4;
type Sort = "latest" | "random";

/** Browse the actual project images, with a case-study link for each project. */
export function WorkGallery({ projects }: { projects: Project[] }) {
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState<Sort>("latest");
  const [density, setDensity] = useState<Density>(4);
  const [seed, setSeed] = useState(0);
  const categoryMenu = useRef<HTMLDetailsElement>(null);

  const categories = useMemo(
    () => ["All", ...Array.from(new Set(projects.map((project) => project.category)))],
    [projects]
  );

  const visible = useMemo(() => {
    const filtered = category === "All"
      ? [...projects]
      : projects.filter((project) => project.category === category);
    if (sort === "latest") {
      return filtered.sort((a, b) => Number(b.year ?? 0) - Number(a.year ?? 0));
    }
    return filtered
      .map((project, index) => ({ project, key: Math.sin(seed + index * 97.13) }))
      .sort((a, b) => a.key - b.key)
      .map((entry) => entry.project);
  }, [projects, category, sort, seed]);

  return (
    <div className="mt-10 px-4">
      <div className="gallery-controls">
        <details
          ref={categoryMenu}
          className="gallery-categories"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}
        >
          <summary aria-label={"Filter by category: " + category}>
            <LetterMotion text={category} /> <ChevronDown size={15} aria-hidden="true" />
          </summary>
          <div className="gallery-categories__menu">
            {categories.map((item) => (
              <button key={item} type="button" aria-pressed={category === item}
                onClick={() => {
                  setCategory(item);
                  if (categoryMenu.current) {
                    categoryMenu.current.open = false;
                    categoryMenu.current.querySelector("summary")?.focus();
                  }
                }}>
                <LetterMotion text={item} />
              </button>
            ))}
          </div>
        </details>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3" role="group" aria-label="Order">
            <button type="button" onClick={() => setSort("latest")} aria-pressed={sort === "latest"}
              className={cn("gallery-filter", sort === "latest" && "gallery-filter--active")}>
              <LetterMotion text="Latest" />
            </button>
            <button type="button" onClick={() => { setSort("random"); setSeed((value) => value + 1); }}
              aria-pressed={sort === "random"}
              className={cn("gallery-filter", sort === "random" && "gallery-filter--active")}>
              <LetterMotion text="Random" />
            </button>
          </div>
          <div className="hidden items-center gap-1 lg:flex" role="group" aria-label="Grid density">
            {([
              { value: 4, Icon: LayoutGrid, label: "Grid view" },
              { value: 2, Icon: Columns2, label: "Two-column view" },
              { value: 1, Icon: Square, label: "Single-column view" },
            ] as const).map(({ value, Icon, label }) => (
              <button key={value} type="button" onClick={() => setDensity(value)}
                aria-label={label} title={label} aria-pressed={density === value}
                className={cn("flex h-8 w-8 items-center justify-center rounded-md",
                  density === value ? "bg-panel text-ink" : "text-ink-faint hover:text-ink")}>
                <Icon size={16} strokeWidth={1.6} />
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="work-gallery-grid" data-density={density}>
        {visible.flatMap((project) => {
          const images = getProjectVisuals(project);
          const items = images.length ? images : [null];
          return items.map((item, index) => (
            <figure key={project.id + "-" + index} className="work-gallery-item">
              <Link
                href={"/work/" + project.id + (item ? "/visuals" + (index ? "#visual-" + index : "") : "")}
                aria-label={"View " + project.title + (item ? " visual " + (index + 1) : " case study")}
                className="work-gallery-image"
              >
                {item ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.src} alt={item.caption || project.title + " — " + project.category}
                    loading="lazy" decoding="async" />
                ) : (
                  <span className="work-gallery-empty"><LetterMotion text={project.title} /></span>
                )}
              </Link>
              <figcaption className="mt-3">
                <Link href={"/work/" + project.id} className="text-ink hover:text-ink-muted">
                  <LetterMotion text={project.title} />
                </Link>
                <p className="text-meta text-ink-faint">
                  <LetterMotion text={item?.caption || project.category} />
                </p>
              </figcaption>
            </figure>
          ));
        })}
      </div>
      {visible.length === 0 && <p className="mt-10 text-meta text-ink-muted">Nothing in this category yet.</p>}
    </div>
  );
}
