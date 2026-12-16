import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CITIES } from "@/lib/cities";
import { CATEGORIES, LISTING_COLUMNS, type Listing } from "@/lib/listings";
import { NotConfigured } from "@/components/ui";
import ListingCard from "@/components/ListingCard";

export const metadata = { title: "Browse · The Season Swap" };

type Search = { city?: string; category?: string; q?: string };

export default async function BrowsePage({ searchParams }: { searchParams: Promise<Search> }) {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();
  const params = await searchParams;

  // Start in the member's own city; "all" shows the whole county.
  const city = params.city === "all" ? "all" : CITIES.find((c) => c === params.city) ?? member.profile?.city ?? "all";
  const cat = CATEGORIES.find((c) => c.id === params.category)?.id;
  const q = (params.q ?? "").trim().slice(0, 60);

  const supabase = await createClient();
  let query = supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .neq("status", "sold")
    .order("created_at", { ascending: false })
    .limit(60);
  if (city !== "all") query = query.eq("city", city);
  if (cat) query = query.eq("category", cat);
  // Escape characters that have special meaning in a search pattern.
  if (q) query = query.ilike("title", `%${q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`);
  const { data, error } = await query;
  const listings = (data ?? []) as unknown as Listing[];

  const link = (change: Partial<Search>) => {
    const next = new URLSearchParams();
    const merged = { city, category: cat, q, ...change };
    if (merged.city) next.set("city", merged.city);
    if (merged.category) next.set("category", merged.category);
    if (merged.q) next.set("q", merged.q);
    return `/listings?${next}`;
  };

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-ink">Browse</h1>
        <Link href="/listings/new" className="rounded-full bg-coral px-5 py-2.5 font-extrabold text-white hover:bg-coral-dark">
          Sell
        </Link>
      </div>

      <form action="/listings" className="mt-4 flex flex-col gap-2 sm:flex-row">
        {cat && <input type="hidden" name="category" value={cat} />}
        <label className="sr-only" htmlFor="city">City</label>
        <select
          id="city"
          name="city"
          defaultValue={city}
          className="rounded-2xl border border-line bg-white px-4 py-3 text-base font-bold text-ink"
        >
          <option value="all">All of Fulton County</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <div className="flex flex-1 gap-2">
          <label className="sr-only" htmlFor="q">Search</label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="What are you hunting for?"
            className="min-w-0 flex-1 rounded-2xl border border-line bg-white px-4 py-3 text-base"
          />
          <button className="rounded-2xl bg-night px-4 font-bold text-white">Go</button>
        </div>
      </form>

      <nav aria-label="Holidays" className="-mx-4 mt-3 overflow-x-auto px-4">
        <ul className="flex gap-2 pb-1">
          <li>
            <Link
              href={link({ category: undefined })}
              aria-current={!cat ? "page" : undefined}
              className={`block whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${!cat ? "bg-night text-white" : "bg-white text-ink ring-1 ring-line"}`}
            >
              All holidays
            </Link>
          </li>
          {CATEGORIES.map((c) => (
            <li key={c.id}>
              <Link
                href={link({ category: c.id })}
                aria-current={cat === c.id ? "page" : undefined}
                className={`block whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold ${cat === c.id ? "bg-night text-white" : c.chip}`}
              >
                {c.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {error ? (
        <p className="mt-8 rounded-2xl bg-red-50 p-4 text-red-800">
          We couldn&apos;t load listings right now. Please refresh the page.
        </p>
      ) : listings.length === 0 ? (
        <div className="mt-8 rounded-3xl bg-white p-6 text-center ring-1 ring-line">
          <p className="font-display text-xl font-semibold text-ink">Nothing here yet</p>
          <p className="mt-2 text-ink-soft">
            {city !== "all" ? (
              <>
                Try <Link href={link({ city: "all" })} className="font-bold text-coral underline">all of Fulton County</Link>, or be the first to post in {city}.
              </>
            ) : (
              "Be the first to post something!"
            )}
          </p>
          <Link href="/listings/new" className="mt-4 inline-block rounded-full bg-coral px-5 py-3 font-extrabold text-white">
            Sell an item
          </Link>
        </div>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {listings.map((l) => (
            <li key={l.id}>
              <ListingCard listing={l} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
