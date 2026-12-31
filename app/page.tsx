import type { Metadata, Viewport } from "next";
import How from "./_home/_components/How";
import Industries from "./_home/_components/Industries";
import Logo from "./_home/_components/Logo";
import Motion from "./_home/_components/Motion";
import Nav from "./_home/_components/Nav";
import Proof from "./_home/_components/Proof";
import Px from "./_home/_components/Px";
import Savings from "./_home/_components/Savings";
import Talk from "./_home/_components/Talk";
import Tour from "./_home/_components/Tour";
import "./_home/n2.css";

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

const CARE = ["missed follow-ups", "late invoices", "double entry", "messy schedules", "too many logins"];
const CHECKS = ["Free 15-minute call", "One fixed price", "You own it"];

export default function Home() {
  return (
    <div className="n2" suppressHydrationWarning>
      <script dangerouslySetInnerHTML={{ __html: LIVE }} />
      <Motion />
      <Nav logo={<Logo />} />
      <main id="main">
        <section
          id="top"
          className="n2-hero"
          data-glow="0.45,1.33,1.05,0.19,1.05;1.16,0.34,0.3,0.2,0.85"
          data-glow-wide="1.0,0.84,0.38,0.72,1.1;0.12,1.28,0.5,0.26,0.8"
          aria-labelledby="n2-h1"
        >
          <div className="n2-wrap">
            <p className="n2-label">Custom software for small businesses</p>
            <h1 id="n2-h1" className="n2-h1">I build the tools your business wishes existed.</h1>
            <p className="n2-lede">One system, built around how you already work.</p>
            <p className="n2-care">
              <span className="n2-sr">I take care of {CARE.join(", ")}</span>
              <span aria-hidden="true">I take care of <span className="n2-spin" data-loop>{CARE.map((c) => <b key={c}>{c}</b>)}</span></span>
            </p>
            <div className="n2-cta">
              <a href="#talk" className="n2-btn">Tell me what&rsquo;s slowing you down</a>
              <a href="#work" className="n2-btn" data-quiet>See it work</a>
            </div>
            <ul className="n2-checks">
              {CHECKS.map((c) => <li key={c}><Px name="check" size={14} />{c}</li>)}
            </ul>
          </div>
        </section>
        <Tour />
        <Proof />
        <Savings />
        <i className="n2-edge" aria-hidden="true" />
        <Industries />
        <How />
        <i className="n2-edge" data-flip aria-hidden="true" />
        <Talk />
      </main>
    </div>
  );
}
