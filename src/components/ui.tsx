import Link from "next/link";

// Shared building blocks so every form looks the same and is easy to tap on a phone.
// Inputs use 16px text so iPhones don't zoom in when you tap them.

export const inputClass =
  "mt-1 block w-full rounded-2xl border border-line bg-white px-4 py-3 text-base shadow-sm focus:border-coral focus:outline-none focus:ring-2 focus:ring-coral/30";

export const buttonClass =
  "inline-flex w-full items-center justify-center rounded-full bg-coral px-5 py-3 text-base font-extrabold text-white shadow-sm hover:bg-coral-dark disabled:cursor-not-allowed disabled:opacity-60";

export const secondaryButtonClass =
  "inline-flex w-full items-center justify-center rounded-full border border-line bg-white px-5 py-3 text-base font-bold text-ink hover:bg-cream-dark disabled:opacity-60";

export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="mx-auto w-full max-w-md px-4 py-8">
      <h1 className="text-3xl font-semibold text-ink">{title}</h1>
      {subtitle && <p className="mt-2 text-ink-soft">{subtitle}</p>}
      <div className="mt-6">{children}</div>
    </main>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-muted">{hint}</span>}
    </label>
  );
}

export function ErrorMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-800">
      {message}
    </p>
  );
}

export function SuccessMessage({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="status" className="rounded-2xl bg-green-50 px-3 py-2 text-sm text-green-900">
      {message}
    </p>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-bold text-coral underline underline-offset-2">
      {children}
    </Link>
  );
}

export function NotConfigured() {
  return (
    <AuthCard title="Almost ready">
      <p className="text-ink-soft">
        Accounts aren&apos;t switched on yet. The Supabase settings still need to be added in
        Vercel.
      </p>
    </AuthCard>
  );
}
