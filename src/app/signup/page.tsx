import { redirect } from "next/navigation";
import { getMember, nextSignupStep } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import { AuthCard, NotConfigured, TextLink } from "@/components/ui";
import SignupForm from "./SignupForm";

export const metadata = { title: "Sign up · The Season Swap" };

export default async function SignupPage() {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await getMember();
  if (member) redirect(nextSignupStep(member) ?? "/");

  // While invite-only is on, the form asks for a code. If the check fails, ask anyway (safer).
  const { data: inviteOnly } = await (await createClient()).rpc("invite_required");
  const inviteRequired = inviteOnly !== false;

  return (
    <AuthCard
      title="Join The Season Swap"
      subtitle={
        <>
          Already have an account? <TextLink href="/login">Log in</TextLink>
        </>
      }
    >
      <SignupForm inviteRequired={inviteRequired} />
    </AuthCard>
  );
}
