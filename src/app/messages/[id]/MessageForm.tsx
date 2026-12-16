"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { MAX_MESSAGE_LENGTH } from "@/lib/messages";
import { ErrorMessage } from "@/components/ui";

export default function MessageForm({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottom = useRef<HTMLDivElement>(null);

  // Start at the newest message, like a text thread.
  useEffect(() => {
    bottom.current?.scrollIntoView({ block: "end" });
  }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    const text = body.trim();
    if (!text || busy) return;
    setError(null);
    setBusy(true);
    const { error } = await createClient().from("messages").insert({ conversation_id: conversationId, body: text });
    setBusy(false);
    if (error) {
      setError(friendlyError(error.message));
      return;
    }
    setBody("");
    router.refresh();
    setTimeout(() => bottom.current?.scrollIntoView({ block: "end", behavior: "smooth" }), 300);
  }

  return (
    <form onSubmit={send} className="sticky bottom-0 mt-3 space-y-2 bg-cream pb-4 pt-2">
      <ErrorMessage message={error} />
      <div className="flex items-end gap-2">
        <label className="sr-only" htmlFor="message">
          Message
        </label>
        <textarea
          id="message"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={MAX_MESSAGE_LENGTH}
          rows={2}
          placeholder="Write a message…"
          className="block w-full resize-none rounded-2xl border border-line bg-white px-4 py-3 text-base shadow-sm focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/30"
        />
        <button
          type="submit"
          disabled={busy || !body.trim()}
          className="shrink-0 rounded-full bg-coral px-5 py-3 text-base font-extrabold text-white hover:bg-coral-dark disabled:opacity-60"
        >
          {busy ? "…" : "Send"}
        </button>
      </div>
      <div ref={bottom} />
    </form>
  );
}
