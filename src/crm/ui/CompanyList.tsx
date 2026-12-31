"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { ago, keys, place, showDay, STAGES, type Company, type Stage } from "../lib/format";
import { StageDot } from "./parts";

type Row = Pick<Company, "id" | "slug" | "name" | "industry" | "stage" | "warmth" | "last_touch_date" | "next_step" | "tags" | "website" | "city" | "state" | "owner_name" | "company_type">;
type Sort = "name" | "oldest" | "newest";

export function CompanyList({ rows, today, stage: first, sort: firstSort }: { rows: Row[]; today: string; stage?: Stage; sort?: Sort }) {
  const [q, setQ] = useState("");
  const [stage, setStage] = useState<Stage | "">(first ?? "");
  const [tag, setTag] = useState("");
  const [sort, setSort] = useState<Sort>(firstSort ?? "name");
  const words = useDeferredValue(q).toLowerCase().split(/\s+/).filter(Boolean);
  const tags = [...new Set(rows.flatMap((r) => r.tags))].sort();
  const shown = rows.filter((r) => {
    if ((stage && r.stage !== stage) || (tag && !r.tags.includes(tag))) return false;
    const hay = [r.name, r.industry, r.owner_name, r.website, r.city, r.company_type, r.next_step, ...r.tags].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  // Never touched goes last either way.
  if (sort !== "name") {
    shown.sort((a, b) => {
      if (!a.last_touch_date || !b.last_touch_date) return Number(!a.last_touch_date) - Number(!b.last_touch_date);
      return sort === "oldest" ? a.last_touch_date.localeCompare(b.last_touch_date) : b.last_touch_date.localeCompare(a.last_touch_date);
    });
  }
  return (
    <>
      <div className="c-filters">
        <input className="c-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Filter by name, owner, trade, city…" aria-label="Filter companies" />
        <select className="c-select" value={stage} onChange={(e) => setStage(e.target.value as Stage | "")} aria-label="Stage">
          <option value="">All stages</option>
          {keys(STAGES).map((s) => <option key={s} value={s}>{STAGES[s]} ({rows.filter((r) => r.stage === s).length})</option>)}
        </select>
        <select className="c-select" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Tag">
          <option value="">All tags</option>
          {tags.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select className="c-select" value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="name">A to Z</option>
          <option value="oldest">Longest since touch</option>
          <option value="newest">Latest touch</option>
        </select>
      </div>
      <p className="c-muted" role="status" style={{ marginBottom: 10 }}>{shown.length === rows.length ? `${rows.length} companies` : `${shown.length} of ${rows.length} companies`}</p>
      <div className="c-panel">
        {shown.length ? (
          <>
            <table className="c-table">
              <thead><tr><th>Company</th><th>Stage</th><th>Where</th><th>Last touch</th><th>Next step</th></tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r.id}>
                    <td style={{ width: "30%" }}><Link href={`/crm/companies/${r.slug}`} prefetch={false}>{r.name}</Link><div className="c-muted">{r.industry}</div></td>
                    <td><StageDot stage={r.stage} /></td>
                    <td className="c-muted">{place(r)}</td>
                    <td className="c-muted" style={{ whiteSpace: "nowrap" }}>{r.last_touch_date ? <span title={ago(r.last_touch_date, today)}>{showDay(r.last_touch_date, today)}</span> : "Never"}</td>
                    <td style={{ width: "32%" }}><span className="c-clip">{r.next_step}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="c-rows c-phone-only">
              {shown.map((r) => (
                <li key={r.id}>
                  <Link className="c-row" href={`/crm/companies/${r.slug}`} prefetch={false}>
                    <b>{r.name}</b>
                    <span className="c-side"><StageDot stage={r.stage} /></span>
                    <span className="c-under">{[r.last_touch_date ? `Touched ${ago(r.last_touch_date, today)}` : "Never touched", r.next_step].filter(Boolean).join(". ")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="c-empty">Nothing matches. Try fewer words or another stage.</p>}
      </div>
    </>
  );
}
