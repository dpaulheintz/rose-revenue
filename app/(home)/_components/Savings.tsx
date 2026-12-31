"use client";

import { type CSSProperties, useState } from "react";
import { dealsSaved, hoursBack, usd } from "../_lib/savings";

const SLIDERS = [
  { key: "people", name: "People doing office work", min: 1, max: 25, step: 1, show: String },
  { key: "quotes", name: "Quotes you send a month", min: 5, max: 200, step: 1, show: String },
  { key: "job", name: "Average job", min: 100, max: 20000, step: 100, show: usd },
] as const;

export default function Savings() {
  const [v, setV] = useState({ people: 3, quotes: 40, job: 1200 });
  const share = (k: (typeof SLIDERS)[number]) => (v[k.key] - k.min) / (k.max - k.min);
  const team = 0.4 + 0.6 * share(SLIDERS[0]);
  const lift = 0.14 + 0.36 * Math.sqrt((share(SLIDERS[1]) + share(SLIDERS[2])) / 2);
  const cards = [
    { name: "Time back", big: String(hoursBack(v.people)), unit: hoursBack(v.people) === 1 ? "hr / month" : "hrs / month", before: "30 min a day retyping, each", after: "10 min a day, each", a: team, b: team / 3 },
    { name: "Deals saved", big: usd(dealsSaved(v.quotes, v.job)), unit: "/ month", before: "Quotes go quiet", after: "Every quote gets a follow-up", a: 0.5, b: 0.5 + lift },
    { name: "Apps dropped", big: "$255", unit: "/ month", before: "12 apps, $385", after: "4 apps, $130", a: 1, b: 130 / 385 },
  ];

  return (
    <section className="n2-save" data-glow="0.5,0.64,1.1,0.62,1.0;0.1,1.0,0.8,0.4,0.8" data-glow-wide="0.5,0.82,0.8,0.5,1.2;1.02,0.3,0.2,0.4,0.6" aria-labelledby="n2-save-h">
      <div className="n2-wrap">
        <h2 id="n2-save-h" className="n2-h2" data-rise>What could you get back?</h2>
        <div className="n2-sliders" data-rise>
          {SLIDERS.map((s) => (
            <label key={s.key}>
              <span>{s.name}<output>{s.show(v[s.key])}</output></span>
              <input
                type="range" min={s.min} max={s.max} step={s.step} value={v[s.key]}
                aria-valuetext={s.show(v[s.key])}
                style={{ "--at": `${share(s) * 100}%` } as CSSProperties}
                onChange={(e) => setV({ ...v, [s.key]: Number(e.target.value) })}
              />
            </label>
          ))}
        </div>
        <ul className="n2-results">
          {cards.map((c, i) => (
            <li key={c.name} data-rise data-n={i}>
              <h3>{c.name}</h3>
              <p className="n2-big"><b data-long={c.big.length > 7}>{c.big}</b> {c.unit}</p>
              <div className="n2-bars">
                <p><span>Before</span>{c.before}</p>
                <i data-kind="before"><b style={{ transform: `scaleX(${c.a})` }} /></i>
                <p><span>After</span>{c.after}</p>
                <i data-kind="after"><b style={{ transform: `scaleX(${c.b})` }} /></i>
              </div>
            </li>
          ))}
        </ul>
        <p className="n2-fine">These are estimates, not client results. Assumes 20 minutes saved per person a day and 1 extra win for every 20 quotes. Doesn&rsquo;t include the cost of your build.</p>
      </div>
    </section>
  );
}
