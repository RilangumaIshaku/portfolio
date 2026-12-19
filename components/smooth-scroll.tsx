"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Smooth scrolling and scroll-linked motion for the public site.
 *
 * - Lenis eases wheel scrolling (native momentum on touch stays untouched), so
 *   every scroll — wheel, keyboard, anchor — glides instead of stepping.
 * - GSAP ScrollTrigger adds the choreography: the hero drifts away on scroll,
 *   sections rise into place, lists stagger in, and project imagery drifts
 *   slowly inside its frame.
 * - Both libraries load lazily after hydration so they never delay first paint.
 * - Reduced-motion readers get none of it: content stays fully visible and
 *   scroll stays native.
 * - The admin area is left alone.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      try {
        const [{ default: Lenis }, gsapModule, triggerModule] = await Promise.all([
          import("lenis"),
          import("gsap"),
          import("gsap/ScrollTrigger"),
        ]);
        if (cancelled) return;

        const gsap = gsapModule.gsap ?? gsapModule.default;
        const ScrollTrigger = triggerModule.ScrollTrigger ?? triggerModule.default;
        gsap.registerPlugin(ScrollTrigger);

        const lenis = new Lenis({
          duration: 1.1,
          easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
          smoothWheel: true,
          wheelMultiplier: 0.95,
          touchMultiplier: 1.6,
          autoRaf: false,
        });

        lenis.on("scroll", ScrollTrigger.update);
        const raf = (time: number) => lenis.raf(time * 1000);
        gsap.ticker.add(raf);
        gsap.ticker.lagSmoothing(0);

        // If the page opened on a hash (e.g. /#about from another route),
        // place it with the same offset the anchors use. Fonts and images can
        // still shift the layout right after load, so the alignment is repeated
        // until the visitor takes over or the page settles.
        let hashSettled = false;
        let userMoved = false;
        const markMoved = () => {
          userMoved = true;
          hashSettled = true;
        };
        window.addEventListener("wheel", markMoved, { passive: true, once: true });
        window.addEventListener("touchstart", markMoved, { passive: true, once: true });
        window.addEventListener("keydown", markMoved, { once: true });

        const alignHash = () => {
          if (hashSettled || userMoved || !window.location.hash) return;
          let target: Element | null = null;
          try {
            target = document.querySelector(window.location.hash);
          } catch {
            target = null;
          }
          if (target) {
            lenis.scrollTo(target as HTMLElement, { immediate: true, offset: -12 });
          }
        };
        alignHash();
        const settleTimer = window.setTimeout(() => {
          alignHash();
          hashSettled = true;
        }, 1500);

        // In-page anchors glide to their target instead of jumping.
        const onClick = (event: MouseEvent) => {
          if (
            event.defaultPrevented ||
            event.button !== 0 ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          ) {
            return;
          }
          const anchor = (event.target as Element | null)?.closest?.(
            'a[href^="#"]'
          ) as HTMLAnchorElement | null;
          if (!anchor) return;
          const href = anchor.getAttribute("href");
          if (!href || href === "#") return;
          let target: Element | null = null;
          try {
            target = document.querySelector(href);
          } catch {
            target = null;
          }
          if (!target) return;
          event.preventDefault();
          hashSettled = true;
          lenis.scrollTo(target as HTMLElement, { offset: -12, duration: 1.2 });
          history.replaceState(null, "", href);
        };
        document.addEventListener("click", onClick);

        const ctx = gsap.context(() => {
          // Hero: a soft parallax exit as the opening statement leaves.
          const hero = document.querySelector<HTMLElement>("[data-hero]");
          const heroInner = hero?.querySelector<HTMLElement>("[data-hero-inner]");
          if (hero && heroInner) {
            gsap.to(heroInner, {
              y: () => -hero.offsetHeight * 0.16,
              opacity: 0.2,
              ease: "none",
              scrollTrigger: {
                trigger: hero,
                start: "top top",
                end: "bottom top",
                scrub: 0.6,
                invalidateOnRefresh: true,
              },
            });
          }

          // Sections and blocks rise in with a soft blur when they enter.
          gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((el) => {
            gsap.fromTo(
              el,
              { autoAlpha: 0, y: 32, filter: "blur(6px)" },
              {
                autoAlpha: 1,
                y: 0,
                filter: "blur(0px)",
                duration: 1.15,
                ease: "power3.out",
                clearProps: "filter,transform,opacity,visibility",
                scrollTrigger: {
                  trigger: el,
                  start: "top 88%",
                  once: true,
                },
              }
            );
          });

          // Lists and rows enter one after another.
          gsap.utils.toArray<HTMLElement>("[data-reveal-group]").forEach((group) => {
            const items = gsap.utils.toArray<HTMLElement>(
              "[data-reveal-item]",
              group
            );
            if (!items.length) return;
            gsap.fromTo(
              items,
              { autoAlpha: 0, y: 26 },
              {
                autoAlpha: 1,
                y: 0,
                duration: 1,
                ease: "power3.out",
                stagger: 0.09,
                clearProps: "transform,opacity,visibility",
                scrollTrigger: {
                  trigger: group,
                  start: "top 86%",
                  once: true,
                },
              }
            );
          });

          // Imagery drifts a few pixels inside the scroll, like a slow camera.
          gsap.utils.toArray<HTMLElement>(".stage").forEach((stage) => {
            gsap.fromTo(
              stage,
              { yPercent: 3 },
              {
                yPercent: -3,
                ease: "none",
                scrollTrigger: {
                  trigger: stage,
                  start: "top bottom",
                  end: "bottom top",
                  scrub: 0.5,
                },
              }
            );
          });
        });

        const refresh = () => {
          ScrollTrigger.refresh();
          alignHash();
        };
        window.addEventListener("load", refresh);
        document.fonts?.ready.then(refresh).catch(() => {});
        Array.from(document.images)
          .filter((img) => !img.complete)
          .forEach((img) => img.addEventListener("load", refresh, { once: true }));
        ScrollTrigger.refresh();

        cleanup = () => {
          window.clearTimeout(settleTimer);
          document.removeEventListener("click", onClick);
          window.removeEventListener("load", refresh);
          window.removeEventListener("wheel", markMoved);
          window.removeEventListener("touchstart", markMoved);
          window.removeEventListener("keydown", markMoved);
          gsap.ticker.remove(raf);
          ctx.revert();
          lenis.destroy();
        };
      } catch (error) {
        // Motion is an enhancement: if setup fails, the page stays fully usable.
        console.warn("Smooth scroll unavailable", error);
      }
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [pathname]);

  return null;
}
