import type { SupabaseClient } from "@supabase/supabase-js";

export type Conversation = {
  id: string;
  listing_id: string | null;
  listing_title: string;
  buyer_id: string;
  seller_id: string;
  last_message_at: string;
  last_sender_id: string | null;
  last_message_preview: string;
  buyer_last_read_at: string;
  seller_last_read_at: string;
  buyer?: { first_name: string; city: string; phone_verified: boolean } | null;
  seller?: { first_name: string; city: string; phone_verified: boolean } | null;
  listing?: { photos: string[]; status: string; price_cents: number } | null;
};

export type Message = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export const MAX_MESSAGE_LENGTH = 1000;

// Columns to load. Named one by one so nothing private can slip into a page.
export const CONVERSATION_COLUMNS =
  "id, listing_id, listing_title, buyer_id, seller_id, last_message_at, last_sender_id, last_message_preview, buyer_last_read_at, seller_last_read_at, " +
  "buyer:profiles!conversations_buyer_id_fkey(first_name, city, phone_verified), " +
  "seller:profiles!conversations_seller_id_fkey(first_name, city, phone_verified), " +
  "listing:listings(photos, status, price_cents)";

// The other person in the conversation, from the viewer's side.
export function otherPerson(c: Conversation, me: string) {
  return c.buyer_id === me ? c.seller : c.buyer;
}

// True when the other person sent something the viewer hasn't opened yet.
export function isUnread(c: Conversation, me: string): boolean {
  if (!c.last_sender_id || c.last_sender_id === me) return false;
  const readAt = c.buyer_id === me ? c.buyer_last_read_at : c.seller_last_read_at;
  return new Date(c.last_message_at) > new Date(readAt);
}

// How many conversations have something new, for the dot in the header.
export async function unreadCount(supabase: SupabaseClient, me: string): Promise<number> {
  const { data } = await supabase
    .from("conversations")
    .select("buyer_id, seller_id, last_message_at, last_sender_id, buyer_last_read_at, seller_last_read_at")
    .or(`buyer_id.eq.${me},seller_id.eq.${me}`)
    .neq("last_sender_id", me)
    .order("last_message_at", { ascending: false })
    .limit(100);
  return ((data ?? []) as Conversation[]).filter((c) => isUnread(c, me)).length;
}
