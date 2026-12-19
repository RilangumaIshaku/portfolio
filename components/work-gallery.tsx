"use client";

import { useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Columns2, LayoutGrid, Square } from "lucide-react";
import { LetterMotion } from "@/components/letter-motion";
import { GalleryLightbox, type GalleryEntry } from "@/components/gallery-lightbox";
import { getProjectVisuals } from "@/lib/project-visuals";
import { galleryTypes, getGalleryType, type GalleryType } from "@/lib/gallery-types";
import { cn } from "@/lib/utils";
import type { Project } from "@/data/projects";

type Density = 1 | 2 | 4;
type Sort = "latest" | "random";

export function WorkGallery({ projects }: { projects: Project[] }) {
  const [category, setCategory] = useState<"All" | GalleryType>("All");
  const [sort, setSort] = useState<Sort>("latest");
  const [density, setDensity] = useState<Density>(4);
  const [seed, setSeed] = useState(0);
  const [opened, setOpened] = useState<{ entries: GalleryEntry[]; index: number } | null>(null);
  const categoryMenu = useRef<HTMLDetailsElement>(null);
  const thumbnails = useRef(new Map<string, HTMLImageElement>());
  const reducedMotion = useReducedMotion();

  const visible = useMemo(() => {
    const entries = projects.flatMap((project) => {
      const images = getProjectVisuals(project);
      return (images.length ? images : [null]).map((image, index): GalleryEntry => ({
        id: project.id + "-" + index,
        project,
        image,
        type: getGalleryType(image?.visualType, getGalleryType(project.visualType)),
      }));
    }).filter((entry) => category === "All" || entry.type === category);
    if (sort === "latest") {
      return entries.sort((a, b) => Number(b.project.year ?? 0) - Number(a.project.year ?? 0));
    }
    return entries
      .map((entry, index) => ({ entry, key: Math.sin(seed + index * 97.13) }))
      .sort((a, b) => a.key - b.key)
      .map(({ entry }) => entry);
  }, [projects, category, sort, seed]);

  const images = visible.filter((entry) => entry.image);

  function openViewer(entry: GalleryEntry) {
    const index = images.findIndex((item) => item.id === entry.id);
    const open = () => setOpened({ entries: images, index });
    if (!document.startViewTransition || reducedMotion) {
      open();
      return;
    }
    const image = thumbnails.current.get(entry.id);
    if (image) image.style.viewTransitionName = "gallery-active-image";
    const transition = document.startViewTransition(() => {
      if (image) image.style.viewTransitionName = "";
      flushSync(open);
      const viewerImage = document.querySelector<HTMLImageElement>(".gallery-lightbox__visual img");
      if (viewerImage) viewerImage.style.viewTransitionName = "gallery-active-image";
    });
    void transition.finished.catch(() => {}).finally(() => {
      const viewerImage = document.querySelector<HTMLImageElement>(".gallery-lightbox__visual img");
      if (viewerImage) viewerImage.style.viewTransitionName = "";
      if (image) image.style.viewTransitionName = "";
    });
  }

  function closeViewer(id: string) {
    if (!document.startViewTransition || reducedMotion) {
      setOpened(null);
      return;
    }
    const viewerImage = document.querySelector<HTMLImageElement>(".gallery-lightbox__visual img");
    const image = thumbnails.current.get(id);
    if (viewerImage) viewerImage.style.viewTransitionName = "gallery-active-image";
    const transition = document.startViewTransition(() => {
      flushSync(() => setOpened(null));
      if (image) image.style.viewTransitionName = "gallery-active-image";
    });
    void transition.finished.catch(() => {}).finally(() => {
      if (image) image.style.viewTransitionName = "";
      if (viewerImage) viewerImage.style.viewTransitionName = "";
    });
  }

  return (
    <div className="mt-10 px-4">
      <div className="gallery-controls">
        <details ref={categoryMenu} className="gallery-categories"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}>
          <summary aria-label={"Filter by category: " + category}>
            <LetterMotion text={category} /> <ChevronDown size={15} aria-hidden="true" />
          </summary>
          <div className="gallery-categories__menu">
            {(["All", ...galleryTypes] as const).map((item) => (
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
        <AnimatePresence initial={false} mode="popLayout">
          {visible.map((entry) => (
            <motion.figure key={entry.id} layout={reducedMotion ? false : "position"}
              initial={reducedMotion ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
              transition={{ duration: reducedMotion ? 0 : 0.3, ease: [0.22, 1, 0.36, 1] }}
              className="work-gallery-item">
              {entry.image ? (
                <button type="button" className="work-gallery-image"
                  aria-label={"Open " + entry.project.title + " visual"}
                  onClick={() => openViewer(entry)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img ref={(element) => {
                    if (element) thumbnails.current.set(entry.id, element);
                    else thumbnails.current.delete(entry.id);
                  }} src={entry.image.src} alt={entry.image.caption || entry.project.title}
                    loading="lazy" decoding="async" />
                </button>
              ) : (
                <Link href={"/work/" + entry.project.id} className="work-gallery-image">
                  <span className="work-gallery-empty"><LetterMotion text={entry.project.title} /></span>
                </Link>
              )}
              <figcaption className="mt-3">
                <Link href={"/work/" + entry.project.id} className="text-ink hover:text-ink-muted">
                  <LetterMotion text={entry.project.title} />
                </Link>
                <p className="text-meta text-ink-faint">
                  <LetterMotion text={entry.image?.caption || entry.project.category} />
                </p>
              </figcaption>
            </motion.figure>
          ))}
        </AnimatePresence>
      </div>
      {visible.length === 0 && <p className="mt-10 text-meta text-ink-muted">Nothing in this category yet.</p>}
      {opened && <GalleryLightbox entries={opened.entries} initialIndex={opened.index}
        onClose={closeViewer} />}
    </div>
  );
}
