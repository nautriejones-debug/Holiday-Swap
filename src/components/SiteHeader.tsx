import Link from "next/link";
import { getMember } from "@/lib/auth";

export default async function SiteHeader() {
  const member = await getMember();

  return (
    <header className="bg-night">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="font-display text-2xl font-bold text-white">
          Holiday <span className="text-gold">Swap</span>
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          {member ? (
            <>
              <span className="hidden text-white/80 sm:inline">
                Hi, {member.profile?.first_name || "neighbor"}
              </span>
              <form action="/auth/signout" method="post">
                <button className="rounded-full px-4 py-2 font-bold text-white hover:bg-white/10">
                  Log out
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="rounded-full px-4 py-2 font-bold text-white hover:bg-white/10">
                Log in
              </Link>
              <Link href="/signup" className="rounded-full bg-gold px-4 py-2 font-extrabold text-night hover:bg-gold/90">
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
