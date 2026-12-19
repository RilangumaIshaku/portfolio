"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, X } from "lucide-react";
import type { Project, ProjectGalleryItem } from "@/data/projects";
import type { GalleryType } from "@/lib/gallery-types";

export interface GalleryEntry {
  id: string;
  project: Project;
  image: ProjectGalleryItem | null;
  type: GalleryType;
}

export function GalleryLightbox({ entries, initialIndex, onClose }: {
  entries: GalleryEntry[];
  initialIndex: number;
  onClose: (id: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [index, setIndex] = useState(initialIndex);
  const [direction, setDirection] = useState(1);
  const [closing, setClosing] = useState(false);
  const reducedMotion = useReducedMotion();
  const entry = entries[index];
  const sharedTransition = typeof document !== "undefined" && !!document.startViewTransition && !reducedMotion;

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const previousFocus = document.activeElement as HTMLElement | null;
    const previousOverflow = document.documentElement.style.overflow;
    element.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      element.close();
      document.documentElement.style.overflow = previousOverflow;
      previousFocus?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  }, []);

  function requestClose() {
    if (closing) return;
    if (sharedTransition || reducedMotion) {
      onClose(entry.id);
      return;
    }
    setClosing(true);
    closeTimer.current = setTimeout(() => onClose(entry.id), 220);
  }

  function move(step: number) {
    if (entries.length < 2) return;
    setDirection(step);
    setIndex((current) => (current + step + entries.length) % entries.length);
  }

  if (!entry?.image) return null;

  return (
    <motion.dialog ref={dialog} className="gallery-lightbox" data-lenis-prevent
      aria-label="Work image viewer"
      initial={sharedTransition ? false : { opacity: 0 }} animate={{ opacity: closing ? 0 : 1 }}
      transition={{ duration: reducedMotion ? 0 : 0.24 }}
      onCancel={(event) => { event.preventDefault(); requestClose(); }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          move(event.key === "ArrowRight" ? 1 : -1);
        }
      }}>
      <div className="gallery-lightbox__inner">
        <header className="gallery-lightbox__header">
          <button type="button" className="gallery-lightbox__button" onClick={requestClose} aria-label="Close viewer">
            <X size={20} />
          </button>
          <span className="text-meta text-ink-muted">Work Gallery</span>
        </header>
        <div className="gallery-lightbox__stage">
          <AnimatePresence initial={false} custom={direction} mode="wait">
            <motion.div key={entry.id} custom={direction}
              className="gallery-lightbox__visual"
              variants={{
                enter: (step: number) => ({ opacity: 0, x: reducedMotion ? 0 : step * 32, scale: reducedMotion ? 1 : 0.98 }),
                center: { opacity: 1, x: 0, scale: 1 },
                exit: (step: number) => ({ opacity: 0, x: reducedMotion ? 0 : step * -32, scale: reducedMotion ? 1 : 0.98 }),
              }}
              initial="enter" animate="center" exit="exit"
              transition={{ duration: reducedMotion ? 0 : 0.22, ease: [0.22, 1, 0.36, 1] }}
              drag={entries.length > 1 ? "x" : false} dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.15} onDragEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 60) move(info.offset.x < 0 ? 1 : -1);
              }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={entry.image.src} alt={entry.image.caption || entry.project.title}
                draggable={false} />
            </motion.div>
          </AnimatePresence>
        </div>
        <footer className="gallery-lightbox__footer">
          <div className="gallery-lightbox__description" aria-live="polite">
            <p className="text-meta text-ink-faint">{entry.type}{entry.project.year ? " · " + entry.project.year : ""}</p>
            <h2 className="display-serif">{entry.project.title}</h2>
            {entry.image.caption && <p className="text-meta text-ink-muted">{entry.image.caption}</p>}
            <Link href={"/work/" + entry.project.id} onClick={() => onClose(entry.id)}
              className="gallery-lightbox__case">View project <ArrowUpRight size={15} /></Link>
          </div>
          <nav className="gallery-lightbox__navigation" aria-label="Image navigation">
            <button type="button" className="gallery-lightbox__button" onClick={() => move(-1)}
              disabled={entries.length < 2} aria-label="Previous image"><ArrowLeft size={19} /></button>
            <span className="text-meta" aria-live="polite">{index + 1} / {entries.length}</span>
            <button type="button" className="gallery-lightbox__button" onClick={() => move(1)}
              disabled={entries.length < 2} aria-label="Next image"><ArrowRight size={19} /></button>
          </nav>
        </footer>
      </div>
    </motion.dialog>
  );
}
