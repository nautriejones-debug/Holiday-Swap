import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { NotConfigured } from "@/components/ui";
import ProfileCard from "@/components/ProfileCard";
import AccountForm from "./AccountForm";

export const metadata = { title: "My profile · The Season Swap" };

export default async function AccountPage() {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();
  const profile = member.profile;

  return (
    <main className="mx-auto w-full max-w-md space-y-6 px-4 py-6">
      <h1 className="text-3xl font-semibold text-ink">My profile</h1>

      <div>
        <p className="mb-2 text-sm font-medium text-ink">This is what other neighbors see:</p>
        <ProfileCard
          firstName={profile?.first_name ?? ""}
          city={profile?.city ?? ""}
          verified={!!profile?.phone_verified}
          memberSince={member.user.created_at}
        />
        <p className="mt-2 text-sm text-muted">
          Your last name, email and phone number are private. Neighbors never see them.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Link href={`/neighbors/${member.user.id}`} className="rounded-2xl bg-white px-4 py-3 text-center font-bold text-ink ring-1 ring-line hover:bg-cream-dark">
          View my public page
        </Link>
        <Link href="/listings/mine" className="rounded-2xl bg-white px-4 py-3 text-center font-bold text-ink ring-1 ring-line hover:bg-cream-dark">
          My listings
        </Link>
      </div>

      <section className="rounded-3xl bg-white p-4 ring-1 ring-line">
        <h2 className="text-xl font-semibold text-ink">Edit</h2>
        <AccountForm firstName={profile?.first_name ?? ""} city={profile?.city ?? ""} />
      </section>

      <section className="space-y-1 rounded-3xl bg-white p-4 text-sm ring-1 ring-line">
        <h2 className="text-xl font-semibold text-ink">Private details</h2>
        <p className="text-ink-soft">
          Email: <span className="text-ink">{member.user.email}</span>
        </p>
        <p className="text-ink-soft">
          Phone: <span className="text-ink">{member.user.phone ? `••• ••• ${member.user.phone.slice(-4)}` : "not added"}</span>
        </p>
        <p className="pt-1">
          <Link href="/forgot-password" className="font-bold text-coral underline underline-offset-2">
            Change my password
          </Link>
        </p>
      </section>

      <form action="/auth/signout" method="post" className="text-center">
        <button className="rounded-full px-5 py-2.5 font-bold text-ink ring-1 ring-line hover:bg-cream-dark">Log out</button>
      </form>
    </main>
  );
}
