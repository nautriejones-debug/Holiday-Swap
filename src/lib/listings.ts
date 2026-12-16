import { supabaseUrl } from "./supabase/config";

// Holiday categories. The ids must match the check in supabase/02_listings.sql.
export const CATEGORIES = [
  { id: "christmas", label: "Christmas", chip: "bg-green-100 text-green-900" },
  { id: "hanukkah", label: "Hanukkah", chip: "bg-blue-100 text-blue-900" },
  { id: "kwanzaa", label: "Kwanzaa", chip: "bg-orange-100 text-orange-900" },
  { id: "halloween", label: "Halloween", chip: "bg-amber-100 text-amber-900" },
  { id: "thanksgiving", label: "Thanksgiving", chip: "bg-yellow-100 text-yellow-900" },
  { id: "easter", label: "Easter", chip: "bg-pink-100 text-pink-900" },
  { id: "valentines", label: "Valentine's Day", chip: "bg-rose-100 text-rose-900" },
  { id: "fourth-of-july", label: "Fourth of July", chip: "bg-sky-100 text-sky-900" },
  { id: "other", label: "Other", chip: "bg-stone-200 text-stone-900" },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const STATUSES = {
  available: { label: "Available", chip: "bg-green-100 text-green-900" },
  pending: { label: "Pending pickup", chip: "bg-amber-100 text-amber-900" },
  sold: { label: "Sold", chip: "bg-stone-200 text-stone-800" },
} as const;

export type ListingStatus = keyof typeof STATUSES;

export const MAX_PHOTOS = 4;

export type Listing = {
  id: string;
  seller_id: string;
  title: string;
  description: string;
  price_cents: number;
  category: CategoryId;
  city: string;
  pickup_area: string;
  photos: string[];
  status: ListingStatus;
  created_at: string;
  seller?: { first_name: string; city: string; phone_verified: boolean } | null;
};

// Columns to load. Named one by one so nothing private can slip into a page.
export const LISTING_COLUMNS =
  "id, seller_id, title, description, price_cents, category, city, pickup_area, photos, status, created_at, seller:profiles(first_name, city, phone_verified)";

export function category(id: string) {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[CATEGORIES.length - 1];
}

export function formatPrice(cents: number): string {
  if (cents === 0) return "Free";
  const dollars = cents / 100;
  return dollars % 1 === 0 ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

// Public address of a stored photo.
export function photoUrl(path: string): string {
  return `${supabaseUrl}/storage/v1/object/public/listing-photos/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

// "3 days ago", "just now"...
export function timeAgo(iso: string): string {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}
