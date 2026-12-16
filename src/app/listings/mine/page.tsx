import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LISTING_COLUMNS, type Listing } from "@/lib/listings";
import { NotConfigured } from "@/components/ui";
import ListingCard from "@/components/ListingCard";

export const metadata = { title: "My listings · The Season Swap" };

export default async function MyListingsPage() {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();

  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .eq("seller_id", member.user.id)
    .order("created_at", { ascending: false });
  const listings = (data ?? []) as unknown as Listing[];

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold text-ink">My listings</h1>
        <Link href="/listings/new" className="rounded-full bg-coral px-5 py-2.5 font-extrabold text-white hover:bg-coral-dark">
          Sell
        </Link>
      </div>
      {listings.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white p-6 text-center ring-1 ring-line">
          <p className="text-ink-soft">You haven&apos;t posted anything yet.</p>
          <Link href="/listings/new" className="mt-4 inline-block rounded-full bg-coral px-5 py-3 font-extrabold text-white">
            Sell your first item
          </Link>
        </div>
      ) : (
        <>
          <p className="mt-2 text-ink-soft">Tap an item to edit it, mark it sold, or delete it.</p>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {listings.map((l) => (
              <li key={l.id}>
                <ListingCard listing={l} />
              </li>
            ))}
          </ul>
        </>
      )}
      <form action="/auth/signout" method="post" className="mt-10 border-t border-line pt-6 text-center">
        <p className="text-sm text-muted">
          Signed in as {member.profile?.first_name || "neighbor"} · {member.profile?.city}
        </p>
        <button className="mt-3 rounded-full px-5 py-2.5 font-bold text-ink ring-1 ring-line hover:bg-cream-dark">
          Log out
        </button>
      </form>
    </main>
  );
}
