import { SectionLabel } from "@/components/section-label";
import { LetterMotion } from "@/components/letter-motion";

export function About({
  paragraphs,
  label = "About.",
}: {
  paragraphs: string[];
  label?: string;
}) {
  if (paragraphs.length === 0) return null;

  return (
    <section id="about" className="mt-14 scroll-mt-16">
      <div data-reveal>
        <SectionLabel>{label}</SectionLabel>
      </div>

      <div className="mt-6 space-y-6 text-ink-muted" data-reveal-group>
        {paragraphs.map((paragraph, index) => (
          <p key={index} data-reveal-item>
            <LetterMotion text={paragraph} />
          </p>
        ))}
      </div>
    </section>
  );
}
