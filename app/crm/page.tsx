import Link from "next/link";
import type { ReactNode } from "react";
import { ago, due, KINDS, nyLocal, type Company } from "@/src/crm/lib/format";
import { getToday } from "@/src/crm/lib/queries";
import { requireUser } from "@/src/crm/lib/session";
import { TaskForm, TaskRow } from "@/src/crm/ui/forms";
import { StageDot } from "@/src/crm/ui/parts";
import { Shell } from "@/src/crm/ui/Shell";

export const metadata = { title: "Today" };

type Row = Pick<Company, "id" | "slug" | "name" | "industry" | "stage" | "last_touch_date" | "next_step">;

function Panel({ title, count, more, children }: { title: string; count?: number; more?: ReactNode; children: ReactNode }) {
  return (
    <section className="c-panel">
      <header><h2 className="c-h2">{title}{count ? <span className="c-muted">{count}</span> : null}</h2>{more}</header>
      {children}
    </section>
  );
}

function Companies({ rows, today }: { rows: Row[]; today: string }) {
  return (
    <ul className="c-rows">
      {rows.map((r) => (
        <li key={r.id}>
          <Link className="c-row" href={`/crm/companies/${r.slug}`} prefetch={false}>
            <b>{r.name}</b>
            <span className="c-side c-muted">{r.last_touch_date ? ago(r.last_touch_date, today) : <StageDot stage={r.stage} />}</span>
            <span className="c-under">{r.next_step ?? r.industry}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export default async function TodayPage() {
  const user = await requireUser();
  const d = await getToday();
  const dated = [...d.now, ...d.soon];
  const tasks = [...dated, ...d.undated];
  const SHOW = 8;
  return (
    <Shell user={user} here="/crm">
      <div className="c-top">
        <h1 className="c-h1">{new Date(`${d.today}T12:00:00Z`).toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "long", day: "numeric" })}</h1>
      </div>
      <div className="c-today">
        <div>
          <Panel title="To do" count={d.now.length} more={user.canWrite ? <TaskForm /> : null}>
            {tasks.length ? (
              <ul className="c-rows">
                {tasks.map((t) => <TaskRow key={t.id} id={t.id} title={t.title} dueOn={t.due_on} today={d.today} company={t.company} canWrite={user.canWrite} />)}
              </ul>
            ) : <p className="c-empty">Nothing due this week. Give a company a next step with a date and it shows up here.</p>}
          </Panel>
          {d.moving.length ? <Panel title="They answered. Your move." count={d.moving.length}><Companies rows={d.moving} today={d.today} /></Panel> : null}
        </div>
        <div>
          {d.quiet.length ? (
            <Panel title="Gone quiet for two weeks" count={d.quiet.length} more={d.quiet.length > SHOW ? <Link className="c-btn" data-plain href="/crm/companies?stage=contacted&sort=oldest">See all</Link> : null}>
              <Companies rows={d.quiet.slice(0, SHOW)} today={d.today} />
            </Panel>
          ) : null}
          {d.start.length ? (
            <Panel title="Leads worth starting" count={d.start.length} more={d.start.length > SHOW ? <Link className="c-btn" data-plain href="/crm/companies?stage=lead">See all</Link> : null}>
              <Companies rows={d.start.slice(0, SHOW)} today={d.today} />
            </Panel>
          ) : null}
          {d.recent.length ? (
            <Panel title="Just logged">
              <ul className="c-rows">
                {d.recent.map((a) => (
                  <li key={a.id}>
                    <Link className="c-row" href={`/crm/companies/${a.company.slug}`} prefetch={false}>
                      <b>{a.company.name}</b>
                      <span className="c-side c-muted">{KINDS[a.kind]}, {due(nyLocal(a.occurred_at).slice(0, 10), d.today) === "Today" ? "today" : ago(nyLocal(a.occurred_at).slice(0, 10), d.today)}</span>
                      <span className="c-under">{a.summary.slice(0, 140)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>
    </Shell>
  );
}
