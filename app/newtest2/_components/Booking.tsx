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
        dark: { "cal-brand": "#E5483B", "cal-brand-emphasis": "#E5483B", "cal-brand-text": "#0A0506", "cal-bg": "#0D0F11", "cal-bg-emphasis": "#14171A", "cal-bg-muted": "#14171A", "cal-border": "#24282C", "cal-border-emphasis": "#30353A", "cal-text": "#F4F5F6", "cal-text-emphasis": "#FFFFFF", "cal-text-muted": "#9A9EA3" },
        light: { "cal-brand": "#E5483B", "cal-brand-text": "#0A0506" },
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
    <div id="calendar" className="n2-booking" data-sheen>
      <div ref={slot} className="n2-booking-slot">
        {load ? (
          <Cal namespace={NAMESPACE} calLink={CAL_LINK} style={{ width: "100%", height: "100%", minHeight: "640px", overflow: "auto" }} config={{ layout: "month_view", theme: "dark" }} />
        ) : (
          <p className="n2-mono">LOADING CALENDAR</p>
        )}
      </div>
      <p className="n2-booking-alt">
        Calendar not loading? <a href={CAL_BOOKING_URL} target="_blank" rel="noopener">Open the booking page<span className="n2-sr"> (opens in a new tab)</span></a>
      </p>
    </div>
  );
}
