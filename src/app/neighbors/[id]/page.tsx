import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LISTING_COLUMNS, type Listing } from "@/lib/listings";
import { NotConfigured } from "@/components/ui";
import ListingCard from "@/components/ListingCard";
import ProfileCard from "@/components/ProfileCard";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata = { title: "Neighbor · The Season Swap" };

// A neighbor's public page: first name, city, badge, and what they have for sale.
export default async function NeighborPage({ params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const [{ data: profile }, { data }] = await Promise.all([
    // Named columns only, so nothing private can slip in.
    supabase.from("profiles").select("first_name, city, phone_verified, created_at").eq("id", id).maybeSingle(),
    supabase
      .from("listings")
      .select(LISTING_COLUMNS)
      .eq("seller_id", id)
      .neq("status", "sold")
      .order("created_at", { ascending: false })
      .limit(60),
  ]);
  if (!profile) notFound();
  const listings = (data ?? []) as unknown as Listing[];
  const isMe = id === member.user.id;
  const name = profile.first_name || "This neighbor";

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6">
      <div className="mx-auto max-w-md">
        <ProfileCard
          firstName={profile.first_name}
          city={profile.city}
          verified={profile.phone_verified}
          memberSince={profile.created_at}
        />
        {isMe && (
          <p className="mt-2 text-center text-sm text-muted">
            This is how neighbors see you.{" "}
            <Link href="/account" className="font-bold text-coral underline underline-offset-2">
              Edit profile
            </Link>
          </p>
        )}
      </div>

      <section>
        <h2 className="text-2xl font-semibold text-ink">{isMe ? "Your items for sale" : `${name}'s items for sale`}</h2>
        {listings.length === 0 ? (
          <p className="mt-3 rounded-3xl bg-white p-6 text-center text-ink-soft ring-1 ring-line">Nothing for sale right now.</p>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {listings.map((l) => (
              <li key={l.id}>
                <ListingCard listing={l} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
