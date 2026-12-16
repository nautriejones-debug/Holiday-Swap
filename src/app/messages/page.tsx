import Link from "next/link";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { photoUrl, timeAgo } from "@/lib/listings";
import { CONVERSATION_COLUMNS, isUnread, otherPerson, type Conversation } from "@/lib/messages";
import { NotConfigured } from "@/components/ui";

export const metadata = { title: "Messages · The Season Swap" };

export default async function InboxPage() {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();
  const me = member.user.id;

  const supabase = await createClient();
  const { data } = await supabase
    .from("conversations")
    .select(CONVERSATION_COLUMNS)
    .or(`buyer_id.eq.${me},seller_id.eq.${me}`)
    // Hide chats where the buyer tapped Message but never sent anything.
    .not("last_sender_id", "is", null)
    .order("last_message_at", { ascending: false })
    .limit(100);
  const conversations = (data ?? []) as unknown as Conversation[];

  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-6">
      <h1 className="text-3xl font-semibold text-ink">Messages</h1>
      {conversations.length === 0 ? (
        <div className="mt-6 rounded-3xl bg-white p-6 text-center ring-1 ring-line">
          <p className="text-ink-soft">No messages yet. When you message a seller, or a buyer messages you, it shows up here.</p>
          <Link href="/listings" className="mt-4 inline-block rounded-full bg-coral px-5 py-3 font-extrabold text-white">
            Browse items
          </Link>
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-line overflow-hidden rounded-3xl bg-white ring-1 ring-line">
          {conversations.map((c) => {
            const other = otherPerson(c, me);
            const unread = isUnread(c, me);
            const photo = c.listing?.photos?.[0];
            return (
              <li key={c.id}>
                <Link href={`/messages/${c.id}`} className="flex items-center gap-3 p-4 hover:bg-cream">
                  {photo ? (
                    <img src={photoUrl(photo)} alt="" className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
                  ) : (
                    <span className="h-14 w-14 shrink-0 rounded-2xl bg-cream-dark" aria-hidden="true" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`truncate text-ink ${unread ? "font-extrabold" : "font-bold"}`}>
                        {other?.first_name || "Neighbor"}
                        <span className="font-normal text-muted"> · {c.buyer_id === me ? "Seller" : "Buyer"}</span>
                      </p>
                      <span className="shrink-0 text-xs text-muted">{timeAgo(c.last_message_at)}</span>
                    </div>
                    <p className="truncate text-sm text-muted">{c.listing_title}</p>
                    <p className={`truncate text-sm ${unread ? "font-bold text-ink" : "text-ink-soft"}`}>
                      {c.last_sender_id === me ? "You: " : ""}
                      {c.last_message_preview}
                    </p>
                  </div>
                  {unread && <span className="h-3 w-3 shrink-0 rounded-full bg-coral" aria-label="New message" />}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
