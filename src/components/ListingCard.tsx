import Link from "next/link";
import { category, formatPrice, photoUrl, STATUSES, type Listing } from "@/lib/listings";

export default function ListingCard({ listing }: { listing: Listing }) {
  const cat = category(listing.category);
  return (
    <Link
      href={`/listings/${listing.id}`}
      className="block overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-line hover:ring-coral/40"
    >
      <div className="relative aspect-square bg-cream-dark">
        {listing.photos[0] && (
          <img
            src={photoUrl(listing.photos[0])}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        )}
        <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-0.5 text-sm font-extrabold text-ink shadow-sm">
          {formatPrice(listing.price_cents)}
        </span>
        {listing.status !== "available" && (
          <span
            className={`absolute right-2 top-2 rounded-full px-2.5 py-0.5 text-xs font-bold ${STATUSES[listing.status].chip}`}
          >
            {STATUSES[listing.status].label}
          </span>
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 font-extrabold leading-snug text-ink">{listing.title}</p>
        <p className="mt-1 text-xs text-muted">
          <span className={`mr-1 rounded-full px-2 py-0.5 font-bold ${cat.chip}`}>{cat.label}</span>
          {listing.city}
        </p>
      </div>
    </Link>
  );
}
