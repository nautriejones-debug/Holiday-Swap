import { requireMember } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AuthCard, NotConfigured } from "@/components/ui";
import ListingForm from "@/components/ListingForm";

export const metadata = { title: "Sell an item · The Season Swap" };

export default async function NewListingPage() {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();

  return (
    <AuthCard title="Sell an item" subtitle="Takes about a minute. Neighbors will see your first name and city.">
      <ListingForm userId={member.user.id} defaultCity={member.profile?.city || "Roswell"} />
    </AuthCard>
  );
}
