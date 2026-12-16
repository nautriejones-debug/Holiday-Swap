import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { category, formatPrice, LISTING_COLUMNS, photoUrl, STATUSES, timeAgo, type Listing } from "@/lib/listings";
import { NotConfigured } from "@/components/ui";
import SellerControls from "./SellerControls";
import MessageButton from "./MessageButton";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Puts the item's name in the browser tab. Only members can read listings, so others see the default.
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSupabaseConfigured || !UUID.test(id)) return { title: "Item · The Season Swap" };
  const supabase = await createClient();
  const { data } = await supabase.from("listings").select("title").eq("id", id).maybeSingle();
  return { title: `${data?.title ?? "Item"} · The Season Swap` };
}

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.from("listings").select(LISTING_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const listing = data as unknown as Listing;
  const cat = category(listing.category);
  const isSeller = listing.seller_id === member.user.id;
  const sellerName = listing.seller?.first_name || "Neighbor";

  return (
    <main className="mx-auto w-full max-w-2xl pb-10 sm:px-4 sm:pt-6">
      {/* Swipe through photos on a phone. */}
      <div className="flex snap-x snap-mandatory overflow-x-auto bg-cream-dark sm:rounded-3xl" aria-label="Photos">
        {listing.photos.map((p, i) => (
          <img
            key={p}
            src={photoUrl(p)}
            alt={`${listing.title}, photo ${i + 1} of ${listing.photos.length}`}
            className="aspect-square w-full shrink-0 snap-center object-cover sm:aspect-[4/3]"
          />
        ))}
      </div>
      {listing.photos.length > 1 && (
        <p className="mt-2 text-center text-sm text-muted">
          {listing.photos.length} photos · swipe to see more
        </p>
      )}

      <div className="space-y-4 px-4 pt-4 sm:px-0">
        <div>
          <div className="flex flex-wrap gap-2">
            <span className={`rounded-full px-3 py-1 text-sm font-bold ${cat.chip}`}>{cat.label}</span>
            {listing.status !== "available" && (
              <span className={`rounded-full px-3 py-1 text-sm font-bold ${STATUSES[listing.status].chip}`}>
                {STATUSES[listing.status].label}
              </span>
            )}
          </div>
          <h1 className="mt-2 text-3xl font-semibold leading-tight text-ink">{listing.title}</h1>
          <p className="mt-1 font-display text-3xl font-bold text-coral">{formatPrice(listing.price_cents)}</p>
          <p className="mt-1 text-sm text-muted">Posted {timeAgo(listing.created_at)}</p>
        </div>

        {listing.description && (
          <p className="whitespace-pre-line text-base leading-relaxed text-ink-soft">{listing.description}</p>
        )}

        <Link href={`/neighbors/${listing.seller_id}`} className="flex items-center gap-3 rounded-3xl bg-white p-4 ring-1 ring-line hover:bg-cream">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold font-extrabold text-night" aria-hidden="true">
            {sellerName.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-extrabold text-ink">
              {isSeller ? "You" : sellerName} · {listing.seller?.city || listing.city}
            </p>
            {listing.seller?.phone_verified && <p className="text-sm font-bold text-green-800">✓ Verified neighbor</p>}
          </div>
          <span className="ml-auto text-sm font-bold text-coral">See profile ›</span>
        </Link>

        <p className="text-ink-soft">
          Pickup near <strong className="text-ink">{listing.pickup_area}</strong>, {listing.city}
        </p>

        <div className="rounded-3xl bg-night p-4 text-sm leading-relaxed text-white">
          <strong className="text-gold">Swap safe:</strong> meet in a public place, in daylight. Look the item
          over, then pay at pickup. Never pay in advance.
        </div>

        {isSeller ? (
          <SellerControls id={listing.id} status={listing.status} photos={listing.photos} />
        ) : (
          listing.status === "sold" ? (
            <p className="rounded-2xl bg-cream-dark px-5 py-3 text-center font-bold text-ink-soft">
              This item is sold. Already chatting? Find it in{" "}
              <Link href="/messages" className="text-coral underline underline-offset-2">
                Messages
              </Link>
              .
            </p>
          ) : (
            <MessageButton listingId={listing.id} sellerName={sellerName} />
          )
        )}

        <p className="text-center">
          <Link href="/listings" className="font-bold text-coral underline underline-offset-2">
            Back to browsing
          </Link>
        </p>
      </div>
    </main>
  );
}
