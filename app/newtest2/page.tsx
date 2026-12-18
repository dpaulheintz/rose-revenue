import Link from "next/link";
import Booking from "./_components/Booking";
import BuckeyeShowcase from "./_components/BuckeyeShowcase";
import ChaosStage from "./_components/ChaosStage";
import CommandSurface from "./_components/CommandSurface";
import Effects from "./_components/Effects";
import Faq from "./_components/Faq";
import HeroCanvas from "./_components/HeroCanvas";
import ProcessRail from "./_components/ProcessRail";

const TRUST = [
  ["100% Code Ownership", "Your GitHub"],
  ["Keep QuickBooks & Your POS", "We connect them"],
  ["Zero People Replaced", "Built to back your team"],
] as const;

export default function Newtest2Home() {
  return (
    <>
      <Effects />
      <header className="n2-nav">
        <div className="n2-wrap n2-nav-row">
          <Link href="/newtest2" className="n2-brand">
            ROSE REVENUE
            <span className="n2-mono n2-brand-tag"><span className="n2-live" aria-hidden="true" />COLUMBUS, OH</span>
          </Link>
          <nav aria-label="Sections" className="n2-nav-links">
            <a href="#shift">The Shift</a>
            <a href="#buckeye">Buckeye OS</a>
            <a href="#process">Process</a>
          </nav>
          <a href="#book" className="n2-btn n2-btn-nav" data-magnetic>Book 15-Min Call</a>
        </div>
      </header>

      <main id="main">
        {/* Act 1 · Hero */}
        <section className="n2-hero" aria-labelledby="n2-h1">
          <HeroCanvas />
          <div className="n2-hero-bloom" aria-hidden="true" />
          <div className="n2-wrap n2-hero-grid">
            <div className="n2-hero-copy">
              <p className="n2-mono n2-tag n2-rise">APPLIED AI · CUSTOM OPERATING SYSTEMS</p>
              <h1 id="n2-h1" className="n2-h1 n2-rise n2-rise-1">Own your entire operating system.</h1>
              <p className="n2-sub n2-rise n2-rise-2">
                We replace 12 rented SaaS apps with one custom, AI-native ERP built around how your business actually runs, with your code in your GitHub and your data 100% yours.
              </p>
              <div className="n2-actions n2-rise n2-rise-3">
                <a href="#book" className="n2-btn n2-btn-hot" data-magnetic>Book a 15-min call</a>
                <Link href="/buckeye" className="n2-btn n2-btn-dark" data-sheen>Explore live /buckeye OS →</Link>
              </div>
            </div>
            <div className="n2-stage n2-rise n2-rise-3">
              <CommandSurface />
            </div>
          </div>
        </section>

        {/* Act 2 · Chaos to one OS */}
        <ChaosStage />

        {/* Act 3 · Buckeye OS */}
        <section id="buckeye" className="n2-section" aria-labelledby="n2-buckeye-title">
          <div className="n2-wrap">
            <div className="n2-head" data-reveal>
              <p className="n2-mono n2-tag">BUCKEYE OS · SAMPLE BUILD</p>
              <h2 id="n2-buckeye-title" className="n2-h2">Built for real operators.</h2>
              <p className="n2-sub">See a live 35-person manufacturing OS running quoting, shop floor, inventory risk, and QuickBooks in one view.</p>
            </div>
            <BuckeyeShowcase />
            <div className="n2-center" data-reveal>
              <Link href="/buckeye" className="n2-btn n2-btn-hot" data-magnetic>Launch Full Interactive /buckeye Demo →</Link>
            </div>
          </div>
        </section>

        {/* Act 4 · Process + guarantees */}
        <section id="process" className="n2-section" aria-labelledby="n2-process-title">
          <div className="n2-wrap">
            <div className="n2-head" data-reveal>
              <p className="n2-mono n2-tag">PROCESS · 04 STEPS</p>
              <h2 id="n2-process-title" className="n2-h2">Call. Audit. Build. Yours.</h2>
            </div>
            <div data-reveal><ProcessRail /></div>
            <ul className="n2-trust" data-reveal>
              {TRUST.map(([line, sub]) => (
                <li key={line}>
                  <p className="n2-trust-line">{line}</p>
                  <p className="n2-mono">{sub}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Act 5 · FAQ + close */}
        <section className="n2-section" aria-labelledby="n2-faq-title">
          <div className="n2-wrap n2-faq-grid">
            <div className="n2-head" data-reveal>
              <p className="n2-mono n2-tag">STRAIGHT ANSWERS · 06</p>
              <h2 id="n2-faq-title" className="n2-h2">No fine print.</h2>
            </div>
            <div data-reveal><Faq /></div>
          </div>
        </section>

        <section id="book" className="n2-close" aria-labelledby="n2-close-title">
          <div className="n2-close-glow" aria-hidden="true" />
          <div className="n2-wrap">
            <div className="n2-close-head" data-reveal>
              <h2 id="n2-close-title" className="n2-h1 n2-h1-close">Stop renting software built for somebody else.</h2>
              <p className="n2-sign">Paul Heintzman · Founder, Rose Revenue · Columbus, Ohio — I&apos;d rather sit across your table than pitch over a slide deck.</p>
              <a href="#calendar" className="n2-btn n2-btn-hot n2-btn-lg" data-magnetic>Book Your Free 15-Minute Call</a>
            </div>
            <div data-reveal><Booking /></div>
          </div>
        </section>
      </main>

      <footer className="n2-footer">
        <div className="n2-wrap n2-footer-row">
          <p>Rose Revenue · Columbus, OH</p>
          <Link href="/buckeye" className="n2-mono">/buckeye →</Link>
        </div>
      </footer>
    </>
  );
}
