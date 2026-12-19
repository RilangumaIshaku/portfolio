"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Provide scroll weight in browsers without CSS view timelines. */
export function LetterScrollFallback() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname?.startsWith("/admin") || CSS.supports("animation-timeline: view()")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let elements = Array.from(document.querySelectorAll<HTMLElement>(".letter-motion"));
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      const weights = elements.map((element) => {
        const top = element.getBoundingClientRect().top;
        const progress = Math.max(0, Math.min(1, (height - top) / (height * 0.55)));
        const range = element.closest("p, dd") ? 150 : 250;
        return Math.round(400 + range * progress);
      });
      elements.forEach((element, index) => {
        const weight = String(weights[index]);
        if (element.style.getPropertyValue("--letter-weight") !== weight) {
          element.style.setProperty("--letter-weight", weight);
        }
      });
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    const observer = new MutationObserver(() => {
      elements = Array.from(document.querySelectorAll<HTMLElement>(".letter-motion"));
      schedule();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      elements.forEach((element) => element.style.removeProperty("--letter-weight"));
    };
  }, [pathname]);

  return null;
}
