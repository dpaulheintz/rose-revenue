/**
 * Takes a lead from the contact form and emails it to Paul through Resend.
 * Answers { ok: true } only after Resend has accepted the email.
 *
 * Env (Vercel → Settings → Environment Variables):
 *   RESEND_API_KEY      required
 *   CONTACT_TO_EMAIL    required, where leads go
 *   CONTACT_FROM_EMAIL  optional, needs a domain verified in Resend
 */
const PAINS = ["Paperwork", "Scheduling", "Getting paid", "Missed deals", "Too many apps", "Something else"];
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MAX_BODY = 12_000;

// Per server instance. Enough to stop a simple script, not a determined attack.
const hits = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

const fail = (status: number) => Response.json({ ok: false }, { status });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && URL.canParse(origin) && new URL(origin).host !== request.headers.get("host")) return fail(403);

  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  if (tooMany(ip)) return fail(429);

  const raw = await request.text();
  if (raw.length > MAX_BODY) return fail(413);
  let body: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return fail(400);
    body = parsed as Record<string, unknown>;
  } catch {
    return fail(400);
  }

  // One line, trimmed, capped.
  const line = (k: string, max: number) => (typeof body[k] === "string" ? (body[k] as string).replace(/\s+/g, " ").trim().slice(0, max) : "");
  if (line("fax_ext", 50)) return fail(400);

  const name = line("name", 80), business = line("business", 120), phone = line("phone", 24), email = line("email", 160);
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 2000) : "";
  const pains = Array.isArray(body.pains) ? PAINS.filter((p) => (body.pains as unknown[]).includes(p)) : [];
  const digits = phone.replace(/\D/g, "");
  if (!name || !business || digits.length < 10 || digits.length > 15) return fail(400);
  if (email && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(email)) return fail(400);

  const key = process.env.RESEND_API_KEY, to = process.env.CONTACT_TO_EMAIL;
  if (!key || !to) {
    console.error("lead: RESEND_API_KEY or CONTACT_TO_EMAIL is not set, so the lead was not sent");
    return fail(503);
  }

  const tel = digits.length === 10 ? `+1${digits}` : `+${digits}`;
  const rows: [string, string][] = [
    ["Name", esc(name)],
    ["Business", esc(business)],
    ["Phone", `<a href="tel:${tel}" style="font-size:20px">${esc(phone)}</a>`],
    ["Email", email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : "Not given"],
    ["Eating their time", pains.length ? esc(pains.join(", ")) : "Nothing picked"],
    ["Anything else", note ? esc(note).replace(/\n/g, "<br>") : "Nothing added"],
  ];
  const html = `<table cellpadding="8" style="font:16px sans-serif">${rows.map(([k, v]) => `<tr><td valign="top"><b>${k}</b></td><td>${v}</td></tr>`).join("")}</table>`;
  const text = `Name: ${name}\nBusiness: ${business}\nPhone: ${phone} (tel:${tel})\nEmail: ${email || "Not given"}\nEating their time: ${pains.join(", ") || "Nothing picked"}\nAnything else: ${note || "Nothing added"}`;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL || "Rose Revenue <onboarding@resend.dev>",
        to: [to],
        subject: `New lead: ${name}, ${business}`,
        html,
        text,
        ...(email ? { reply_to: email } : {}),
      }),
      signal: AbortSignal.timeout(12_000),
    });
    const sent = (await res.json().catch(() => null)) as { id?: string } | null;
    if (!res.ok || !sent?.id) {
      console.error("lead: Resend refused the email, status", res.status);
      return fail(502);
    }
  } catch {
    console.error("lead: could not reach Resend");
    return fail(502);
  }
  return Response.json({ ok: true });
}
