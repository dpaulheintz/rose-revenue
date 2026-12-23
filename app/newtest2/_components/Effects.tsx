"use client";

import { useEffect } from "react";

/** Fades each [data-reveal] block up the first time it comes on screen. */
export default function Effects() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".n2-root");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    root.classList.add("n2-anim");
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
    root.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      root.classList.remove("n2-anim");
    };
  }, []);
  return null;
}
