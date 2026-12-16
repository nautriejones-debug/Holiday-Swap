"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { buttonClass, ErrorMessage } from "@/components/ui";

// Opens the chat with the seller about this item (or the existing one, if there is one).
export default function MessageButton({ listingId, sellerName }: { listingId: string; sellerName: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setError(null);
    setBusy(true);
    const { data, error } = await createClient().rpc("start_conversation", { listing: listingId });
    if (error || !data) {
      setBusy(false);
      const m = error?.message?.toLowerCase() ?? "";
      setError(
        m.includes("already sold")
          ? "Sorry, this item is already sold."
          : m.includes("verified")
            ? "Please finish verifying your phone before messaging sellers."
            : m.includes("not found")
              ? "This item was just removed by the seller."
              : friendlyError(error?.message),
      );
      return;
    }
    router.push(`/messages/${data}`);
  }

  return (
    <div className="space-y-2">
      <button type="button" onClick={open} disabled={busy} className={buttonClass}>
        {busy ? "Opening…" : `Message ${sellerName}`}
      </button>
      <ErrorMessage message={error} />
    </div>
  );
}
