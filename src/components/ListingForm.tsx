"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { CITIES } from "@/lib/cities";
import { CATEGORIES, MAX_PHOTOS, photoUrl, type Listing } from "@/lib/listings";
import { deletePhotos, uploadPhoto } from "@/lib/photos";
import { buttonClass, ErrorMessage, Field, inputClass } from "@/components/ui";

// A photo already saved (path) or just picked on the phone (file).
type Photo = { key: string; path?: string; file?: File; preview: string };

export default function ListingForm({
  userId,
  defaultCity,
  listing,
}: {
  userId: string;
  defaultCity: string;
  listing?: Listing; // present when editing
}) {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Photo[]>(
    (listing?.photos ?? []).map((path) => ({ key: path, path, preview: photoUrl(path) })),
  );
  const [free, setFree] = useState(listing?.price_cents === 0);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  // Free the memory used by previews of picked photos when they go away.
  const previews = useRef(photos);
  previews.current = photos;
  useEffect(
    () => () =>
      previews.current.forEach((p) => p.file && URL.revokeObjectURL(p.preview)),
    [],
  );

  function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const all = Array.from(e.target.files ?? []);
    const picked = all.filter((f) => f.type.startsWith("image/"));
    e.target.value = "";
    setError(null);
    const room = MAX_PHOTOS - photos.length;
    if (picked.length < all.length)
      setError("We couldn't use one of those photos. Please pick a JPG or PNG picture.");
    else if (picked.length > room) setError(`You can add up to ${MAX_PHOTOS} photos.`);
    setPhotos((prev) => [
      ...prev,
      ...picked.slice(0, room).map((file) => ({
        key: crypto.randomUUID(),
        file,
        preview: URL.createObjectURL(file),
      })),
    ]);
  }

  function removePhoto(key: string) {
    setPhotos((prev) => {
      const gone = prev.find((p) => p.key === key);
      if (gone?.file) URL.revokeObjectURL(gone.preview);
      return prev.filter((p) => p.key !== key);
    });
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const form = new FormData(e.currentTarget);

    if (photos.length === 0) {
      setError("Please add at least one photo. Listings with photos get far more interest.");
      return;
    }
    let priceCents = 0;
    if (!free) {
      const raw = String(form.get("price")).replace(/[$,\s]/g, "");
      const dollars = Number(raw);
      if (!raw || !Number.isFinite(dollars) || dollars < 0 || dollars > 10000) {
        setError("Please enter a price between $0 and $10,000, or check “It's free”.");
        return;
      }
      priceCents = Math.round(dollars * 100);
    }

    // Upload new photos first, then save the listing.
    const uploaded: string[] = [];
    try {
      setBusy("Uploading photos…");
      const paths: string[] = [];
      for (const p of photos) {
        if (p.path) paths.push(p.path);
        else if (p.file) {
          const path = await uploadPhoto(userId, p.file);
          uploaded.push(path);
          paths.push(path);
        }
      }

      setBusy("Saving…");
      const fields = {
        title: String(form.get("title")).trim(),
        description: String(form.get("description")).trim(),
        price_cents: priceCents,
        category: String(form.get("category")),
        city: String(form.get("city")),
        pickup_area: String(form.get("pickup_area")).trim(),
        photos: paths,
      };
      const supabase = createClient();
      const result = listing
        ? await supabase.from("listings").update(fields).eq("id", listing.id).select("id").single()
        : await supabase.from("listings").insert(fields).select("id").single();
      if (result.error) throw result.error;

      // Tidy up photos the seller removed while editing.
      if (listing) await deletePhotos(listing.photos.filter((p) => !paths.includes(p)));

      router.push(`/listings/${result.data.id}`);
      router.refresh();
    } catch (err) {
      await deletePhotos(uploaded);
      setBusy(null);
      setError(friendlyError(err instanceof Error ? err.message : String(err)));
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <span className="text-sm font-medium text-ink">
          Photos <span className="text-muted">({photos.length} of {MAX_PHOTOS})</span>
        </span>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {photos.map((p, i) => (
            <div key={p.key} className="relative aspect-square overflow-hidden rounded-2xl bg-cream-dark">
              <img src={p.preview} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => removePhoto(p.key)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute right-1 top-1 flex h-7 w-7 items-center justify-center rounded-full bg-night/80 text-white"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              {i === 0 && (
                <span className="absolute bottom-1 left-1 rounded-full bg-white/90 px-2 text-xs font-bold text-ink">
                  Cover
                </span>
              )}
            </div>
          ))}
          {photos.length < MAX_PHOTOS && (
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              className="flex aspect-square flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-white text-sm font-bold text-coral"
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Add
            </button>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          onChange={onPick}
          className="hidden"
          aria-label="Add photos"
        />
        <span className="mt-1 block text-sm text-muted">
          Good light helps. The first photo is the one people see while browsing.
        </span>
      </div>

      <Field label="What are you selling?">
        <input
          name="title"
          required
          minLength={3}
          maxLength={80}
          defaultValue={listing?.title}
          placeholder="Light-up reindeer, set of 3"
          className={inputClass}
        />
      </Field>

      <div>
        <Field label="Price">
          <div className="relative">
            <span className="pointer-events-none absolute left-4 top-1/2 mt-0.5 -translate-y-1/2 text-base text-muted">$</span>
            <input
              name="price"
              inputMode="decimal"
              disabled={free}
              required={!free}
              defaultValue={listing && listing.price_cents > 0 ? String(listing.price_cents / 100) : ""}
              placeholder={free ? "Free" : "15"}
              className={`${inputClass} pl-8 disabled:bg-cream-dark`}
            />
          </div>
        </Field>
        <label className="mt-2 flex items-center gap-3 text-ink">
          <input
            type="checkbox"
            checked={free}
            onChange={(e) => setFree(e.target.checked)}
            className="h-5 w-5 accent-coral"
          />
          It&apos;s free
        </label>
      </div>

      <Field label="Holiday">
        <select name="category" required defaultValue={listing?.category ?? ""} className={inputClass}>
          <option value="" disabled>
            Choose a holiday
          </option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Description" hint="Size, condition, anything missing or broken. Optional.">
        <textarea
          name="description"
          rows={4}
          maxLength={1000}
          defaultValue={listing?.description}
          className={inputClass}
        />
      </Field>

      <Field label="City">
        <select name="city" required defaultValue={listing?.city ?? defaultCity} className={inputClass}>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Pickup spot"
        hint="A public place, like a library or a police station's safe exchange spot. Never your home address."
      >
        <input
          name="pickup_area"
          required
          minLength={3}
          maxLength={80}
          defaultValue={listing?.pickup_area}
          placeholder="Roswell Library parking lot"
          className={inputClass}
        />
      </Field>

      <ErrorMessage message={error} />
      <button type="submit" disabled={busy !== null} className={buttonClass}>
        {busy ?? (listing ? "Save changes" : "Post it")}
      </button>
    </form>
  );
}
