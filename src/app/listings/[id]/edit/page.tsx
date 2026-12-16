import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { LISTING_COLUMNS, type Listing } from "@/lib/listings";
import { AuthCard, NotConfigured } from "@/components/ui";
import ListingForm from "@/components/ListingForm";

export const metadata = { title: "Edit listing · The Season Swap" };

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();
  const { id } = await params;

  const supabase = await createClient();
  const { data } = await supabase
    .from("listings")
    .select(LISTING_COLUMNS)
    .eq("id", id)
    .eq("seller_id", member.user.id) // only the seller can open this page
    .maybeSingle();
  if (!data) notFound();

  return (
    <AuthCard title="Edit listing">
      <ListingForm
        userId={member.user.id}
        defaultCity={member.profile?.city || "Roswell"}
        listing={data as unknown as Listing}
      />
    </AuthCard>
  );
}
