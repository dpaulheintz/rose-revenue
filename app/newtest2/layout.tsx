import type { Metadata, Viewport } from "next";
import "./n2.css";

// Fonts come from the root layout: Instrument Serif and Geist.
export const metadata: Metadata = {
  title: "Rose Revenue: custom software for small businesses",
  description: "One system, built around how you already work.",
  alternates: { canonical: "/newtest2" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0b0713" };

// Runs before first paint so the scrolling layout never pops in late. Without
// it (reduced motion, no JavaScript) the page is a finished still version.
// If the scripts never arrive, it goes back to still.
const LIVE = `{const r=document.currentScript.parentElement;if(!matchMedia("(prefers-reduced-motion: reduce)").matches){r.dataset.live="true";setTimeout(()=>{if(!r.dataset.ready)delete r.dataset.live},8000)}}`;

export default function Newtest2Layout({ children }: LayoutProps<"/newtest2">) {
  return (
    <div className="n2" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: LIVE }} />
      {children}
    </div>
  );
}
