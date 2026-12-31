"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import type { Result } from "../lib/actions";
import { addDays, emailTrust, nyToday, STAGES, type Stage } from "../lib/format";

/** Runs a server action, keeping what was typed if it fails. */
export function useSave(done?: () => void) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [result, setResult] = useState<Result>({});
  const run = (work: () => Promise<Result>) =>
    start(async () => {
      setResult({});
      try {
        const r = await work();
        setResult(r);
        if (r.error) return;
        done?.();
        if (r.go) router.push(r.go);
      } catch {
        setResult({ error: "Couldn't reach the server. Check your connection and try again." });
      }
    });
  return { busy, run, error: result.error, match: result.match };
}

const outside = (e: { clientX: number; clientY: number }, box: HTMLElement) => {
  const r = box.getBoundingClientRect();
  return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
};

export function Sheet({ title, label, main, plain, onOpen, children }: {
  title: string; label: ReactNode; main?: boolean; plain?: boolean; onOpen?: () => void; children: (close: () => void) => ReactNode;
}) {
  const [box, setBox] = useState<HTMLDialogElement | null>(null);
  const [open, setOpen] = useState(false);
  const close = () => box?.close();
  return (
    <>
      <button
        type="button" className="c-btn" data-main={main || undefined} data-plain={plain || undefined}
        onClick={() => { setOpen(true); onOpen?.(); box?.showModal(); }}
      >
        {label}
      </button>
      {/* A press on the dimmed page behind closes it. */}
      <dialog ref={setBox} aria-label={title} onClose={() => setOpen(false)} onPointerDown={(e) => { if (e.target === box && outside(e, box)) close(); }}>
        <header>
          <h2>{title}</h2>
          <button type="button" className="c-btn" data-plain onClick={close}>Close</button>
        </header>
        {open ? children(close) : null}
      </dialog>
    </>
  );
}

export function Foot({ busy, error, label = "Save", children }: { busy: boolean; error?: string; label?: string; children?: ReactNode }) {
  return (
    <>
      {error ? <p className="c-error" role="alert">{error}</p> : null}
      <div className="c-foot">
        {children}
        <button className="c-btn" data-main disabled={busy}>{busy ? "Saving…" : label}</button>
      </div>
    </>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="c-field"><span>{label}</span>{children}</label>;
}

/** Quick due dates, plus a calendar for anything else. */
export function DuePicker({ required }: { required?: boolean }) {
  const [day, setDay] = useState(""), today = nyToday();
  const quick: [string, string][] = [["Tomorrow", addDays(today, 1)], ["3 days", addDays(today, 3)], ["Next week", addDays(today, 7)]];
  return (
    <fieldset className="c-field">
      <legend style={{ marginBottom: 5 }}>When{required ? "" : " (optional)"}</legend>
      <div className="c-chips">
        {quick.map(([label, d]) => (
          <button key={label} type="button" className="c-chip" aria-pressed={day === d} onClick={() => setDay(day === d ? "" : d)}>{label}</button>
        ))}
        <input className="c-input" style={{ width: 160 }} type="date" name="due" aria-label="Pick a date" value={day} onChange={(e) => setDay(e.target.value)} />
      </div>
    </fieldset>
  );
}

export function RemoveButton({ what, action, done }: { what: string; action: () => Promise<Result>; done?: () => void }) {
  const [sure, setSure] = useState(false);
  const { busy, run, error } = useSave(done);
  return (
    <>
      <button type="button" className="c-btn" data-danger disabled={busy} onClick={() => (sure ? run(action) : setSure(true))}>
        {busy ? "Deleting…" : sure ? `Yes, delete ${what}` : "Delete"}
      </button>
      {error ? <span role="alert" className="c-late">{error}</span> : null}
    </>
  );
}

export function StageDot({ stage }: { stage: Stage }) {
  return <span className="c-stage" data-stage={stage}>{STAGES[stage]}</span>;
}

export function EmailBadge({ status }: { status: string | null }) {
  const trust = emailTrust(status);
  if (trust === "ok") return null;
  return <span className="c-tag" data-tone={trust === "bounced" ? "bad" : "unsure"} title={status ?? undefined}>{trust}</span>;
}
