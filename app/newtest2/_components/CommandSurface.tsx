"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Run = "idle" | "run" | "done";

const QUEUE = [
  { id: "po", title: "Steel runs out before the next job", meta: "35 ft on hand · 113 ft needed Nov 26", action: "Rush the order", done: "Approved · Sent" },
  { id: "late", title: "A job is 3 days late", meta: "Sandusky Grain Handling · at the grinder", action: "Tell the customer", done: "Approved · Sent" },
  { id: "lathe", title: "Lathe 2 is overdue for service", meta: "60-day check missed Nov 17", action: "Schedule it", done: "Approved · Scheduled" },
];

/** Counts up from zero once, on mount. */
function useCount(to: number, ms = 1200) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t0 = performance.now();
    let raf = requestAnimationFrame(function tick(now: number) {
      const k = reduce ? 1 : Math.min(1, (now - t0) / ms);
      setValue(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return value;
}

const clock = (sec: number) => `${Math.floor(sec / 60)}m ${String(sec % 60).padStart(2, "0")}s`;

/** The hero's product stage: a sample owner console visitors can actually operate. */
export default function CommandSurface() {
  const [state, setState] = useState<Record<string, Run>>({});
  const [tick, setTick] = useState(0);
  const timers = useRef<number[]>([]);
  const orders = useCount(25);
  const floor = useCount(255.3);
  const onTime = useCount(90);
  const quotes = useCount(7);
  const quoted = useCount(58.4);

  useEffect(() => {
    const id = window.setInterval(() => setTick((x) => x + 1), 1000);
    const pending = timers.current;
    return () => {
      window.clearInterval(id);
      pending.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const run = (id: string) => {
    setState((s) => ({ ...s, [id]: "run" }));
    timers.current.push(window.setTimeout(() => setState((s) => ({ ...s, [id]: "done" })), 950));
  };
  const open = QUEUE.filter((q) => state[q.id] !== "done").length;

  return (
    <section className="n2-surface" aria-label="Sample owner screen">
      <header className="n2-surface-head">
        <p className="n2-surface-title">Buckeye Precision Machining <span>sample shop</span></p>
        <p className="n2-mono n2-surface-sync">
          <span>QuickBooks {clock(724 + tick)} ago</span>
          <span>Shop floor {clock((64 + tick) % 90)} ago</span>
          <span>Stock {clock(131 + tick)} ago</span>
        </p>
      </header>

      <dl className="n2-kpis">
        <div><dt>Open orders</dt><dd className="n2-mono">{Math.round(orders)}<span>${floor.toFixed(1)}k</span></dd></div>
        <div><dt>On time</dt><dd className="n2-mono">{Math.round(onTime)}%</dd></div>
        <div><dt>Quotes out</dt><dd className="n2-mono">{Math.round(quotes)}<span>${quoted.toFixed(1)}k</span></dd></div>
      </dl>

      <div className="n2-queue">
        <p className="n2-queue-head">Needs you today<span className="n2-mono n2-queue-count" data-clear={open === 0}>{open} left</span></p>
        <ul>
          {QUEUE.map((q) => {
            const s = state[q.id] ?? "idle";
            return (
              <li key={q.id} className="n2-queue-item" data-state={s}>
                <span className="n2-pulse" aria-hidden="true" />
                <div className="n2-queue-text">
                  <p>{q.title}</p>
                  <p className="n2-mono">{q.meta}</p>
                </div>
                {s === "done" ? (
                  <p className="n2-mono n2-approved" role="status">
                    <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M2 6.5 5 9.5 10 3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
                    {q.done}
                  </p>
                ) : (
                  <button type="button" className="n2-act" disabled={s === "run"} onClick={() => run(q.id)}>
                    {s === "run" ? "Working…" : q.action}
                  </button>
                )}
                <span className="n2-queue-bar" aria-hidden="true" />
              </li>
            );
          })}
        </ul>
      </div>

      <footer className="n2-surface-foot">
        <p>A sample shop with made-up numbers.</p>
        <Link href="/buckeye">Open the full example →</Link>
      </footer>
    </section>
  );
}
