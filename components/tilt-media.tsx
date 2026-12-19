"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Subtle pointer-driven 3D tilt for imagery. The frame turns a few degrees
 * toward the cursor and eases back on leave. Mouse only, and skipped for
 * readers who ask for reduced motion; layout is untouched.
 */
export function TiltFrame({
  children,
  className,
  maxTilt = 2.5,
}: {
  children: ReactNode;
  className?: string;
  /** Maximum rotation in degrees at the edges of the frame. */
  maxTilt?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef<number | null>(null);

  const setTilt = (rotateX: number, rotateY: number) => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--tilt-x", `${rotateX.toFixed(2)}deg`);
    el.style.setProperty("--tilt-y", `${rotateY.toFixed(2)}deg`);
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width - 0.5;
    const py = (event.clientY - rect.top) / rect.height - 0.5;

    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      frame.current = null;
      setTilt(-py * maxTilt * 2, px * maxTilt * 2);
    });
  };

  const reset = () => {
    if (frame.current !== null) {
      cancelAnimationFrame(frame.current);
      frame.current = null;
    }
    setTilt(0, 0);
  };

  return (
    <div
      ref={ref}
      className={cn("tilt", className)}
      onPointerMove={onPointerMove}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      <div className="tilt__inner">{children}</div>
    </div>
  );
}
