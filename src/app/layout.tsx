import type { Metadata, Viewport } from "next";
import "./globals.css";
import SiteHeader from "@/components/SiteHeader";
import FeedbackButton from "@/components/FeedbackButton";
import { getMember, nextSignupStep } from "@/lib/auth";

// Every page depends on who is logged in, so never serve a cached copy.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "The Season Swap",
  description:
    "Buy and sell used holiday decor with your neighbors in Fulton County.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#1d1b3a",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Only members who finished signing up see the Feedback button.
  const member = await getMember();
  const showFeedback = !!member && !nextSignupStep(member);

  return (
    <html lang="en">
      <head>
        {/* Fredoka (headings) and Nunito (text), from Google Fonts. */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* The lint rule below is for the old pages/ router; this root layout covers every page. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Fredoka:wght@500;600;700&family=Nunito:wght@400;600;700;800&display=swap"
        />
      </head>
      <body className="antialiased">
        <SiteHeader />
        {/* Extra space at the bottom so the Feedback button never covers the last thing on a page. */}
        <div className={showFeedback ? "pb-20" : undefined}>{children}</div>
        {showFeedback && <FeedbackButton />}
      </body>
    </html>
  );
}
