"use client";

import { useId, useState } from "react";

const STEPS = [
  ["Talk.", "15 minutes. Free."],
  ["Plan.", "I learn your business. You get one fixed price."],
  ["Build.", "Most take a few weeks. You own it."],
] as const;
const QA = [
  ["Do I have to drop QuickBooks?", "No. What works stays, and I connect it."],
  ["Will this replace my people?", "No. It takes the busywork, not the job."],
  ["What if I’m not technical?", "You don’t need to be. We’ll work through it together."],
  ["What if we part ways?", "You keep your data and your code."],
] as const;

export default function How() {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  return (
    <section id="how" className="n2-light n2-how" aria-labelledby="n2-how-h">
      <div className="n2-wrap">
        <h2 id="n2-how-h" className="n2-h2" data-rise>Three steps. No surprises.</h2>
        <ol className="n2-steps" data-steps>
          <li className="n2-step-line" aria-hidden="true"><i data-step-line /></li>
          {STEPS.map(([name, line], i) => (
            <li key={name} data-step><span aria-hidden="true">{i + 1}</span><div><h3>{name}</h3><p>{line}</p></div></li>
          ))}
        </ol>
        <div className="n2-qa">
          {QA.map(([q, a], i) => (
            <div key={q} data-open={open === i}>
              <h3><button type="button" aria-expanded={open === i} aria-controls={`${id}${i}`} onClick={() => setOpen(open === i ? null : i)}>{q}<i aria-hidden="true" /></button></h3>
              <div id={`${id}${i}`} className="n2-a" inert={open !== i}><div><p>{a}</p></div></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
