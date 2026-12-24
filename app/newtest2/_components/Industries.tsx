"use client";

import { useId, useState } from "react";
import Px, { type PxName } from "./Px";

const LIST: [PxName, string, string, string[]][] = [
  ["plate", "Restaurant groups", "Catering, events, maintenance", ["Catering request", "Kitchen calendar", "Deposit paid"]],
  ["wrench", "Home services", "Calls, scheduling, invoices", ["Call comes in", "Tech scheduled", "Invoice sent"]],
  ["house", "Real estate agents", "Leads, showings, follow-up", ["New lead", "Showing booked", "Follow-up sent"]],
  ["people", "Recruitment agencies", "Candidates, clients, interviews", ["Resume in", "Interview set", "Client updated"]],
  ["hat", "Contractors", "Quotes, crews, change orders", ["Quote sent", "Follow-up sent", "Crew scheduled"]],
  ["shop", "Small businesses", "Customers, admin, reporting", ["New customer", "Work tracked", "Weekly numbers"]],
];

export default function Industries() {
  const [open, setOpen] = useState<number | null>(0);
  const id = useId();
  return (
    <section id="industries" className="n2-light n2-ind" aria-labelledby="n2-ind-h">
      <div className="n2-wrap">
        <h2 id="n2-ind-h" className="n2-h2" data-rise>Built for how you work.</h2>
        <ul>
          {LIST.map(([icon, name, line, steps], i) => (
            <li key={name} data-rise data-n={i % 3} data-open={open === i}>
              <button type="button" aria-expanded={open === i} aria-controls={`${id}${i}`} onClick={() => setOpen(open === i ? null : i)}>
                <span className="n2-ind-icon"><Px name={icon} size={36} /></span>
                <span><b>{name}</b>{line}</span>
                <i aria-hidden="true" />
              </button>
              <div id={`${id}${i}`} className="n2-flow" inert={open !== i}>
                <div><ol>{steps.map((s) => <li key={s}>{s}</li>)}</ol></div>
              </div>
            </li>
          ))}
        </ul>
        <p className="n2-ind-end">Don&rsquo;t see yours? That&rsquo;s fine. I build around you.</p>
      </div>
    </section>
  );
}
