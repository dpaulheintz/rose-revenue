"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";

const LINKS = [["#build", "What I build"], ["#industries", "Industries"], ["#how", "How it works"]] as const;

export default function Nav({ logo }: { logo: ReactNode }) {
  const [open, setOpen] = useState(false);
  const bar = useRef<HTMLElement>(null), toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const away = (e: Event) => {
      if (!bar.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", away);
    document.addEventListener("focusin", away);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("focusin", away);
    };
  }, [open]);

  return (
    <header ref={bar} className="n2-nav" data-open={open}>
      <div>
        <a href="#top" className="n2-home" aria-label="Rose Revenue, top of page">{logo}</a>
        <nav id="n2-menu" aria-label="Page">
          {LINKS.map(([href, name]) => <a key={href} href={href} onClick={() => setOpen(false)}>{name}</a>)}
        </nav>
        <a href="#talk" className="n2-btn" data-small onClick={() => setOpen(false)}>Get in touch</a>
        <button ref={toggle} type="button" className="n2-burger" aria-expanded={open} aria-controls="n2-menu" aria-label="Menu" onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
    </header>
  );
}
