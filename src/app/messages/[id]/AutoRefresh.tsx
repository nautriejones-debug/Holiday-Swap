"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Checks for new messages every 10 seconds while the chat is open on screen,
// so replies show up without tapping refresh. Pauses when the phone is locked or the tab is hidden.
export default function AutoRefresh() {
  const router = useRouter();
  useEffect(() => {
    // One quick refresh right after opening, so the "new message" count in the header clears.
    const first = setTimeout(() => router.refresh(), 1500);
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, 10000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [router]);
  return null;
}
