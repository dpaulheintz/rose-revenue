"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { CAL_BOOKING_URL, CAL_LINK } from "@/lib/booking";

// Same Cal.com event as the live site (lib/booking.ts), under its own
// namespace and theme, so the homepage's embed is left exactly as is.
const NAMESPACE = "newtest2-call";

const Cal = dynamic(
  async () => {
    const mod = await import("@calcom/embed-react");
    const api = await mod.getCalApi({ namespace: NAMESPACE });
    api("ui", {
      theme: "dark",
      layout: "month_view",
      cssVarsPerTheme: {
        // The live site's palette (app/globals.css), so the calendar looks the same here.
        dark: { "cal-brand": "#fc5f60", "cal-brand-emphasis": "#fc5f60", "cal-brand-text": "#020d02", "cal-bg": "#020d02", "cal-bg-emphasis": "#17242d", "cal-bg-muted": "#17242d", "cal-border": "#243825", "cal-border-emphasis": "#243825", "cal-text": "#f2e4dd", "cal-text-emphasis": "#f2e4dd", "cal-text-muted": "#b7a7a3" },
        light: { "cal-brand": "#fc5f60", "cal-brand-text": "#020d02" },
      },
    });
    return mod.default;
  },
  { ssr: false },
);

/** Loads the calendar when the closing section is near the screen, or on any "Book" click. */
export default function Booking() {
  const slot = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState(false);
  useEffect(() => {
    if (load) return;
    const go = () => setLoad(true);
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('a[href="#book"], a[href="#calendar"]')) go();
    };
    document.addEventListener("click", onClick, { capture: true });
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && go(), { rootMargin: "900px 0px" });
    if (slot.current) io.observe(slot.current);
    if (window.location.hash === "#book" || window.location.hash === "#calendar") go();
    return () => {
      document.removeEventListener("click", onClick, { capture: true });
      io.disconnect();
    };
  }, [load]);

  return (
    <div id="calendar" className="n2-booking">
      <div ref={slot} className="n2-booking-slot">
        {load ? (
          <Cal namespace={NAMESPACE} calLink={CAL_LINK} style={{ width: "100%", height: "100%", minHeight: "640px", overflow: "auto" }} config={{ layout: "month_view", theme: "dark" }} />
        ) : (
          <p>Loading the calendar…</p>
        )}
      </div>
      <p className="n2-booking-alt">
        Calendar not loading? <a href={CAL_BOOKING_URL} target="_blank" rel="noopener">Open the booking page<span className="n2-sr"> (opens in a new tab)</span></a>
      </p>
    </div>
  );
}
