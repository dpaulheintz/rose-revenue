"use client";

import { useRef, useState } from "react";
import { companyOptions, logActivity } from "../lib/actions";
import { KINDS, keys, nyLocal, type Kind } from "../lib/format";
import { DuePicker, Field, Foot, Sheet, useSave } from "./parts";

const SAID: Record<Kind, string[]> = {
  call: ["Left a voicemail", "No answer", "Talked"],
  email: ["Sent an email", "Sent a follow-up"],
  text: ["Sent a text"],
  meeting: ["Met in person", "Met over video"],
  visit: ["Stopped by", "Stopped by, owner was out"],
  linkedin: ["Sent a message", "Sent a connection request"],
  note: [],
};

type Person = { id: string; full_name: string };

function LogForm({ company, contacts, kind: first, close }: { company?: string; contacts?: Person[]; kind: Kind; close: () => void }) {
  const [kind, setKind] = useState(first);
  const [inbound, setInbound] = useState(false);
  const [now] = useState(() => nyLocal());
  const words = useRef<HTMLTextAreaElement>(null);
  const { busy, run, error } = useSave(close);
  return (
    <form className="c-form" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run(() => logActivity(f)); }}>
      {company ? <input type="hidden" name="company" value={company} /> : <CompanyPicker />}
      <fieldset>
        <legend className="c-sr">What kind</legend>
        <div className="c-chips">
          {keys(KINDS).map((k) => (
            <label key={k} className="c-chip"><input type="radio" name="kind" value={k} checked={k === kind} onChange={() => setKind(k)} />{KINDS[k]}</label>
          ))}
        </div>
      </fieldset>
      <div className="c-field">
        <label htmlFor="log-summary"><span className="c-muted" style={{ fontSize: 13, fontWeight: 500 }}>What happened</span></label>
        {SAID[kind].length && !inbound ? (
          <div className="c-chips">
            {SAID[kind].map((s) => (
              <button key={s} type="button" className="c-chip" onClick={() => { if (words.current) { words.current.value = `${s}. `; words.current.focus({ preventScroll: true }); } }}>{s}</button>
            ))}
          </div>
        ) : null}
        <textarea id="log-summary" ref={words} name="summary" className="c-area" required maxLength={10000} />
      </div>
      {kind !== "note" ? (
        <label className="c-check"><input type="checkbox" checked={inbound} onChange={(e) => setInbound(e.target.checked)} />They reached out to me</label>
      ) : null}
      <input type="hidden" name="direction" value={inbound ? "inbound" : "outbound"} />
      <Field label="Next step (optional)"><input className="c-input" name="next_step" maxLength={300} autoComplete="off" /></Field>
      <DuePicker />
      <details>
        <summary style={{ minHeight: 44, display: "flex", alignItems: "center", cursor: "pointer" }} className="c-muted">{contacts?.length ? "Change who or when" : "Change when"}</summary>
        <div className="c-form" style={{ padding: "4px 0 8px" }}>
          {contacts?.length ? (
            <Field label="Who">
              <select className="c-select" name="contact" defaultValue="">
                <option value="">Not saying</option>
                {contacts.map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </Field>
          ) : null}
          <When now={now} />
        </div>
      </details>
      <Foot busy={busy} error={error} label={`Save ${KINDS[kind].toLowerCase()}`} />
    </form>
  );
}

/** Only sent if it was changed, so a form left open doesn't log a stale time. */
function When({ now }: { now: string }) {
  const [when, setWhen] = useState(now);
  return (
    <Field label="When it happened (Eastern)">
      <input className="c-input" type="datetime-local" name={when === now ? undefined : "when"} value={when} max={now} onChange={(e) => setWhen(e.target.value)} />
    </Field>
  );
}

function CompanyPicker() {
  const [all, setAll] = useState<{ id: string; name: string }[] | null>(null);
  const [asked, setAsked] = useState(false);
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<{ id: string; name: string } | null>(null);
  const load = () => { if (!asked) { setAsked(true); companyOptions().then(setAll, () => { setAll(null); setAsked(false); }); } };
  if (picked) {
    return (
      <div className="c-field">
        <span>Company</span>
        <div className="c-chips">
          <input type="hidden" name="company" value={picked.id} />
          <button type="button" className="c-chip" aria-pressed="true" onClick={() => { setPicked(null); setQ(""); }}>{picked.name}<span className="c-sr">, change</span></button>
        </div>
      </div>
    );
  }
  const found = q.trim() && all ? all.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6) : [];
  return (
    <div className="c-form">
      <Field label="Company"><input className="c-input" value={q} onFocus={load} onChange={(e) => { load(); setQ(e.target.value); }} placeholder="Start typing a name" autoComplete="off" autoFocus /></Field>
      {found.length ? <div className="c-chips">{found.map((c) => <button key={c.id} type="button" className="c-chip" onClick={() => setPicked(c)}>{c.name}</button>)}</div> : null}
      {q.trim() && !found.length ? <p className="c-muted">{all ? "No company by that name." : "Looking…"}</p> : null}
    </div>
  );
}

export function QuickLog({ company, contacts, kind = "call", label, main, title = "Log a touch" }: {
  company?: string; contacts?: Person[]; kind?: Kind; label: string; main?: boolean; title?: string;
}) {
  return (
    <Sheet title={title} label={label} main={main}>
      {(close) => <LogForm company={company} contacts={contacts} kind={kind} close={close} />}
    </Sheet>
  );
}
