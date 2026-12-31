import { notFound } from "next/navigation";
import { ago, KINDS, nyLocal, nyToday, phones, place, showDay, siteHref, WARMTHS } from "@/src/crm/lib/format";
import { getCompany } from "@/src/crm/lib/queries";
import { requireUser } from "@/src/crm/lib/session";
import { ActivityForm, CompanyForm, ContactForm, NextStepForm, StagePicker, TaskForm, TaskRow } from "@/src/crm/ui/forms";
import { EmailBadge } from "@/src/crm/ui/parts";
import { QuickLog } from "@/src/crm/ui/QuickLog";
import { Shell } from "@/src/crm/ui/Shell";

export const metadata = { title: "Company" };

const FROM: Record<string, string> = { api: "Grok Bot", seed: "Starting data", import: "Import", form: "Website form" };

export default async function CompanyPage({ params }: PageProps<"/crm/companies/[slug]">) {
  const user = await requireUser();
  const found = await getCompany((await params).slug);
  if (!found) notFound();
  const { company: c, contacts, activities, tasks, people } = found;
  const today = nyToday(), who = contacts.map(({ id, full_name }) => ({ id, full_name }));
  const names = Object.fromEntries(who.map((p) => [p.id, p.full_name]));
  const facts: [string, string | null][] = [
    ["Owner", c.owner_name], ["Type", c.company_type], ["Size", c.size_notes], ["Address", c.address], ["Source", c.source],
  ];
  return (
    <Shell user={user} here="/crm/companies">
      <div className="c-top">
        <div style={{ minWidth: 0 }}>
          <h1 className="c-h1">{c.name}</h1>
          <div className="c-facts">
            {c.industry ? <span>{c.industry}</span> : null}
            {place(c) ? <span>{place(c)}</span> : null}
            {c.website ? <a className="c-link" href={siteHref(c.website)} target="_blank" rel="noopener noreferrer">{c.website}</a> : null}
            <span>{WARMTHS[c.warmth]}</span>
            <span>{c.last_touch_date ? `Last touch ${showDay(c.last_touch_date, today)}, ${ago(c.last_touch_date, today)}` : "Never touched"}</span>
          </div>
        </div>
        <div className="c-act">
          <StagePicker company={c.id} stage={c.stage} canWrite={user.canWrite} />
          {user.canWrite ? <QuickLog company={c.id} contacts={who} kind="call" label="Log call" main title={`Log for ${c.name}`} /> : null}
          {user.canWrite ? <QuickLog company={c.id} contacts={who} kind="note" label="Note" title={`Note on ${c.name}`} /> : null}
        </div>
      </div>

      <div className="c-co">
        <div>
          <section className="c-panel">
            <header><h2 className="c-h2">Next step</h2>{user.canWrite ? <NextStepForm company={c.id} value={c.next_step} /> : null}</header>
            {c.next_step ? <p className="c-pad c-next">{c.next_step}</p> : <p className="c-empty">Nothing planned.</p>}
          </section>

          <section className="c-panel">
            <header><h2 className="c-h2">Tasks</h2>{user.canWrite ? <TaskForm company={c.id} /> : null}</header>
            {tasks.length ? (
              <ul className="c-rows">{tasks.map((t) => <TaskRow key={t.id} id={t.id} title={t.title} dueOn={t.due_on} today={today} canWrite={user.canWrite} />)}</ul>
            ) : <p className="c-empty">No open tasks.</p>}
          </section>

          <section className="c-panel">
            <header><h2 className="c-h2">History</h2></header>
            {activities.length ? (
              <ul className="c-rows">
                {activities.map((a) => {
                  const day = nyLocal(a.occurred_at).slice(0, 10);
                  const by = FROM[a.via] ?? (a.created_by ? people[a.created_by] : "");
                  return (
                    <li key={a.id} className="c-log">
                      <header>
                        <span>
                          <b>{KINDS[a.kind]}{a.direction === "inbound" ? " from them" : ""}</b> {showDay(day, today)}
                          {a.contact_id && names[a.contact_id] ? `, ${names[a.contact_id]}` : ""}{by ? `. ${by}` : ""}
                        </span>
                        {user.canWrite ? <ActivityForm activity={a} /> : null}
                      </header>
                      <p className="c-text">{a.summary}</p>
                    </li>
                  );
                })}
              </ul>
            ) : <p className="c-empty">No calls, emails or notes yet.</p>}
          </section>
        </div>

        <div>
          <section className="c-panel">
            <header><h2 className="c-h2">People</h2>{user.canWrite ? <ContactForm company={c.id} /> : null}</header>
            {contacts.length ? (
              <ul className="c-rows">
                {contacts.map((p) => (
                  <li key={p.id} className="c-person">
                    <header>
                      <span><b style={{ fontWeight: 500 }}>{p.full_name}</b> {p.is_decision_maker ? <span className="c-tag">decides</span> : null}</span>
                      {user.canWrite ? <ContactForm company={c.id} contact={p} /> : null}
                    </header>
                    {p.role ? <span className="c-muted">{p.role}</span> : null}
                    {phones(p.phone).map((n) => <span key={n.label}>{n.href ? <a className="c-link" href={n.href}>{n.label}</a> : n.label}</span>)}
                    {p.email ? <span><a className="c-link" href={`mailto:${p.email}`}>{p.email}</a> <EmailBadge status={p.email_status} /></span> : null}
                    {p.notes ? <span className="c-muted c-text">{p.notes}</span> : null}
                  </li>
                ))}
              </ul>
            ) : <p className="c-empty">Nobody on file yet.</p>}
          </section>

          <section className="c-panel">
            <header><h2 className="c-h2">About</h2>{user.canWrite ? <CompanyForm company={c} /> : null}</header>
            <div className="c-pad c-form">
              {c.notes ? <p className="c-text">{c.notes}</p> : null}
              <dl className="c-dl">
                {facts.filter(([, v]) => v).map(([k, v]) => <div key={k} style={{ display: "contents" }}><dt>{k}</dt><dd>{v}</dd></div>)}
              </dl>
              {c.tags.length ? <div className="c-chips" style={{ gap: 6 }}>{c.tags.map((t) => <span key={t} className="c-tag">{t}</span>)}</div> : null}
            </div>
          </section>
        </div>
      </div>
    </Shell>
  );
}
