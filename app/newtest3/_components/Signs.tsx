"use client";

import { useId, useState } from "react";

const SIGNS = [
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

/** Scene 7: road signs you drive past, then four questions. */
export default function Signs() {
  const [open, setOpen] = useState<number | null>(null);
  const id = useId();
  return (
    <>
      <section data-s="signs" className="n3-signs" aria-label="How it works">
        <div className="n3-stage">
          <ol>
            {SIGNS.map(([word, line], i) => (
              <li key={word} data-sign data-keep-style className="n3-sign" style={{ zIndex: 3 - i }}>
                <div><h2>{word}</h2><p>{line}</p></div>
                <span className="n3-posts" aria-hidden="true" />
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section data-s="faq" className="n3-faq" aria-label="Questions">
        {QA.map(([q, a], i) => (
          <div key={q} data-open={open === i}>
            <h3><button type="button" aria-expanded={open === i} aria-controls={`${id}-${i}`} onClick={() => setOpen(open === i ? null : i)}><span>{q}</span><i aria-hidden="true" /></button></h3>
            <div id={`${id}-${i}`} className="n3-a" inert={open !== i}><div><p>{a}</p></div></div>
          </div>
        ))}
      </section>
    </>
  );
}
