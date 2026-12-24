"use client";

import { useEffect, useRef, useState } from "react";
import { story } from "../_lib/store";
import { Check } from "./Face";
import Px, { type PxName } from "./Px";

const DEALS: { big: string; small: string; button: string; worth: number; icon: PxName; bits: PxName }[] = [
  { big: "$4,200 quote.", small: "No reply in 5 days.", button: "Follow up", worth: 4200, icon: "mail", bits: "bill" },
  { big: "$860 invoice.", small: "12 days late.", button: "Send reminder", worth: 860, icon: "bell", bits: "coin" },
  { big: "Last year’s tune-up.", small: "Due again.", button: "Book it", worth: 180, icon: "wrench", bits: "coin" },
];
const usd = (n: number) => "$" + n.toLocaleString("en-US");

/** Scene 5. Untouched cards slip further as you scroll; a tap catches one. */
export default function Money() {
  const [done, setDone] = useState([false, false, false]);
  const total = DEALS.reduce((sum, d, i) => sum + (done[i] ? d.worth : 0), 0);
  const out = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    story.total = total;
    story.caught = done;
    // Still page: no engine to count it up, so set it.
    if (!out.current?.closest("[data-live]") && out.current) out.current.textContent = usd(total);
    story.kick();
  }, [done, total]);

  return (
    <section data-s="money" className="n3-money" aria-labelledby="n3-money-h">
      <h2 id="n3-money-h" className="n3-h2">Less busywork. No missed deals.</h2>
      <ul>
        {DEALS.map((d, i) => (
          <li key={d.button}>
            <div data-deal className="n3-deal" data-n={i} data-done={done[i]}>
              <span className="n3-deal-icon"><Px name={d.icon} size={6} /></span>
              <p><b>{d.big}</b> {d.small}</p>
              <button type="button" aria-disabled={done[i]} onClick={() => setDone((v) => (v[i] ? v : v.map((x, k) => x || k === i)))}>
                {done[i] ? <><Check />{"+" + usd(d.worth)}</> : d.button}
              </button>
              {done[i] && (
                <span className="n3-pops" aria-hidden="true">
                  {Array.from({ length: 9 }, (_, k) => <i key={k} data-keep-style style={{ ["--a" as string]: `${k * 40 + i * 13}deg`, ["--r" as string]: `${80 + ((k * 37) % 60)}px` }}><Px name={d.bits} size={3} /></i>)}
                </span>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="n3-total" data-full={total === 5240}><span>Back on track.</span> <span ref={out} data-total aria-hidden="true">$0</span></p>
      <p className="n3-sr" role="status">{total > 0 ? `Back on track: ${usd(total)}` : ""}</p>
      <p className="n3-note">Made-up numbers. Nothing goes out until you say yes.</p>
    </section>
  );
}
