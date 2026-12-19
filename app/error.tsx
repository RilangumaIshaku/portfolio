"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Route-level error boundary. Styled with the same quiet tokens as the rest of
 * the site so a failure never drops the visitor into a default error screen.
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="shell pt-12">
      <p className="text-ink-muted">
        <span className="text-ink">David Ishaku</span>
      </p>

      <h1 className="mt-6 text-[1.0625rem] font-normal leading-[1.4706] tracking-[-0.01em] text-ink">
        Something went wrong on this page.
      </h1>

      <p className="mt-6 text-ink-muted">
        The page could not be shown. Try again, or go back to the homepage.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="button" onClick={reset} className="pill">
          Try again
        </button>
        <Link href="/" className="link">
          Back to the homepage
        </Link>
      </div>
    </div>
  );
}
