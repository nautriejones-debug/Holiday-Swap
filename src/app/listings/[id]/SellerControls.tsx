"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { STATUSES, type ListingStatus } from "@/lib/listings";
import { deletePhotos } from "@/lib/photos";
import { ErrorMessage, secondaryButtonClass } from "@/components/ui";

// Only shown to the seller. The database also refuses changes from anyone else.
export default function SellerControls({
  id,
  status,
  photos,
}: {
  id: string;
  status: ListingStatus;
  photos: string[];
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  async function setStatus(next: ListingStatus) {
    setError(null);
    setBusy(true);
    const { error } = await createClient().from("listings").update({ status: next }).eq("id", id);
    setBusy(false);
    if (error) setError(friendlyError(error.message));
    else router.refresh();
  }

  async function remove() {
    setError(null);
    setBusy(true);
    const { error } = await createClient().from("listings").delete().eq("id", id);
    if (error) {
      setBusy(false);
      setError(friendlyError(error.message));
      return;
    }
    await deletePhotos(photos);
    router.push("/listings/mine");
    router.refresh();
  }

  return (
    <section className="space-y-3 rounded-3xl bg-white p-4 ring-1 ring-line" aria-label="Manage your listing">
      <p className="font-extrabold text-ink">This is your listing</p>
      <fieldset>
        <legend className="text-sm font-medium text-ink">Status</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(Object.keys(STATUSES) as ListingStatus[]).map((s) => (
            <button
              key={s}
              type="button"
              disabled={busy || s === status}
              aria-pressed={s === status}
              onClick={() => setStatus(s)}
              className={`rounded-2xl px-2 py-3 text-sm font-bold ${s === status ? "bg-night text-white" : "bg-cream-dark text-ink"}`}
            >
              {STATUSES[s].label}
            </button>
          ))}
        </div>
      </fieldset>
      <ErrorMessage message={error} />
      <div className="grid grid-cols-2 gap-2">
        <Link href={`/listings/${id}/edit`} className={secondaryButtonClass}>
          Edit
        </Link>
        {confirmDelete ? (
          <button type="button" disabled={busy} onClick={remove} className="rounded-full bg-red-700 px-4 py-3 font-extrabold text-white">
            {busy ? "Deleting…" : "Yes, delete"}
          </button>
        ) : (
          <button type="button" onClick={() => setConfirmDelete(true)} className={secondaryButtonClass}>
            Delete
          </button>
        )}
      </div>
    </section>
  );
}
