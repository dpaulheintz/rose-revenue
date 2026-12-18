"use client";

import { useEffect } from "react";

/**
 * Page-wide pointer and scroll effects, one listener each:
 *  - [data-sheen]    gets --mx / --my for a cursor-tracked highlight
 *  - [data-magnetic] leans toward the cursor
 *  - [data-reveal]   fades up the first time it enters the screen
 */
export default function Effects() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".n2-root");
    if (!root) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    let pulled: HTMLElement | null = null;
    const onMove = (e: PointerEvent) => {
      const target = e.target as Element | null;
      const sheen = target?.closest?.<HTMLElement>("[data-sheen]");
      if (sheen) {
        const r = sheen.getBoundingClientRect();
        sheen.style.setProperty("--mx", `${e.clientX - r.left}px`);
        sheen.style.setProperty("--my", `${e.clientY - r.top}px`);
      }
      if (reduce) return;
      const mag = target?.closest?.<HTMLElement>("[data-magnetic]") ?? null;
      if (pulled && pulled !== mag) pulled.style.transform = "";
      pulled = mag;
      if (mag) {
        const r = mag.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        mag.style.transform = `translate3d(${(dx * 0.16).toFixed(1)}px, ${(dy * 0.26).toFixed(1)}px, 0)`;
      }
    };
    if (fine) root.addEventListener("pointermove", onMove, { passive: true });

    let io: IntersectionObserver | null = null;
    if (!reduce) {
      root.classList.add("n2-anim");
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("is-in");
            io?.unobserve(entry.target);
          }
        },
        { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
      );
      root.querySelectorAll("[data-reveal]").forEach((el) => io?.observe(el));
    }
    return () => {
      root.removeEventListener("pointermove", onMove);
      io?.disconnect();
      root.classList.remove("n2-anim");
    };
  }, []);
  return null;
}
