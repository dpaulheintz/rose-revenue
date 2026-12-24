"use client";

import { type FormEvent, useEffect, useRef, useState } from "react";

const PAINS = ["Paperwork", "Scheduling", "Getting paid", "Missed deals", "Too many apps", "Something else"];

/** Scene 8. Says "Got it" only when the server says the lead really went out. */
export default function LeadForm() {
  const [state, setState] = useState<"idle" | "sending" | "failed" | "sent">("idle");
  const [first, setFirst] = useState("");
  const done = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    if (state === "sent") done.current?.focus({ preventScroll: true });
  }, [state]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state === "sending") return;
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? "").trim();
    setState("sending");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pains: data.getAll("pains"), name: get("name"), business: get("business"), phone: get("phone"),
          email: get("email"), note: get("note"), fax_ext: get("fax_ext"),
        }),
        signal: AbortSignal.timeout(20000),
      });
      const body = (await res.json().catch(() => null)) as { ok?: boolean } | null;
      if (!res.ok || body?.ok !== true) throw new Error("not sent");
      setFirst(get("name").split(/\s+/)[0]);
      setState("sent");
    } catch {
      setState("failed");
    }
  }

  return (
    <div data-form-top className="n3-panel" data-state={state}>
      {state === "sent" ? (
        <div className="n3-sent">
          <span className="n3-sent-sky" aria-hidden="true"><i /></span>
          <p ref={done} tabIndex={-1} role="status">Got it, {first}. I&rsquo;ll call you within one business day.</p>
        </div>
      ) : (
        <form onSubmit={submit}>
          <fieldset>
            <legend>What&rsquo;s eating your time?</legend>
            <div className="n3-chips">
              {PAINS.map((p) => (
                <label key={p}><input type="checkbox" name="pains" value={p} /><span>{p}</span></label>
              ))}
            </div>
          </fieldset>
          <label className="n3-field">Name<input name="name" autoComplete="name" required maxLength={80} /></label>
          <label className="n3-field">Business name<input name="business" autoComplete="organization" required maxLength={120} /></label>
          <label className="n3-field">Phone<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required minLength={10} maxLength={24} pattern="[^0-9]*([0-9][^0-9]*){10,15}" title="A phone number with area code" /></label>
          <label className="n3-field">Email (optional)<input name="email" type="email" autoComplete="email" maxLength={160} /></label>
          <label className="n3-field">Anything else? (optional)<textarea name="note" rows={3} maxLength={2000} /></label>
          {/* Spam trap: people never see it, bots fill it in. */}
          <div className="n3-trap" aria-hidden="true"><label>Leave this empty<input name="fax_ext" tabIndex={-1} autoComplete="off" /></label></div>
          <button type="submit" className="n3-btn" aria-disabled={state === "sending"} aria-busy={state === "sending"}>Have Paul call me</button>
          <p className="n3-error" role="alert">{state === "failed" ? "That didn’t send. Please try again." : ""}</p>
          <p className="n3-promise">I&rsquo;ll call you within one business day.</p>
        </form>
      )}
    </div>
  );
}
