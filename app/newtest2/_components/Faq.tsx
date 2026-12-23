"use client";

import { useId, useState } from "react";

const QA = [
  ["What does it cost?", "One fixed price, agreed before we build. No hourly meter."],
  ["Who owns it?", "You do. The tools and the data are yours, and they go with you if we part ways."],
  ["Is my data safe?", "Yes. We put the rules in writing before any work starts."],
  ["Are you replacing my people?", "No. The busywork goes away. Your people stay."],
  ["We're not technical. Is that a problem?", "No. I sit with your team and build it in plain English."],
  ["Do we keep QuickBooks and our register?", "Yes. I connect what you keep and drop what you don't need."],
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
