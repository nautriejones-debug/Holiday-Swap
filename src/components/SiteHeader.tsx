import Link from "next/link";
import { getMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { unreadCount } from "@/lib/messages";

export default async function SiteHeader() {
  const member = await getMember();
  const unread = member ? await unreadCount(await createClient(), member.user.id) : 0;

  return (
    <header className="bg-night">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-3 py-3 sm:px-4">
        <Link href="/" className="whitespace-nowrap font-display text-lg font-bold text-white min-[400px]:text-xl sm:text-2xl">
          The Season <span className="text-gold">Swap</span>
        </Link>
        <nav className="flex shrink-0 items-center gap-0.5 text-sm sm:gap-2">
          {member ? (
            <>
              {/* A magnifying glass on phones, the word "Browse" on wider screens, so everything fits. */}
              <Link
                href="/listings"
                aria-label="Browse"
                className="flex h-10 items-center justify-center rounded-full px-2.5 font-bold text-white hover:bg-white/10 sm:px-3"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className="h-6 w-6 sm:hidden" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <span className="hidden sm:inline">Browse</span>
              </Link>
              <Link href="/listings/new" className="whitespace-nowrap rounded-full bg-gold px-3.5 py-2.5 font-extrabold text-night hover:bg-gold/90 sm:px-4">
                Sell
              </Link>
              <Link
                href="/messages"
                aria-label={unread ? `Messages, ${unread} new` : "Messages"}
                className="relative flex h-10 w-10 items-center justify-center rounded-full text-white hover:bg-white/10"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="h-6 w-6" aria-hidden="true">
                  <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12Z" />
                </svg>
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1 text-xs font-extrabold text-white ring-2 ring-night" aria-hidden="true">
                    {unread > 9 ? "9+" : unread}
                  </span>
                )}
              </Link>
              {/* My listings, which also holds Log out. */}
              <Link
                href="/listings/mine"
                aria-label={`My listings and account, ${member.profile?.first_name || "neighbor"}`}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 font-extrabold text-white hover:bg-white/25"
              >
                {(member.profile?.first_name || "N").charAt(0).toUpperCase()}
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="whitespace-nowrap rounded-full px-3 py-2.5 font-bold text-white hover:bg-white/10">
                Log in
              </Link>
              <Link href="/signup" className="whitespace-nowrap rounded-full bg-gold px-4 py-2.5 font-extrabold text-night hover:bg-gold/90">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
