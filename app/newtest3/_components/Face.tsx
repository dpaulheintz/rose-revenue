import type { FaceKind, Job } from "../_lib/jobs";
import Px from "./Px";

/**
 * The objects a job turns into. Each is a 300 x 250 drawing with a gap where
 * the name tag sits (see SLOTS in jobs.ts).
 */
export default function Face({ kind, job }: { kind: FaceKind; job: Job }) {
  switch (kind) {
    case "call":
      return (
        <div className="f-phone">
          <i className="f-ear" />
          <span className="f-rings"><i /><i /><i /></span>
          <div className="f-answer">
            <span data-no><Handset /></span>
            <span data-yes><Handset /></span>
          </div>
        </div>
      );
    case "history":
      return (
        <div className="f-phone">
          <i className="f-ear" />
          <ul className="f-history">
            <li><b>2019</b>Installed</li>
            <li><b>2022</b>New blower</li>
            <li><b>2025</b>Tune-up</li>
          </ul>
        </div>
      );
    case "slot":
    case "kitchen": {
      const hours = kind === "slot" ? ["8", "9", "10", "11"] : ["9", "10", "11", "12"];
      return (
        <div className="f-sheet f-day">
          <header><i /><i />{kind === "slot" ? <span className="f-who">M</span> : <span className="f-day-name">Fri</span>}</header>
          <ol>{hours.map((h) => <li key={h}><b>{h}</b></li>)}</ol>
        </div>
      );
    }
    case "shelf":
      return (
        <div className="f-shelf">
          <div className="f-box" data-n="1" />
          <div className="f-box" data-n="2" />
          <div className="f-tank"><i /><i /><b /></div>
          <div className="f-box" data-n="3" />
          <i className="f-plank" />
        </div>
      );
    case "invoice":
    case "quote":
      return (
        <div className="f-sheet f-paper">
          <ul>
            <li><i style={{ width: "46%" }} /><i style={{ width: "16%" }} /></li>
            <li><i style={{ width: "58%" }} /><i style={{ width: "12%" }} /></li>
            {kind === "quote" && <li><i style={{ width: "38%" }} /><i style={{ width: "18%" }} /></li>}
          </ul>
          <p>{job.amount}</p>
        </div>
      );
    case "won":
      return (
        <div className="f-sheet f-paper">
          <ul><li><i style={{ width: "52%" }} /><i style={{ width: "16%" }} /></li></ul>
          <svg className="f-sign" viewBox="0 0 160 44" aria-hidden="true"><path d="M6 32c14-34 24-30 18-6s14-20 22-14-6 20 6 14 10-18 20-14-4 18 8 14 22-24 28-18-12 20 4 16 24-8 40-14" /></svg>
          <span className="f-check"><Check /></span>
        </div>
      );
    case "paid":
    case "deposit":
      return (
        <div className="f-cash">
          <i className="f-bill" data-n="3" /><i className="f-bill" data-n="2" />
          <div className="f-bill"><b>{job.amount}</b></div>
          <span className="f-check"><Check /></span>
        </div>
      );
    case "map":
      return (
        <div className="f-map">
          <svg viewBox="0 0 300 220" aria-hidden="true">
            <path d="M-10 60H310M-10 150H310M70 -10V230M205 -10V230M-10 215L150 -10" className="st" />
            <path d="M205 58V150H150V172" className="go" />
            <path d="M70 108L70 60" className="no" />
          </svg>
          <Px name="van" size={5} className="f-van" />
          <span className="f-far" /><span className="f-far" data-n="2" />
        </div>
      );
    case "days":
      return (
        <div className="f-week">
          {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => (
            <div key={d}><b>{d}</b><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4 16 16M16 4 4 16" /></svg></div>
          ))}
        </div>
      );
    case "crew":
      return (
        <div className="f-week f-crew">
          {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => <div key={d}><b>{d}</b></div>)}
          <p><Px name="hat" size={5} /><Px name="hat" size={5} /><Px name="hat" size={5} /></p>
        </div>
      );
    case "message":
      return (
        <div className="f-bubble">
          <i style={{ width: "82%" }} /><i style={{ width: "64%" }} />
          <span className="f-check"><Check /></span>
        </div>
      );
    case "order":
      return (
        <div className="f-sheet f-order">
          <ul>
            <li><Check />Chicken<b>24 lb</b></li>
            <li><Check />Rolls<b>6 doz</b></li>
            <li><Check />Greens<b>9 lb</b></li>
          </ul>
        </div>
      );
    case "thanks":
      return (
        <div className="f-env">
          <i className="f-env-back" />
          <i className="f-env-front" />
          <Px name="heart" size={7} className="f-heart" />
        </div>
      );
  }
}

export function Check() {
  return <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5 8.4 15 16 5.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function Handset() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 3.2 9.4 7 7.9 9.5a13 13 0 0 0 6.6 6.6L17 14.6l3.8 2.8c.4.3.5.8.3 1.200-.7 1.700-2.200 2.700-4 2.600C9.600 20.700 3.300 14.400 2.800 6.900c-.1-1.800.9-3.300 2.600-4 .4-.2.900-.1 1.200.3Z" /></svg>;
}
