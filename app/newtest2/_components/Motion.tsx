"use client";

import { useEffect } from "react";
import { startPage } from "../_lib/engine";

/** The sky behind the page, and the switch that starts everything moving. */
export default function Motion() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".n2");
    if (!root) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | null = null;
    const apply = () => {
      stop?.();
      stop = null;
      if (calm.matches) delete root.dataset.live;
      else {
        root.dataset.live = "true";
        stop = startPage(root);
      }
    };
    root.dataset.ready = "true";
    apply();
    calm.addEventListener("change", apply);
    return () => {
      calm.removeEventListener("change", apply);
      stop?.();
    };
  }, []);

  return <div className="n2-sky" aria-hidden="true"><canvas data-sunset /></div>;
}
