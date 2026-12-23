"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

const TABS = ["Owner view", "Jobs running late", "Running short"] as const;

const PULSE = [
  { label: "Collected this month", value: "$254.1k", tone: "paper", points: [18, 22, 20, 27, 25, 31, 30, 36, 34, 41, 44, 48] },
  { label: "On the floor", value: "$255.3k", tone: "rose", points: [30, 28, 33, 31, 36, 35, 40, 38, 43, 41, 45, 47] },
  { label: "Scrap rate", value: "0.4%", tone: "paper", points: [40, 36, 38, 31, 33, 27, 29, 22, 24, 18, 16, 14] },
];
const STAGES = ["Cut", "Grind", "Deburr", "Ship"];
const JOBS = [
  { id: "J-24639", customer: "Sandusky Grain", at: 1, note: "3 days late" },
  { id: "J-24640", customer: "Clearfork Clutch", at: 3, note: "2 days late" },
  { id: "J-24641", customer: "Corn Belt Hydraulics", at: 2, note: "2 days late" },
];
const SYNC = ["QuickBooks", "Shop floor", "Quotes", "Stock"];

function Spark({ points }: { points: number[] }) {
  const step = 120 / (points.length - 1);
  const d = points.map((v, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)} ${(54 - v).toFixed(1)}`).join("");
  return (
    <svg viewBox="0 0 120 56" preserveAspectRatio="none" className="n2-spark" aria-hidden="true">
      <path d={`${d}L120 56L0 56Z`} className="n2-spark-fill" />
      <path d={d} className="n2-spark-line" />
    </svg>
  );
}

type Sim = "idle" | "run" | "done";

/** Act 3: a hardware-framed look at the /buckeye sample build, in three modes. */
export default function BuckeyeShowcase() {
  const [tab, setTab] = useState(0);
  const [sim, setSim] = useState<Sim>("idle");
  const id = useId();
  const list = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLSpanElement>(null);
  const timer = useRef(0);

  // Slide the pill under the active tab.
  useEffect(() => {
    const place = () => {
      const btn = list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[tab];
      if (!btn || !pill.current) return;
      pill.current.style.width = `${btn.offsetWidth}px`;
      pill.current.style.transform = `translate3d(${btn.offsetLeft}px, 0, 0)`;
      // On phones the tab row scrolls: keep the active tab in view.
      list.current?.scrollTo({ left: btn.offsetLeft - 24, behavior: "smooth" });
    };
    place();
    const ro = new ResizeObserver(place);
    if (list.current) ro.observe(list.current);
    return () => ro.disconnect();
  }, [tab]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const simulate = () => {
    setSim("run");
    timer.current = window.setTimeout(() => setSim("done"), 1100);
  };
  const onKey = (e: React.KeyboardEvent) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    const next = (tab + dir + TABS.length) % TABS.length;
    setTab(next);
    list.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[next]?.focus();
  };

  return (
    <div className="n2-device" data-reveal>
      <div className="n2-screen">
        <div className="n2-screen-bar">
          <p className="n2-screen-title">Buckeye Precision Machining <span>35 people</span></p>
          <div ref={list} role="tablist" aria-label="What to look at" className="n2-tabs" onKeyDown={onKey}>
            <span ref={pill} className="n2-tab-pill" aria-hidden="true" />
            {TABS.map((t, i) => (
              <button key={t} type="button" role="tab" id={`${id}-t${i}`} aria-controls={`${id}-p`} aria-selected={tab === i} tabIndex={tab === i ? 0 : -1} onClick={() => setTab(i)} className="n2-tab">{t}</button>
            ))}
          </div>
        </div>

        <div key={tab} role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${tab}`} className="n2-panel">
          {tab === 0 ? (
            <>
              <div className="n2-pulse-grid">
                {PULSE.map((k) => (
                  <div key={k.label} className="n2-pulse-card" data-tone={k.tone}>
                    <p>{k.label}</p>
                    <p className="n2-mono n2-pulse-value">{k.value}</p>
                    <Spark points={k.points} />
                  </div>
                ))}
              </div>
              <ul className="n2-sync">
                <li>Pulls from</li>
                {SYNC.map((s) => <li key={s}>{s}</li>)}
              </ul>
            </>
          ) : null}

          {tab === 1 ? (
            <ul className="n2-jobs">
              {JOBS.map((j, row) => (
                <li key={j.id} style={{ ["--row" as string]: row }}>
                  <p className="n2-job-name"><span className="n2-mono">{j.id}</span>{j.customer}</p>
                  <div className="n2-pipe" style={{ ["--at" as string]: j.at }}>
                    <span className="n2-pipe-fill" aria-hidden="true" />
                    <ol aria-label={`Now at ${STAGES[j.at]}`}>
                      {STAGES.map((s, i) => <li key={s} data-done={i < j.at} data-now={i === j.at} className="n2-mono">{s}</li>)}
                    </ol>
                  </div>
                  <p className="n2-mono n2-job-note">{j.note}</p>
                </li>
              ))}
            </ul>
          ) : null}

          {tab === 2 ? (
            <div className="n2-radar" data-sim={sim}>
              <div className="n2-radar-head">
                <p className="n2-radar-title">4140 steel round, 3 in</p>
                <p className="n2-mono">Order PO-3311</p>
              </div>
              <div className="n2-stock" role="img" aria-label="35 feet on hand against 113 feet needed">
                <span className="n2-stock-have" />
                <p className="n2-mono"><b>35 ft</b> left</p>
                <p className="n2-mono"><b>113 ft</b> needed Nov 26</p>
              </div>
              <div className="n2-days" aria-hidden="true">
                <span className="n2-days-gap" />
                <span className="n2-days-need"><i />Needed Nov 26</span>
                <span className="n2-days-po"><i />Arrives {sim === "done" ? "Nov 24" : "Dec 2"}</span>
              </div>
              <div className="n2-radar-foot">
                <p role="status">
                  {sim === "done" ? "Practice run: rush request written, approved by a person, sent." : sim === "run" ? "Writing the rush request…" : "The steel shows up 6 days too late."}
                </p>
                {sim === "done" ? (
                  <button type="button" className="n2-act" onClick={() => setSim("idle")}>Start over</button>
                ) : (
                  <button type="button" className="n2-act n2-act-hot" disabled={sim === "run"} onClick={simulate}>Try it: rush the order</button>
                )}
              </div>
            </div>
          ) : null}
        </div>

        <div className="n2-screen-foot">
          <p>A sample shop with made-up numbers.</p>
          <Link href="/buckeye">Open it →</Link>
        </div>
      </div>
    </div>
  );
}
