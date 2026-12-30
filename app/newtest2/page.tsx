import Build from "./_components/Build";
import How from "./_components/How";
import Industries from "./_components/Industries";
import Logo from "./_components/Logo";
import Motion from "./_components/Motion";
import Nav from "./_components/Nav";
import Proof from "./_components/Proof";
import Px from "./_components/Px";
import Savings from "./_components/Savings";
import Talk from "./_components/Talk";
import Tour from "./_components/Tour";

const CARE = ["missed follow-ups", "late invoices", "double entry", "messy schedules", "too many logins"];
const CHECKS = ["Free 15-minute call", "One fixed price", "You own it"];

export default function Newtest2() {
  return (
    <>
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
        <Build />
        <Proof />
        <Savings />
        <i className="n2-edge" aria-hidden="true" />
        <Industries />
        <How />
        <i className="n2-edge" data-flip aria-hidden="true" />
        <Talk />
      </main>
    </>
  );
}
