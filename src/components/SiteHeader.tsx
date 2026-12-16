import Link from "next/link";
import { getMember } from "@/lib/auth";

export default async function SiteHeader() {
  const member = await getMember();

  return (
    <header className="bg-night">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="whitespace-nowrap font-display text-xl font-bold text-white sm:text-2xl">
          The Season <span className="text-gold">Swap</span>
        </Link>
        <nav className="flex shrink-0 items-center gap-1 text-sm sm:gap-2">
          {member ? (
            <>
              <Link href="/listings" className="whitespace-nowrap rounded-full px-3 py-2.5 font-bold text-white hover:bg-white/10">
                Browse
              </Link>
              <Link href="/listings/new" className="whitespace-nowrap rounded-full bg-gold px-4 py-2.5 font-extrabold text-night hover:bg-gold/90">
                Sell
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
