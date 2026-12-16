"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { buttonClass, ErrorMessage, Field, inputClass } from "./ui";

const KINDS = [
  { id: "idea", label: "💡 Idea" },
  { id: "problem", label: "🐞 Problem" },
  { id: "love", label: "❤️ Love it" },
  { id: "other", label: "💬 Other" },
] as const;

const FACES = ["😞", "🙁", "😐", "🙂", "😍"];

// The floating "Feedback" button members see on every page, and the pop-up it opens.
// Feedback goes to a table only the owner can read in Supabase.
export default function FeedbackButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<(typeof KINDS)[number]["id"]>("idea");
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open) dialog.current?.showModal();
    else dialog.current?.close();
  }, [open]);

  // Hide on chat screens, where the button would sit on top of "Send".
  if (/^\/messages\/.+/.test(pathname)) return null;

  function close() {
    setOpen(false);
    if (sent) {
      setSent(false);
      setMessage("");
      setRating(null);
      setKind("idea");
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = message.trim();
    if (!text) return setError("Please write a few words first.");
    if (busy) return;
    setError(null);
    setBusy(true);
    const { error } = await createClient()
      .from("feedback")
      .insert({ kind, message: text, rating, page: pathname.slice(0, 200) });
    setBusy(false);
    if (error) return setError(friendlyError(error.message));
    setSent(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-40 rounded-full bg-night px-4 py-3 text-sm font-extrabold text-white shadow-lg ring-2 ring-gold hover:bg-ink-soft"
      >
        💬 Feedback
      </button>

      <dialog
        ref={dialog}
        onClose={close}
        aria-labelledby="feedback-title"
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl bg-cream p-0 text-ink shadow-2xl backdrop:bg-night/60"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <h2 id="feedback-title" className="text-2xl font-semibold">
              {sent ? "Thank you! 🎉" : "Tell us what you think"}
            </h2>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mr-2 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl text-muted hover:bg-cream-dark"
            >
              ×
            </button>
          </div>

          {sent ? (
            <div className="mt-3 space-y-4">
              <p className="text-ink-soft">
                We read every note. Your feedback helps make The Season Swap better for all our neighbors.
              </p>
              <button type="button" onClick={close} className={buttonClass}>
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={send} className="mt-3 space-y-4">
              <p className="text-ink-soft">You&apos;re one of our first neighbors. What&apos;s working? What&apos;s not?</p>

              <fieldset>
                <legend className="text-sm font-medium">What kind of feedback?</legend>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {KINDS.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      aria-pressed={kind === k.id}
                      onClick={() => setKind(k.id)}
                      className={`rounded-2xl px-3 py-3 text-base font-bold ${
                        kind === k.id ? "bg-night text-white" : "bg-white text-ink ring-1 ring-line"
                      }`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="text-sm font-medium">How do you like the app so far? (optional)</legend>
                <div className="mt-2 flex justify-between gap-1">
                  {FACES.map((face, i) => (
                    <button
                      key={face}
                      type="button"
                      aria-label={`${i + 1} out of 5`}
                      aria-pressed={rating === i + 1}
                      onClick={() => setRating(rating === i + 1 ? null : i + 1)}
                      className={`flex h-12 flex-1 items-center justify-center rounded-2xl text-2xl ${
                        rating === i + 1 ? "bg-gold ring-2 ring-night" : "bg-white ring-1 ring-line"
                      }`}
                    >
                      {face}
                    </button>
                  ))}
                </div>
              </fieldset>

              <Field label="Your feedback">
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  rows={4}
                  maxLength={2000}
                  placeholder={
                    kind === "problem"
                      ? "What happened? What were you trying to do?"
                      : "Tell us anything. Ideas, confusing parts, what you'd love to see…"
                  }
                  className={inputClass}
                />
              </Field>

              <ErrorMessage message={error} />
              <button type="submit" disabled={busy} className={buttonClass}>
                {busy ? "Sending…" : "Send feedback"}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
