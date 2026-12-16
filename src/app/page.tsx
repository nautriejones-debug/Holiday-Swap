import Link from "next/link";
import { redirect } from "next/navigation";
import { getMember, nextSignupStep } from "@/lib/auth";

export default async function Home() {
  const member = await getMember();
  if (member) {
    // Send members who haven't finished signing up to their next step.
    const step = nextSignupStep(member);
    if (step) redirect(step);
  }

  return (
    <main>
      <section className="bg-night px-4 pb-12 pt-8 text-center text-white">
        <div className="mx-auto flex max-w-xl flex-col items-center">
          <ul className="flex flex-wrap justify-center gap-2" aria-label="Holidays on The Season Swap">
            {HOLIDAYS.map((h) => (
              <li key={h.name} className={`rounded-full px-3 py-1 text-sm font-bold ${h.className}`}>
                {h.name}
              </li>
            ))}
          </ul>
          <h1 className="mt-6 text-4xl font-bold sm:text-5xl">
            Decorate for less. <span className="text-gold">Swap with neighbors.</span>
          </h1>
          <p className="mt-4 text-lg text-white/85">
            Buy and sell used holiday decor with verified neighbors across Fulton County.
          </p>
          {!member && (
            <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
              <Link
                href="/signup"
                className="rounded-full bg-gold px-5 py-3 font-extrabold text-night hover:bg-gold/90"
              >
                Create an account
              </Link>
              <Link
                href="/login"
                className="rounded-full border border-white/40 px-5 py-3 font-bold text-white hover:bg-white/10"
              >
                Log in
              </Link>
            </div>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-xl px-4 py-8">
        {member ? (
          <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-line">
            <p className="font-bold text-ink">
              You&apos;re in, {member.profile?.first_name || "neighbor"}!{" "}
              {member.profile?.phone_verified && (
                <span className="ml-1 inline-flex items-center rounded-full bg-green-100 px-2 py-0.5 text-xs font-bold text-green-900">
                  ✓ Verified
                </span>
              )}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Link href="/listings" className="rounded-full bg-night px-4 py-3 text-center font-extrabold text-white">
                Browse
              </Link>
              <Link href="/listings/new" className="rounded-full bg-coral px-4 py-3 text-center font-extrabold text-white">
                Sell an item
              </Link>
            </div>
          </div>
        ) : (
          <ol className="grid gap-3 text-left sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <li key={step} className="rounded-3xl bg-white p-4 shadow-sm ring-1 ring-line">
                <span className="font-display text-2xl font-bold text-coral">{i + 1}</span>
                <p className="mt-1 text-ink-soft">{step}</p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </main>
  );
}

// Each holiday gets its own color so no single holiday owns the app.
const HOLIDAYS = [
  { name: "Christmas", className: "bg-green-100 text-green-900" },
  { name: "Hanukkah", className: "bg-blue-100 text-blue-900" },
  { name: "Kwanzaa", className: "bg-orange-100 text-orange-900" },
  { name: "Halloween", className: "bg-amber-100 text-amber-900" },
  { name: "Easter", className: "bg-pink-100 text-pink-900" },
  { name: "And more", className: "bg-white/15 text-white" },
];

const STEPS = [
  "Sign up and verify your phone, so neighbors know you're real.",
  "Post decor you're done with, or browse what's near you.",
  "Meet in a public place and swap. Pay at pickup.",
];
