import { Fragment } from "react";
import type { SiteContent } from "@/lib/siteContent";
import { CopyEmail } from "@/components/copy-email";

/**
 * Splits the headline into words for the staggered entrance. Each word sits in
 * an overflow-hidden wrapper, slides up from under its own baseline, and lands
 * with a soft ease — the "display type arrives" moment of the hero.
 */
function SplitWords({ text, baseDelay = 0 }: { text: string; baseDelay?: number }) {
  const words = text.trim().split(/\s+/).filter(Boolean);
  return (
    <>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span className="word">
            <span
              className="word__in"
              style={{ animationDelay: `${baseDelay + index * 44}ms` }}
            >
              {word}
            </span>
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </>
  );
}

/** First sentence becomes the display title, the rest reads as a serif deck. */
function splitHeadline(headline: string) {
  const clean = headline.trim();
  const match = clean.match(/^(.+?[.!?])\s+(.+)$/);
  if (!match) return { title: clean, follow: "" };
  return { title: match[1], follow: match[2] };
}

/**
 * The introduction: a wide editorial opening. The display serif carries the
 * statement, a serif deck finishes it, and the supporting copy, actions and
 * contact links sit beside it. On scroll the block glides away (SmoothScroll);
 * every word still comes from the same content record as before.
 */
export function Introduction({ content }: { content: SiteContent }) {
  const { site, hero } = content;

  const profiles = [
    ...(site.resumeUrl ? [{ label: "Résumé", href: site.resumeUrl }] : []),
    { label: "X", href: site.socials.twitter },
    { label: "GitHub", href: site.socials.github },
    { label: "LinkedIn", href: site.socials.linkedin },
  ].filter((profile) => Boolean(profile.href));

  const { title, follow } = splitHeadline(hero.headline);
  const titleWords = title.split(/\s+/).length;

  return (
    <section className="hero" data-hero aria-labelledby="intro-heading">
      <div className="hero__aura" aria-hidden="true" />
      <div className="hero__wash" aria-hidden="true" />

      <div className="shell-wide">
        <div className="hero__inner" data-hero-inner>
          <p
            className="hero__eyebrow hero-entrance"
            style={{ animationDelay: "60ms" }}
          >
            <span className="hero__dot" aria-hidden="true" />
            <span className="text-ink">{site.name}</span>
            {site.tagline && (
              <>
                <span aria-hidden="true"> · </span>
                {site.tagline}
              </>
            )}
          </p>

          <h1 id="intro-heading" className="hero__title display-serif">
            <SplitWords text={title} baseDelay={120} />
          </h1>

          <div className="hero__row">
            {follow && (
              <p className="hero__follow display-serif">
                <SplitWords text={follow} baseDelay={120 + titleWords * 40} />
              </p>
            )}

            <div className="hero__body">
              <p
                className="hero__lead hero-entrance"
                style={{ animationDelay: "560ms" }}
              >
                {hero.subtitle}
              </p>

              {hero.approach && (
                <p
                  className="hero__approach hero-entrance"
                  style={{ animationDelay: "640ms" }}
                >
                  {hero.approach}
                </p>
              )}

              <div
                className="hero__actions hero-entrance"
                style={{ animationDelay: "720ms" }}
              >
                <a
                  href={hero.ctaPrimaryTarget || "#contact"}
                  className="pill hero-cta"
                >
                  <span className="pill__labels">
                    <span className="pill__label">{hero.ctaPrimary}</span>
                    <span className="pill__label pill__label--alt" aria-hidden="true">
                      Get in touch
                    </span>
                  </span>
                </a>
                <a
                  href={hero.ctaSecondaryTarget || "#work"}
                  className="hero__more"
                >
                  {hero.ctaSecondary}
                  <span aria-hidden="true" className="hero__arrow">
                    ↓
                  </span>
                </a>
              </div>

              <div
                className="hero__profiles hero-entrance"
                style={{ animationDelay: "800ms" }}
              >
                {profiles.length > 0 ? "You can find me on" : "You can email me at"}{" "}
                {profiles.map((profile, index) => {
                  const isLast = index === profiles.length - 1;
                  const separator =
                    index === 0
                      ? ""
                      : isLast
                        ? profiles.length === 2
                          ? " or "
                          : ", or "
                        : ", ";
                  return (
                    <span key={profile.label}>
                      {separator}
                      <span className="whitespace-nowrap">
                        <a
                          href={profile.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="link"
                        >
                          {profile.label}
                        </a>
                        {isLast ? "," : ""}
                      </span>
                    </span>
                  );
                })}
                {profiles.length > 0 && " or email me at "}
                <span className="whitespace-nowrap">
                  <CopyEmail email={site.email} />
                  {site.telegram ? "," : "."}
                </span>
                {site.telegram && (
                  <>
                    {" or on "}
                    <span className="whitespace-nowrap">
                      <a
                        href={site.telegram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="link"
                      >
                        Telegram
                      </a>
                      .
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <a
          href="#work"
          className="hero__scroll hero-entrance"
          style={{ animationDelay: "920ms" }}
        >
          <span>Scroll</span>
          <span className="hero__scroll-line" aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
