"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Mail, RefreshCw, Inbox } from "lucide-react";

interface ContactMessage {
  name: string;
  email: string;
  company?: string;
  projectType?: string;
  budget?: string;
  message: string;
  submittedAt: string;
}

/**
 * Read-only inbox for notes sent through the contact form. Shows the newest
 * first. Submissions are stored by /api/contact in the contact_submissions
 * section of the data store.
 */
export function MessagesSection({ token }: { token: string }) {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-token": token,
        },
        body: JSON.stringify({ action: "get-messages" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Failed to load messages");
      setMessages(Array.isArray(json.data) ? json.data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load messages");
    }
    setLoading(false);
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold text-white/90 tracking-tight">
            Messages
          </h1>
          <p className="text-sm text-white/30 mt-1">
            Notes sent through the contact form, newest first.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-white/[0.04] border border-white/[0.06] text-xs text-white/40 hover:text-white/60 hover:bg-white/[0.08] transition-all disabled:opacity-40"
        >
          {loading ? (
            <Loader2 size={12} className="animate-spin" />
          ) : (
            <RefreshCw size={12} />
          )}
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/[0.06] p-4 text-xs text-red-400/80">
          {error}
        </div>
      )}

      {loading && messages.length === 0 ? (
        <div className="space-y-3 animate-pulse">
          <div className="h-24 rounded-2xl bg-white/[0.03]" />
          <div className="h-24 rounded-2xl bg-white/[0.03]" />
        </div>
      ) : messages.length === 0 && !error ? (
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] py-16 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] flex items-center justify-center mx-auto mb-4">
            <Inbox size={24} className="text-white/10" />
          </div>
          <p className="text-sm text-white/30 font-medium">No messages yet</p>
          <p className="text-xs text-white/15 mt-1.5">
            Notes sent through the contact form will show up here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {messages.map((item, index) => (
            <article
              key={`${item.submittedAt}-${index}`}
              className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-white/80">
                    {item.name}
                    {item.company && (
                      <span className="text-white/30 font-normal">
                        {" "}
                        · {item.company}
                      </span>
                    )}
                  </p>
                  <a
                    href={`mailto:${item.email}?subject=Re: your message`}
                    className="text-xs text-white/40 hover:text-white/70 transition-colors"
                  >
                    {item.email}
                  </a>
                </div>
                <time className="text-[11px] text-white/25 shrink-0">
                  {item.submittedAt
                    ? new Date(item.submittedAt).toLocaleString()
                    : ""}
                </time>
              </div>

              {(item.projectType || item.budget) && (
                <div className="flex flex-wrap gap-2">
                  {item.projectType && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-white/40">
                      {item.projectType}
                    </span>
                  )}
                  {item.budget && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-white/40">
                      {item.budget}
                    </span>
                  )}
                </div>
              )}

              <p className="text-[13px] leading-relaxed text-white/55 whitespace-pre-wrap bg-black/20 rounded-xl p-3.5 border border-white/[0.03]">
                {item.message}
              </p>

              <a
                href={`mailto:${item.email}?subject=Re: your message`}
                className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg bg-white/[0.06] border border-white/[0.08] text-[11px] text-white/50 hover:text-white/70 hover:bg-white/[0.10] transition-all"
              >
                <Mail size={11} /> Reply
              </a>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
