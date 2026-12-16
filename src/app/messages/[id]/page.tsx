import Link from "next/link";
import { notFound } from "next/navigation";
import { requireMember } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { formatPrice, photoUrl, STATUSES, type ListingStatus } from "@/lib/listings";
import { CONVERSATION_COLUMNS, otherPerson, type Conversation, type Message } from "@/lib/messages";
import { NotConfigured } from "@/components/ui";
import MessageForm from "./MessageForm";
import AutoRefresh from "./AutoRefresh";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata = { title: "Messages · The Season Swap" };

function timeLabel(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    timeZone: "America/New_York",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  if (!isSupabaseConfigured) return <NotConfigured />;
  const member = await requireMember();
  const me = member.user.id;
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const supabase = await createClient();
  // The database only returns this if the member is the buyer or the seller.
  const { data } = await supabase.from("conversations").select(CONVERSATION_COLUMNS).eq("id", id).maybeSingle();
  if (!data) notFound();
  const c = data as unknown as Conversation;

  const [{ data: msgData }] = await Promise.all([
    supabase
      .from("messages")
      .select("id, sender_id, body, created_at")
      .eq("conversation_id", id)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase.rpc("mark_conversation_read", { conv: id }),
  ]);
  // Newest 500, then flipped so the thread reads top to bottom.
  const messages = ((msgData ?? []) as Message[]).reverse();

  const other = otherPerson(c, me);
  const otherName = other?.first_name || "Neighbor";
  const iAmBuyer = c.buyer_id === me;
  const status = c.listing?.status as ListingStatus | undefined;
  const photo = c.listing?.photos?.[0];

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col px-4 py-4">
      <AutoRefresh />
      <Link href="/messages" className="text-sm font-bold text-coral">
        ← All messages
      </Link>

      {/* What this chat is about. */}
      <div className="mt-3 flex items-center gap-3 rounded-3xl bg-white p-3 ring-1 ring-line">
        {photo ? (
          <img src={photoUrl(photo)} alt="" className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
        ) : (
          <span className="h-14 w-14 shrink-0 rounded-2xl bg-cream-dark" aria-hidden="true" />
        )}
        <div className="min-w-0 flex-1">
          {c.listing_id ? (
            <Link href={`/listings/${c.listing_id}`} className="block truncate font-extrabold text-ink underline-offset-2 hover:underline">
              {c.listing_title}
            </Link>
          ) : (
            <p className="truncate font-extrabold text-ink">
              {c.listing_title} <span className="font-normal text-muted">(removed)</span>
            </p>
          )}
          <p className="text-sm text-ink-soft">
            {c.listing && formatPrice(c.listing.price_cents)}
            {status && status !== "available" && ` · ${STATUSES[status]?.label ?? ""}`}
          </p>
          <p className="text-sm text-muted">
            {iAmBuyer ? "Seller" : "Buyer"}: <strong className="text-ink">{otherName}</strong>
            {other?.city ? ` · ${other.city}` : ""}
            {other?.phone_verified && <span className="font-bold text-green-800"> · ✓ Verified</span>}
          </p>
        </div>
      </div>

      <ol className="mt-4 space-y-2" aria-label={`Messages with ${otherName}`}>
        {messages.length === 0 && (
          <li className="rounded-3xl bg-cream-dark p-4 text-center text-sm text-ink-soft">
            Say hi to {otherName}! Ask if it&apos;s still available, or suggest a pickup time.
          </li>
        )}
        {messages.map((m) => {
          const mine = m.sender_id === me;
          return (
            <li key={m.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <p
                className={`max-w-[85%] whitespace-pre-line break-words rounded-3xl px-4 py-2.5 text-base leading-snug ${
                  mine ? "rounded-br-lg bg-coral text-white" : "rounded-bl-lg bg-white text-ink ring-1 ring-line"
                }`}
              >
                {m.body}
              </p>
              <span className="mt-0.5 px-2 text-xs text-muted">{timeLabel(m.created_at)}</span>
            </li>
          );
        })}
      </ol>

      <p className="mt-4 rounded-2xl bg-night px-4 py-3 text-sm leading-relaxed text-white">
        <strong className="text-gold">Swap safe:</strong> keep chatting here instead of sharing your phone
        number. Meet in a public place and pay at pickup.
      </p>

      <MessageForm conversationId={c.id} />
    </main>
  );
}
