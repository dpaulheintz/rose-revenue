import { notFound } from "next/navigation";
import { ago, nyLocal, showDay } from "@/src/crm/lib/format";
import { db, requireUser } from "@/src/crm/lib/session";
import { NewKey, SwitchOff } from "@/src/crm/ui/BotKeys";
import { Shell } from "@/src/crm/ui/Shell";

export const metadata = { title: "Grok Bot" };
const day = (t: string) => nyLocal(t).slice(0, 10);

export default async function BotPage() {
  const user = await requireUser();
  if (!user.isAdmin) notFound();
  const { data, error } = await (await db()).from("agent_keys").select("id, hint, created_at, last_used_at, revoked_at").order("created_at", { ascending: false });
  if (error) throw new Error("The CRM couldn't load its keys.");
  const live = data.filter((k) => !k.revoked_at);
  return (
    <Shell user={user} here="/crm/bot">
      <div className="c-top"><h1 className="c-h1">Grok Bot</h1></div>
      <div className="c-today">
        <div>
          <section className="c-panel">
            <header><h2 className="c-h2">Connect</h2></header>
            <div className="c-pad"><NewKey first={!live.length} /></div>
          </section>
          <section className="c-panel">
            <header><h2 className="c-h2">Working keys</h2></header>
            {live.length ? (
              <ul className="c-rows">
                {live.map((k) => (
                  <li key={k.id} className="c-row" style={{ alignItems: "center" }}>
                    <b>Ends in {k.hint}</b>
                    <span className="c-side"><SwitchOff id={k.id} /></span>
                    <span className="c-under">Made {showDay(day(k.created_at))}. {k.last_used_at ? `Last used ${ago(day(k.last_used_at))}.` : "Not used yet."}</span>
                  </li>
                ))}
              </ul>
            ) : <p className="c-empty">None yet.</p>}
          </section>
        </div>
        <section className="c-panel">
          <header><h2 className="c-h2">What it can do</h2></header>
          <div className="c-pad c-form">
            <p>Everything with your records: look up, add, edit, log, delete, restore and erase for good.</p>
            <p>It can&apos;t add users, make keys or send email. Every change it makes is recorded, and an erased record&apos;s contents are kept in that record.</p>
            <p><a className="c-link" href="/api/agent/docs" target="_blank">Read its instructions</a></p>
          </div>
        </section>
      </div>
    </Shell>
  );
}
