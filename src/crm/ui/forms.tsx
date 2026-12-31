"use client";

import Link from "next/link";
import { useState } from "react";
import { addTask, editActivity, remove, saveCompany, saveContact, setNextStep, setStage, setTaskDone } from "../lib/actions";
import { due, keys, nyLocal, STAGES, WARMTHS, type Activity, type Company, type Contact, type Stage } from "../lib/format";
import { DuePicker, Field, Foot, RemoveButton, Sheet, useSave } from "./parts";

const submit = (run: (f: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  run(new FormData(e.currentTarget));
};
type TextProps = { label: string; name: string; value?: string | null; type?: string; required?: boolean; placeholder?: string };
const Text = ({ label, name, value, type = "text", required, placeholder }: TextProps) => (
  <Field label={label}><input className="c-input" name={name} type={type} defaultValue={value ?? ""} required={required} placeholder={placeholder} autoComplete="off" /></Field>
);

export function CompanyForm({ company }: { company?: Company }) {
  return (
    <Sheet title={company ? "Edit company" : "Add a company"} label={company ? "Edit" : "Add company"} plain={!!company}>
      {(close) => <CompanyFields company={company} close={close} />}
    </Sheet>
  );
}
function CompanyFields({ company: c, close }: { company?: Company; close: () => void }) {
  const { busy, run, error, match } = useSave(close);
  return (
    <form className="c-form" onSubmit={submit((f) => run(() => saveCompany(f)))}>
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <Text label="Name" name="name" value={c?.name} required />
      <div className="c-two">
        <Text label="Website" name="website" value={c?.website} />
        <Text label="Industry" name="industry" value={c?.industry} />
        <Text label="Owner" name="owner_name" value={c?.owner_name} />
        <Field label="How well you know them">
          <select className="c-select" name="warmth" defaultValue={c?.warmth ?? "cold"}>{keys(WARMTHS).map((w) => <option key={w} value={w}>{WARMTHS[w]}</option>)}</select>
        </Field>
        <Text label="City or area" name="city" value={c?.city} />
        <Text label="State" name="state" value={c?.state} />
        <Text label="Address" name="address" value={c?.address} />
        <Text label="Type" name="company_type" value={c?.company_type ?? "Prospect"} />
      </div>
      <Text label="Size" name="size_notes" value={c?.size_notes} />
      <Text label="Where they came from" name="source" value={c?.source} />
      <Text label="Tags, separated by commas" name="tags" value={c?.tags.join(", ")} />
      <Field label="Notes"><textarea className="c-area" name="notes" defaultValue={c?.notes ?? ""} rows={5} /></Field>
      {match ? <input type="hidden" name="anyway" value="yes" /> : null}
      {match ? <ul>{match.map((m) => <li key={m.slug}><Link className="c-link" href={`/crm/companies/${m.slug}`}>{m.name}</Link></li>)}</ul> : null}
      <Foot busy={busy} error={error} label={match ? "Add it anyway" : "Save"}>
        {c ? <RemoveButton what="this company" action={() => remove("companies", c.id)} /> : null}
      </Foot>
    </form>
  );
}

export function ContactForm({ company, contact }: { company: string; contact?: Contact }) {
  return (
    <Sheet title={contact ? "Edit contact" : "Add a contact"} label={contact ? "Edit" : "Add"} plain>
      {(close) => <ContactFields company={company} contact={contact} close={close} />}
    </Sheet>
  );
}
function ContactFields({ company, contact: c, close }: { company: string; contact?: Contact; close: () => void }) {
  const { busy, run, error } = useSave(close);
  return (
    <form className="c-form" onSubmit={submit((f) => run(() => saveContact(f)))}>
      <input type="hidden" name="company" value={company} />
      {c ? <input type="hidden" name="id" value={c.id} /> : null}
      <Text label="Name" name="full_name" value={c?.full_name} required />
      <Text label="Role" name="role" value={c?.role} />
      <Text label="Phone" name="phone" type="tel" value={c?.phone} />
      <div className="c-two">
        <Text label="Email" name="email" type="email" value={c?.email} />
        <Text label="Email status" name="email_status" value={c?.email_status} placeholder="verified, sent, bounced…" />
      </div>
      <label className="c-check"><input type="checkbox" name="is_decision_maker" defaultChecked={c?.is_decision_maker} />Makes the decisions</label>
      <Field label="Notes"><textarea className="c-area" name="notes" defaultValue={c?.notes ?? ""} /></Field>
      <Foot busy={busy} error={error}>
        {c ? <RemoveButton what="this contact" action={() => remove("contacts", c.id)} done={close} /> : null}
      </Foot>
    </form>
  );
}

export function ActivityForm({ activity: a }: { activity: Activity }) {
  return (
    <Sheet title="Edit activity" label="Edit" plain>
      {(close) => <ActivityFields activity={a} close={close} />}
    </Sheet>
  );
}
function ActivityFields({ activity: a, close }: { activity: Activity; close: () => void }) {
  const { busy, run, error } = useSave(close);
  return (
    <form className="c-form" onSubmit={submit((f) => run(() => editActivity(f)))}>
      <input type="hidden" name="id" value={a.id} />
      <Field label="What happened"><textarea className="c-area" name="summary" defaultValue={a.summary} required rows={4} /></Field>
      <Field label="When it happened (Eastern)"><input className="c-input" type="datetime-local" name="when" defaultValue={nyLocal(a.occurred_at)} required /></Field>
      <Foot busy={busy} error={error}>
        <RemoveButton what="this activity" action={() => remove("activities", a.id)} done={close} />
      </Foot>
    </form>
  );
}

export function NextStepForm({ company, value }: { company: string; value: string | null }) {
  return (
    <Sheet title="Next step" label={value ? "Change" : "Set"} plain>
      {(close) => <NextStepFields company={company} value={value} close={close} />}
    </Sheet>
  );
}
function NextStepFields({ company, value, close }: { company: string; value: string | null; close: () => void }) {
  const { busy, run, error } = useSave(close);
  return (
    <form className="c-form" onSubmit={submit((f) => run(() => setNextStep(f)))}>
      <input type="hidden" name="company" value={company} />
      <Field label="What's next (leave empty to clear it)"><textarea className="c-area" name="next_step" defaultValue={value ?? ""} maxLength={500} /></Field>
      <DuePicker />
      <p className="c-muted">Pick a date and it also becomes a task on Today.</p>
      <Foot busy={busy} error={error} />
    </form>
  );
}

export function TaskForm({ company }: { company?: string }) {
  return (
    <Sheet title="Add a task" label="Add" plain>
      {(close) => <TaskFields company={company} close={close} />}
    </Sheet>
  );
}
function TaskFields({ company, close }: { company?: string; close: () => void }) {
  const { busy, run, error } = useSave(close);
  return (
    <form className="c-form" onSubmit={submit((f) => run(() => addTask(f)))}>
      {company ? <input type="hidden" name="company" value={company} /> : null}
      <Text label="What needs doing" name="title" required />
      <DuePicker />
      <Foot busy={busy} error={error} label="Add task" />
    </form>
  );
}

export function TaskRow({ id, title, dueOn, today, company, canWrite }: {
  id: string; title: string; dueOn: string | null; today: string; company?: { slug: string; name: string } | null; canWrite: boolean;
}) {
  const [done, setDone] = useState(false);
  const { busy, run, error } = useSave();
  return (
    <li className="c-task" data-done={done || undefined}>
      <label>
        <span className="c-sr">Done: {title}</span>
        <input type="checkbox" checked={done} disabled={busy || !canWrite} onChange={(e) => {
          const next = e.target.checked;
          setDone(next);
          run(async () => { const r = await setTaskDone(id, next); if (r.error) setDone(!next); return r; });
        }} />
      </label>
      <div>
        {title}
        {company ? <><br /><Link className="c-link" href={`/crm/companies/${company.slug}`}>{company.name}</Link></> : null}
        {error ? <p className="c-late" role="alert">{error}</p> : null}
      </div>
      {dueOn ? <span className={`c-side ${dueOn < today ? "c-late" : "c-muted"}`}>{due(dueOn, today)}</span> : null}
    </li>
  );
}

export function StagePicker({ company, stage, canWrite }: { company: string; stage: Stage; canWrite: boolean }) {
  const { busy, run, error } = useSave();
  return (
    <span>
      <select className="c-select" aria-label="Stage" value={stage} disabled={busy || !canWrite} onChange={(e) => { const next = e.target.value as Stage; run(() => setStage(company, next)); }}>
        {keys(STAGES).map((s) => <option key={s} value={s}>{STAGES[s]}</option>)}
      </select>
      {error ? <span role="alert" className="c-late"> {error}</span> : null}
    </span>
  );
}
