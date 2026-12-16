"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { friendlyError } from "@/lib/errors";
import { CITIES } from "@/lib/cities";
import { buttonClass, ErrorMessage, Field, inputClass, SuccessMessage } from "@/components/ui";

export default function AccountForm({ firstName, city }: { firstName: string; city: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(null);
    const form = new FormData(e.currentTarget);
    const name = String(form.get("first_name")).trim();
    const newCity = String(form.get("city"));
    if (!name) return setError("Please enter your first name.");
    setBusy(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { error } = await supabase
      .from("profiles")
      .update({ first_name: name, city: newCity })
      .eq("id", user?.id ?? "");
    setBusy(false);
    if (error) return setError(friendlyError(error.message));
    setSaved("Saved!");
    router.refresh();
  }

  return (
    <form onSubmit={save} className="mt-3 space-y-4">
      <Field label="First name" hint="Just your first name. A nickname is fine too.">
        <input name="first_name" defaultValue={firstName} required maxLength={40} autoComplete="given-name" className={inputClass} />
      </Field>
      <Field label="City">
        <select name="city" defaultValue={city} required className={inputClass}>
          {/* Keep an older city that isn't on the list, so saving the name doesn't change it by surprise. */}
          {city && !(CITIES as readonly string[]).includes(city) && <option value={city}>{city}</option>}
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </Field>
      <ErrorMessage message={error} />
      <SuccessMessage message={saved} />
      <button type="submit" disabled={busy} className={buttonClass}>
        {busy ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
