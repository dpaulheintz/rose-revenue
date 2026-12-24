"use client";

import { useEffect } from "react";
import { startStory } from "../_lib/engine";

/** The fixed layers behind the page, and the switch that starts the engine. */
export default function Story() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".n3-root");
    if (!root) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | null = null;
    root.dataset.ready = "true";
    const apply = () => {
      stop?.();
      stop = null;
      if (calm.matches) {
        delete root.dataset.live;
        root.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
          if (!el.closest("[data-keep-style]")) el.removeAttribute("style");
        });
      } else {
        root.dataset.live = "true";
        stop = startStory(root);
      }
    };
    apply();
    calm.addEventListener("change", apply);
    return () => {
      calm.removeEventListener("change", apply);
      stop?.();
    };
  }, []);

  return (
    <>
      <canvas data-sky className="n3-sky" aria-hidden="true" />
      <svg data-road className="n3-road" aria-hidden="true">
        <defs>
          <linearGradient id="n3-fade" data-fade gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1000">
            {Array.from({ length: 12 }, (_, i) => <stop key={i} offset="1" stopColor="currentColor" />)}
          </linearGradient>
        </defs>
        <g fill="none" stroke="url(#n3-fade)" strokeLinecap="round">
          <path data-track strokeWidth="6" strokeOpacity="0.28" strokeDasharray="2 16" />
          <path data-line strokeWidth="34" strokeOpacity="0.13" />
          <path data-line strokeWidth="19" strokeOpacity="0.24" />
          <path data-line strokeWidth="8" />
        </g>
        <g data-head fill="currentColor">
          <circle r="19" fillOpacity="0.28" />
          <circle r="9" />
        </g>
      </svg>
    </>
  );
}
