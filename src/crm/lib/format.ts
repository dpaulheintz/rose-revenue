import type { Database } from "./database.types";

type Enums = Database["public"]["Enums"];
export type Stage = Enums["crm_stage"];
export type Kind = Enums["crm_activity_kind"];
export type Direction = Enums["crm_direction"];
export type Warmth = Enums["crm_warmth"];
export type Company = Database["public"]["Tables"]["companies"]["Row"];
export type Contact = Database["public"]["Tables"]["contacts"]["Row"];
export type Activity = Database["public"]["Tables"]["activities"]["Row"];
export type Task = Database["public"]["Tables"]["tasks"]["Row"];

export const STAGES: Record<Stage, string> = {
  lead: "Lead", contacted: "Contacted", replied: "Replied", meeting: "Meeting", proposal: "Proposal", won: "Won", lost: "Lost", partner: "Partner",
};
export const KINDS: Record<Kind, string> = {
  call: "Call", email: "Email", text: "Text", meeting: "Meeting", visit: "Visit", linkedin: "LinkedIn", note: "Note",
};
export const WARMTHS: Record<Warmth, string> = {
  existing_client: "Existing client", past_client: "Past client", family: "Family", warm: "Warm", cold: "Cold",
};
export const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];

const ZONE = "America/New_York";
const parts = new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** "2026-12-30T14:05" on New York's clock. */
export function nyLocal(t: Date | string | number = new Date()) {
  const p = Object.fromEntries(parts.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
export const nyToday = () => nyLocal().slice(0, 10);

/** The reverse: a New York wall-clock time to an exact moment. */
export function nyToIso(local: string) {
  const asUtc = Date.parse(`${local}Z`);
  let t = asUtc;
  for (let i = 0; i < 2; i++) t = asUtc - (Date.parse(`${nyLocal(t)}Z`) - t);
  return new Date(t).toISOString();
}

export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** "Dec 19", with the year only when it isn't this one. */
export function showDay(day: string, today = nyToday()) {
  return new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", {
    timeZone: "UTC", month: "short", day: "numeric", ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }),
  });
}
export function ago(day: string, today = nyToday()) {
  const n = daysBetween(day, today);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;
}
export function due(day: string, today = nyToday()) {
  const n = daysBetween(today, day);
  return n < -1 ? `${-n} days late` : n === -1 ? "1 day late" : n === 0 ? "Today" : n === 1 ? "Tomorrow" : showDay(day, today);
}

/** Verified and sent addresses are fine; bounced is bad; everything else is a guess. */
export function emailTrust(status: string | null): "ok" | "bounced" | "unverified" {
  const s = (status ?? "").trim().toLowerCase();
  return s.startsWith("verified") || s.startsWith("sent") ? "ok" : s.startsWith("bounced") ? "bounced" : "unverified";
}

/** "(614) 555-0142 direct; 614-555-0199 x1051" → one tappable link each. */
export function phones(raw: string | null) {
  return (raw ?? "").split(";").map((label) => label.trim()).filter(Boolean).map((label) => {
    const [main, ext] = label.split(/\s*(?:x|ext\.?)\s*(?=\d)/i);
    const digits = main.replace(/\D/g, "");
    if (digits.length < 7) return { label, href: null };
    return { label, href: `tel:${digits.length === 10 ? "+1" : digits.length > 10 ? "+" : ""}${digits}${ext ? `,${ext.replace(/\D/g, "")}` : ""}` };
  });
}
export const siteHref = (site: string) => (/^https?:\/\//i.test(site) ? site : `https://${site}`);
export const place = (c: { city: string | null; state: string | null }) => [c.city, c.state].filter(Boolean).join(", ");
