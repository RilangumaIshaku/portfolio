"use client";

import { useState, type FormEvent } from "react";
import { SectionLabel } from "@/components/section-label";
import { LetterMotion } from "@/components/letter-motion";

type Status = "idle" | "loading" | "success" | "error";

interface FormData {
  name: string;
  email: string;
  company: string;
  message: string;
}

const EMPTY: FormData = { name: "", email: "", company: "", message: "" };

const inputClasses =
  "w-full border-0 border-b border-rule bg-transparent pb-2 pt-1.5 text-ink placeholder:text-ink-faint focus:border-ink focus:outline-none transition-colors";

/**
 * Contact: a short invitation, the two ways to reach me, and a form with three
 * fields. Submissions still go through the existing /api/contact route, so
 * rate limiting, storage and email delivery are unchanged.
 */
const STATUS_DOT: Record<string, string> = {
  green: "#22c55e",
  yellow: "#eab308",
  red: "#ef4444",
};

export function Contact({
  email,
  telegram,
  intro,
  label = "Contact.",
  availability,
}: {
  email: string;
  telegram?: string;
  intro?: string;
  label?: string;
  availability?: { status?: string; color?: string };
}) {
  const [formData, setFormData] = useState<FormData>(EMPTY);
  const [status, setStatus] = useState<Status>("idle");

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = event.target;
    setFormData((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setStatus("loading");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        setStatus("error");
        return;
      }

      setStatus("success");
      setFormData(EMPTY);
    } catch {
      setStatus("error");
    }
  };

  return (
    <section id="contact" className="mt-14 scroll-mt-16">
      <div data-reveal>
        <SectionLabel>{label}</SectionLabel>
      </div>

      {availability?.status && (
        <p className="mt-6 flex items-center gap-2 text-ink" data-reveal>
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor:
                STATUS_DOT[availability.color ?? "green"] ?? STATUS_DOT.green,
            }}
          />
          <LetterMotion text={availability.status} />
        </p>
      )}

      <div className={availability?.status ? "mt-3" : "mt-6"} data-reveal>
        <p className="text-ink-muted">{intro && <LetterMotion text={intro} />}</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1">
          <a href={`mailto:${email}`} className="link">
            <LetterMotion text={email} />
          </a>
          {telegram && (
            <>
              <span aria-hidden="true" className="text-ink-faint">
                ·
              </span>
              <a
                href={telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="link"
              >
                <LetterMotion text="Telegram" />
              </a>
            </>
          )}
        </p>
      </div>

      {status === "success" ? (
        <p className="mt-9 text-ink" role="status">
          <LetterMotion text="Thank you — your note has arrived. I’ll reply within a couple of days." />
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-9" data-reveal>
          <div className="grid gap-6 sm:grid-cols-2">
            <label className="block">
              <span className="meta block text-ink-faint"><LetterMotion text="Name" /></span>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                autoComplete="name"
                className={`${inputClasses} mt-1`}
                placeholder="Your name"
              />
            </label>

            <label className="block">
              <span className="meta block text-ink-faint"><LetterMotion text="Email" /></span>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                required
                autoComplete="email"
                className={`${inputClasses} mt-1`}
                placeholder="you@example.com"
              />
            </label>
          </div>

          <label className="mt-6 block">
            <span className="meta block text-ink-faint">
              <LetterMotion text="Company" />{" "}
              <span className="text-ink-faint/70"><LetterMotion text="(optional)" /></span>
            </span>
            <input
              type="text"
              name="company"
              value={formData.company}
              onChange={handleChange}
              autoComplete="organization"
              className={`${inputClasses} mt-1`}
              placeholder="Where you work"
            />
          </label>

          <label className="mt-6 block">
            <span className="meta block text-ink-faint"><LetterMotion text="Message" /></span>
            <textarea
              name="message"
              value={formData.message}
              onChange={handleChange}
              required
              rows={3}
              className={`${inputClasses} mt-1 resize-none`}
              placeholder="What are you building?"
            />
          </label>

          <div className="mt-7 flex items-center gap-4">
            <button
              type="submit"
              disabled={status === "loading"}
              className="pill disabled:cursor-wait disabled:opacity-60"
            >
              <LetterMotion text={status === "loading" ? "Sending" : "Send message"} />
            </button>

            {status === "error" && (
              <p className="text-meta text-ink-muted" role="alert">
                <LetterMotion text="That didn’t send. Try again, or email me directly." />
              </p>
            )}
          </div>
        </form>
      )}
    </section>
  );
}
