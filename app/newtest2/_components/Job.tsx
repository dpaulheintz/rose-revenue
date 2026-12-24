import type { ReactNode } from "react";
import Px from "./Px";

const STOPS = ["7:02 am. No hot water.", "Mike’s on it at 9.", "Water heater set aside.", "Invoice sent from the driveway.", "Paid."];

/* Every part is drawn around the middle of the object and sits at its resting
   place, so the same drawings serve the moving and the still versions. */
const Phone = ({ half }: { half?: "top" | "bot" }) => (
  <div className="o-phone" data-half={half}>
    <div>
      <i className="o-ear" />
      <span className="o-rings"><i /><i /><i /></span>
      <span className="o-calls"><b data-no><Px name="phone" size={22} /></b><b data-yes><Px name="phone" size={22} /></b></span>
    </div>
  </div>
);
const Grid = () => <ol className="o-grid">{["8", "9", "10", "11"].map((h) => <li key={h}>{h}</li>)}</ol>;
const BarInk = () => <><i /><i /><b>M</b></>;
const Boxes = () => <><i className="o-box" data-n="1" /><i className="o-box" data-n="2" /><i className="o-box" data-n="3" /></>;
const Tank = () => <><i className="o-pipe" /><i className="o-pipe" data-n="2" /><i className="o-dial" /></>;
const Invoice = () => (
  <div className="o-sheet">
    <p><i /><i /></p><p><i /><i /></p><p><i /><i /></p>
    <strong>$1,480</strong>
  </div>
);
const Pay = () => <><i className="o-chip" /><strong>$1,480</strong></>;
const Tag = () => <><b>Dana R.</b><span>Water heater</span></>;

const STILL: ReactNode[] = [
  <Phone key="p" />,
  <div key="c"><div className="o-bar"><BarInk /></div><Grid /></div>,
  <div key="s"><div className="o-boxes"><Boxes /></div><div className="o-tank"><Tank /></div><div className="o-bar" data-shelf /></div>,
  <div key="i"><div className="o-paper"><Invoice /></div><div className="o-roll" /></div>,
  <div key="m"><div className="o-pay"><Pay /></div><div className="o-check"><Px name="check" size={24} /></div></div>,
];

export default function Job() {
  return (
    <section id="work" className="n2-job" data-job aria-labelledby="n2-job-h">
      <div className="n2-stage" data-stage data-glow="0,1,0.5,0.3,0.8;1,0.12,0.45,0.22,0.6">
        <div className="n2-panel" data-panel>
          <i className="n2-back" data-part="back" aria-hidden="true" />
          <div className="n2-panel-top" aria-hidden="true">
            <Px name="sun" size={22} />
            <span className="n2-ticks">{STOPS.map((s) => <i key={s} data-tick />)}</span>
          </div>
          <h2 id="n2-job-h" className="n2-h2" data-job-head>One call. Nothing typed twice.</h2>

          {/* The moving version. The list below says the same thing to screen readers. */}
          <div className="n2-live" aria-hidden="true">
            <div className="n2-world" data-world>
              <svg data-rail className="n2-rail">
                <path data-ahead className="r-ahead" />
                <path data-drawn className="r-halo" />
                <path data-drawn className="r-glow" />
                <path data-drawn className="r-line" />
              </svg>
              {STOPS.map((s) => <div key={s} className="n2-node" data-node><i><Px name="check" size={12} /></i></div>)}
              <div className="n2-rig" data-rig>
                <div className="o-halo" data-part="halo" />
                <div className="o-shadow" data-part="shadow" />
                {Array.from({ length: 14 }, (_, i) => <span key={i} className="o-bit" data-bit data-n={i % 3}>{i % 3 === 0 ? <Px name="coin" size={22} /> : <i />}</span>)}
                <div className="o-boxes" data-part="boxes"><Boxes /></div>
                <div className="o-tank" data-part="tank"><Tank /><i className="o-tank-paper" data-part="tankPaper" /></div>
                <div className="o-grid-wrap" data-part="grid"><Grid /></div>
                <div className="o-bar" data-part="bar"><span data-part="barInk"><BarInk /></span></div>
                <div className="o-fold" data-part="phoneTop" data-half="top"><Phone half="top" /></div>
                <div className="o-fold" data-part="phoneBot" data-half="bot"><Phone half="bot" /></div>
                <div className="o-paper" data-part="paper"><div data-part="paperIn"><Invoice /></div></div>
                <div className="o-roll" data-part="roll" />
                <div className="o-pay" data-part="pay"><Pay /></div>
                <div className="o-check" data-part="check"><Px name="check" size={24} /></div>
                <div className="o-tag" data-part="tag"><Tag /></div>
              </div>
            </div>
            {STOPS.map((s) => <p key={s} className="n2-cap" data-cap>{s}</p>)}
          </div>

          <ol className="n2-still">
            {STOPS.map((s, i) => (
              <li key={s}>
                <div className="n2-still-art" aria-hidden="true"><div className="n2-rig">{STILL[i]}<div className="o-tag" data-at={i}><Tag /></div></div></div>
                <p>{s}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
