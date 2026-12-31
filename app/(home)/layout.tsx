import type { Metadata, Viewport } from "next";
import "./n2.css";

// Fonts come from the root layout: Instrument Serif and Geist.
const title = "Rose Revenue: custom software for small businesses";
const description =
  "I build the tools your business wishes existed. Customers, sales, schedules, tasks and money in one system, built around how you already work. You own it.";
// Rendered from docs/redesign/og/og.html. A new filename makes texting apps fetch it fresh.
const image = { url: "/og-2.jpg", width: 1200, height: 630, type: "image/jpeg", alt: "Rose Revenue: I build the tools your business wishes existed." };

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "Rose Revenue", title, description, images: [image] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export const viewport: Viewport = { themeColor: "#0b0713" };

// Runs before first paint so the scrolling layout never pops in late. Without
// it (reduced motion, no JavaScript) the page is a finished still version.
// If the scripts never arrive, it goes back to still.
const LIVE = `{const r=document.currentScript.parentElement;if(!matchMedia("(prefers-reduced-motion: reduce)").matches){r.dataset.live="true";setTimeout(()=>{if(!r.dataset.ready)delete r.dataset.live},8000)}}`;

export default function HomeLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="n2" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: LIVE }} />
      {children}
    </div>
  );
}
