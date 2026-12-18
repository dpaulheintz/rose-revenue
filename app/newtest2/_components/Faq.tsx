"use client";

import { useId, useState } from "react";

const QA = [
  ["What does it cost?", "The audit ends with one fixed quote. No hourly meter."],
  ["Who owns it if we part ways?", "You do. Code in your GitHub, data yours, clean exit anytime."],
  ["Is my data safe?", "Yes. A written data and AI policy comes before any build."],
  ["Are you replacing my people?", "No. We cut the double-entry so your team does the real work."],
  ["We're not technical. Problem?", "No. I build it in plain English, across the table from your team."],
  ["Do we keep QuickBooks or our POS?", "Yes. I connect what you keep and cut what you don't."],
] as const;

export default function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const id = useId();
  return (
    <div className="n2-faq">
      {QA.map(([q, a], i) => {
        const isOpen = open === i;
        return (
          <div key={q} className="n2-faq-item" data-open={isOpen}>
            <h3>
              <button type="button" id={`${id}-q${i}`} aria-expanded={isOpen} aria-controls={`${id}-a${i}`} onClick={() => setOpen(isOpen ? null : i)} className="n2-faq-q">
                <span className="n2-mono">0{i + 1}</span>
                <span>{q}</span>
                <span className="n2-faq-mark" aria-hidden="true" />
              </button>
            </h3>
            <div id={`${id}-a${i}`} role="region" aria-labelledby={`${id}-q${i}`} className="n2-faq-a" inert={!isOpen}>
              <div><p>{a}</p></div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
