import Link from "next/link";
import HeroArt from "@/components/HeroArt";
import Booking from "./_components/Booking";
import BuckeyeShowcase from "./_components/BuckeyeShowcase";
import ChaosStage from "./_components/ChaosStage";
import CommandSurface from "./_components/CommandSurface";
import Effects from "./_components/Effects";
import Faq from "./_components/Faq";
import Logo from "./_components/Logo";

const TEN = [
  "Tells customers where their order is",
  "Chases the invoices that are late",
  "Reorders supplies before you run out",
  "Writes the first draft of every quote",
  "Adds up the week\u2019s numbers",
  "Keeps the schedule straight",
  "Follows up after every job",
  "Keeps QuickBooks matched up",
  "Flags the jobs running late",
  "Reminds you when equipment is due",
] as const;

const STEPS = [
  ["A 15-minute call", "Free. No pitch. An honest answer on whether we can help."],
  ["A good look at how you work", "Two to three weeks. It ends with one fixed price."],
  ["We build it", "You\u2019re in the room. The first tools are ready in weeks."],
  ["It\u2019s yours", "Your tools and your data, with your team trained on all of it."],
] as const;

const PROMISES = [
  ["You own it.", "The tools and the data are yours to keep."],
  ["Keep what works.", "QuickBooks and your register stay. We connect them."],
  ["Nobody loses a job.", "The busywork goes away. Your people stay."],
] as const;

export default function Newtest2Home() {
  return (
    <>
      <HeroArt />
      <Effects />

      <main id="main">
        <section className="n2-hero" aria-labelledby="n2-h1">
          <div className="n2-wrap">
            <header className="n2-top">
              <Link href="/newtest2" aria-label="Rose Revenue"><Logo /></Link>
              <nav aria-label="Sections" className="n2-top-links">
                <a href="#sample">See a sample</a>
                <a href="#how">How it works</a>
              </nav>
            </header>

            <div className="n2-hero-grid">
              <div>
                <h1 id="n2-h1" className="n2-h1">Your tools, <i>your data.</i></h1>
                <p className="n2-lede">
                  Bring us on like one new hire and get the work of ten. We build one custom tool for your business, with your customers, jobs and numbers in one place. It fits how you already work, and it&rsquo;s yours.
                </p>
                <div className="n2-actions">
                  <a href="#book" className="n2-btn">Book a free 15-minute call</a>
                  <a href="#sample" className="n2-link">See a sample we built</a>
                </div>
              </div>
              <CommandSurface />
            </div>
          </div>
        </section>

        <ChaosStage />

        <section id="sample" className="n2-section" aria-labelledby="n2-sample-title">
          <div className="n2-wrap">
            <div className="n2-head" data-reveal>
              <h2 id="n2-sample-title" className="n2-h2">Here&rsquo;s one we built to show you.</h2>
              <p className="n2-sub">A made-up machine shop with 35 people. Quotes, jobs, stock and QuickBooks, all on one screen. Try it.</p>
            </div>
            <BuckeyeShowcase />
            <p className="n2-after" data-reveal><Link href="/buckeye" className="n2-btn">Open the full example</Link></p>
          </div>
        </section>

        <div className="n2-plum">
          <section className="n2-section" aria-labelledby="n2-ten-title">
            <div className="n2-wrap n2-split">
              <div className="n2-head" data-reveal>
                <h2 id="n2-ten-title" className="n2-h2">One hire. <i>The work of ten.</i></h2>
                <p className="n2-sub">You bring us on the way you would one good employee. What you get is a tool that takes the busywork off ten desks, so your people can do the work only they can do.</p>
              </div>
              <div data-reveal>
                <ol className="n2-ten">
                  {TEN.map((job) => <li key={job}>{job}</li>)}
                </ol>
                <p className="n2-note">Your list will be your own. Nothing goes out to a customer until one of your people says yes.</p>
              </div>
            </div>
          </section>

          <section id="how" className="n2-section" aria-labelledby="n2-how-title">
            <div className="n2-wrap">
              <div className="n2-head" data-reveal>
                <h2 id="n2-how-title" className="n2-h2">How it works.</h2>
              </div>
              <ol className="n2-steps" data-reveal>
                {STEPS.map(([title, line]) => (
                  <li key={title}>
                    <h3>{title}</h3>
                    <p>{line}</p>
                  </li>
                ))}
              </ol>
              <ul className="n2-promises" data-reveal>
                {PROMISES.map(([line, sub]) => (
                  <li key={line}>
                    <p>{line}</p>
                    <p>{sub}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="n2-section" aria-labelledby="n2-faq-title">
            <div className="n2-wrap n2-split">
              <div className="n2-head" data-reveal>
                <h2 id="n2-faq-title" className="n2-h2">Straight answers.</h2>
              </div>
              <div data-reveal><Faq /></div>
            </div>
          </section>
        </div>

        <section id="book" className="n2-close" aria-labelledby="n2-close-title">
          <div className="band band-plum-to-sky" aria-hidden="true" />
          <div className="n2-close-body">
            <div className="n2-wrap">
              <div className="n2-head" data-reveal>
                <h2 id="n2-close-title" className="n2-h2">Tell us what&rsquo;s slowing you down.</h2>
                <p className="n2-sub">Fifteen minutes with Paul Heintzman, who runs Rose Revenue out of Columbus, Ohio. It&rsquo;s free, and you&rsquo;ll get an honest answer on whether we can help.</p>
              </div>
              <div data-reveal><Booking /></div>
            </div>
          </div>
        </section>
      </main>

      <footer className="n2-footer">
        <div className="n2-wrap n2-footer-row">
          <Logo size="md" />
          <p>Columbus, Ohio</p>
          <Link href="/buckeye">See the sample shop</Link>
        </div>
      </footer>
    </>
  );
}
