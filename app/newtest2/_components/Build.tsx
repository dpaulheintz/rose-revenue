import type { ReactNode } from "react";
import Px from "./Px";

const Customers = () => (
  <div className="i-leads">
    {[["RC", "Ruth C."], ["LN", "Lee N."], ["PR", "Priya R."]].map(([mark, name], i) => (
      <div key={mark} data-n={i}><b>{mark}</b><span>{name}</span><i className="i-quiet">5 days quiet</i><i className="i-sent"><Px name="check" size={13} />Follow-up sent</i></div>
    ))}
  </div>
);
const Jobs = () => (
  <div className="i-week">
    {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => <span key={d}>{d}</span>)}
    <i data-n="1">Boiler</i><i data-n="2">Install</i><i data-n="3">Tune-up<Px name="check" size={13} /></i><i data-n="4">Quote</i>
  </div>
);
const Money = () => (
  <div className="i-money">
    <div className="i-bars">{[38, 52, 46, 68, 82].map((h) => <i key={h}><b style={{ height: `${h}%` }} /></i>)}</div>
    <div className="i-owes"><span>Lee N.</span><strong>$860</strong><em data-late>12 days late</em><em data-paid><Px name="check" size={13} />Paid</em></div>
  </div>
);
const Team = () => (
  <div className="i-team">
    <p data-n="1"><b>JM</b><span>Van’s loaded.</span></p>
    <p data-n="2"><span>On my way.</span><b>KD</b></p>
    <div><Px name="people" size={24} /><span>10:00 Crew meeting</span></div>
  </div>
);

const CARDS: [string, string, ReactNode][] = [
  ["Customers", "Every lead, quote and follow-up. No deal goes quiet.", <Customers key="c" />],
  ["Jobs", "Schedules, tasks and maintenance. Everyone knows what’s next.", <Jobs key="j" />],
  ["Money", "Invoices and sales in plain numbers. See who owes you.", <Money key="m" />],
  ["Team", "Meetings, messages and HR. One login.", <Team key="t" />],
];

export default function Build() {
  return (
    <>
      <i className="n2-edge" aria-hidden="true" />
      <section id="build" className="n2-light n2-build" aria-labelledby="n2-build-h">
        <div className="n2-wrap">
          <h2 id="n2-build-h" className="n2-h2" data-rise>One place for all of it.</h2>
          <ul>
            {CARDS.map(([name, line, art], i) => (
              <li key={name} data-rise data-n={i}>
                <div className="n2-ill" data-loop aria-hidden="true">{art}</div>
                <div className="n2-build-words"><h3>{name}</h3><p>{line}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <i className="n2-edge" data-flip aria-hidden="true" />
    </>
  );
}
