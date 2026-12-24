"use client";

import { useEffect, useState } from "react";
import { JOBS, SLOTS, TRADES } from "../_lib/jobs";
import { story, type Trade } from "../_lib/store";
import Face from "./Face";
import Px, { type PxName } from "./Px";

const PARTY: Record<Trade, PxName[]> = {
  Plumbing: ["coin", "bill", "coin", "coin"],
  HVAC: ["coin", "wrench", "coin", "bill"],
  Contractor: ["hat", "wrench", "hat", "coin"],
  Restaurant: ["heart", "heart", "coin", "heart"],
};

/**
 * Scene 4. The coral name tag never changes: each object folds into it and the
 * next one unfolds out of it. The engine moves everything; this swaps the story.
 */
export default function JobRoad() {
  const [trade, setTrade] = useState<Trade>("Plumbing");
  const job = JOBS[trade];

  useEffect(() => {
    story.trade = trade;
    story.kick();
  }, [trade]);

  return (
    <section data-s="job" className="n3-job" aria-labelledby="n3-job-h">
      <div className="n3-stage">
        <div className="n3-job-head">
          <h2 id="n3-job-h" className="n3-h2">One call. Nothing typed twice.</h2>
          <fieldset className="n3-trades">
            <legend className="n3-sr">Pick a trade</legend>
            {TRADES.map((t) => (
              <label key={t}>
                <input type="radio" name="n3-trade" value={t} checked={t === trade} onChange={() => setTrade(t)} />
                <span>{t}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div data-rig className="n3-rig">
          <div className="n3-rig-in">
          <div className="n3-bits" aria-hidden="true">
            {Array.from({ length: 20 }, (_, i) => <span key={i} data-bit><Px name={PARTY[trade][i % 4]} size={i % 3 ? 4 : 5} /></span>)}
          </div>
          <ol className="n3-stops">
            {job.stops.map((stop, i) => {
              const [x, y] = SLOTS[stop.kind];
              return (
                <li key={i} className="n3-stop">
                  <p data-cap className="n3-cap"><span key={trade} className="n3-swap">{stop.line}</span></p>
                  <div className="n3-obj">
                    <div data-face className="n3-face" aria-hidden="true"><div key={trade} className="n3-swap n3-face-in" data-keep-style><Face kind={stop.kind} job={job} /></div></div>
                    <div className="n3-token n3-token-still" data-keep-style style={{ translate: `${x}px ${y}px` }}><b>{job.name}</b><span>{job.job}</span></div>
                  </div>
                </li>
              );
            })}
          </ol>
          <div data-token className="n3-token n3-token-live" aria-hidden="true"><b>{job.name}</b><span>{job.job}</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}
