"use client";

import { useEffect, useRef, useState } from "react";

const STEPS = [
  ["01", "15-Min Call", "Free. No pitch. Honest answer on whether we can help."],
  ["02", "2–3 Week Audit", "We map how you actually work and hand you a fixed quote."],
  ["03", "Build in Weeks", "You're in the room. First working modules ship fast."],
  ["04", "Full Handover", "Code in your GitHub. Data 100% yours. Team trained + written AI policy."],
] as const;

/** Act 4: four steps on a rail. The glowing line runs to whichever step you're on. */
export default function ProcessRail() {
  const [active, setActive] = useState(0);
  const rail = useRef<HTMLDivElement>(null);

  // First time on screen, run the line through all four steps.
  useEffect(() => {
    const el = rail.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers: number[] = [];
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      STEPS.forEach((_, i) => timers.push(window.setTimeout(() => setActive(i), reduce ? 0 : 250 + i * 380)));
    }, { threshold: 0.35 });
    io.observe(el);
    return () => {
      io.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  return (
    <div ref={rail} className="n2-rail" style={{ ["--k" as string]: (active + 1) / STEPS.length }}>
      <span className="n2-rail-track" aria-hidden="true"><span /></span>
      <ol>
      {STEPS.map(([n, title, line], i) => (
        <li key={n}>
          <button
            type="button"
            className="n2-step"
            data-sheen
            data-on={i <= active}
            aria-current={i === active ? "step" : undefined}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
          >
            <span className="n2-step-dot" aria-hidden="true" />
            <span className="n2-mono n2-step-n">{n}</span>
            <span className="n2-step-title">{title}</span>
            <span className="n2-step-line">{line}</span>
          </button>
        </li>
      ))}
      </ol>
    </div>
  );
}
