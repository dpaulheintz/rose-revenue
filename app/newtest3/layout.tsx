import type { Metadata, Viewport } from "next";
import "./n3.css";

// Uses the fonts the root layout already loads: Instrument Serif and Geist.
export const metadata: Metadata = {
  title: "Rose Revenue: the tools your business wishes existed",
  description: "One system, built around how you already work.",
  alternates: { canonical: "/newtest3" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#020d06" };

// Runs before first paint, so the tall scrolling layout never pops in late.
// Without it (no JavaScript, or reduced motion) every scene is a still page.
// If the engine never arrives (scripts blocked, signal lost), go back to still.
const LIVE = `{const r=document.currentScript.parentElement;if(!matchMedia("(prefers-reduced-motion: reduce)").matches){r.dataset.live="true";setTimeout(()=>{if(!r.dataset.ready)delete r.dataset.live},8000)}}`;

export default function Newtest3Layout({ children }: LayoutProps<"/newtest3">) {
  return (
    <div className="n3-root" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: LIVE }} />
      {children}
    </div>
  );
}
