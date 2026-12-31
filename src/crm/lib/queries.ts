import "server-only";
import { addDays, nyToday } from "./format";
import { db, requireUser } from "./session";

// Every read checks the user first and leaves out deleted rows.

function need<T>(r: { data: T | null; error: { code: string; message: string } | null }): T {
  if (r.error || r.data === null) {
    console.error("crm: read failed", r.error?.code, r.error?.message);
    throw new Error("The CRM couldn't load its data.");
  }
  return r.data;
}

const CARD = "id, slug, name, industry, stage, warmth, last_touch_date, last_touch_channel, next_step, tags";
const TASK = "id, title, due_on, company:companies!tasks_company_id_fkey(slug, name, deleted_at)";

export async function getToday() {
  await requireUser();
  const sb = await db(), today = nyToday();
  const [tasks, companies, recent] = await Promise.all([
    sb.from("tasks").select(`${TASK}, company_id`).is("completed_at", null).is("deleted_at", null).order("due_on", { nullsFirst: false }).order("created_at").limit(300).then(need),
    sb.from("companies").select(CARD).is("deleted_at", null).in("stage", ["lead", "contacted", "replied", "meeting", "proposal"]).order("last_touch_date", { nullsFirst: true }).order("name").then(need),
    sb.from("activities").select("id, kind, summary, occurred_at, company:companies!inner(slug, name)").is("deleted_at", null).neq("via", "seed").is("companies.deleted_at", null).order("occurred_at", { ascending: false }).limit(6).then(need),
  ]);
  const open = tasks.filter((t) => !t.company?.deleted_at);
  // A company with a dated task already has a plan; don't nag about it twice.
  const planned = new Set(open.filter((t) => t.due_on).map((t) => t.company_id));
  const free = companies.filter((c) => !planned.has(c.id));
  const quiet = free.filter((c) => c.stage === "contacted" && c.last_touch_date && c.last_touch_date <= addDays(today, -14));
  return {
    today,
    now: open.filter((t) => t.due_on && t.due_on <= today),
    soon: open.filter((t) => t.due_on && t.due_on > today && t.due_on <= addDays(today, 7)),
    undated: open.filter((t) => !t.due_on),
    moving: free.filter((c) => c.stage === "replied" || c.stage === "meeting" || c.stage === "proposal"),
    quiet,
    start: free.filter((c) => c.stage === "lead" && (c.tags.includes("priority") || c.warmth !== "cold")),
    recent,
  };
}

export async function getCompanies() {
  await requireUser();
  return need(await (await db()).from("companies").select(`${CARD}, website, city, state, owner_name, company_type`).is("deleted_at", null).order("name"));
}

export async function getCompany(slug: string) {
  await requireUser();
  const sb = await db();
  const { data: company, error } = await sb.from("companies").select("*").eq("slug", slug).is("deleted_at", null).maybeSingle();
  if (error) need({ data: null, error });
  if (!company) return null;
  const [contacts, activities, tasks, people] = await Promise.all([
    sb.from("contacts").select("*").eq("company_id", company.id).is("deleted_at", null).order("is_decision_maker", { ascending: false }).order("full_name").then(need),
    sb.from("activities").select("*").eq("company_id", company.id).is("deleted_at", null).order("occurred_at", { ascending: false }).limit(200).then(need),
    sb.from("tasks").select("*").eq("company_id", company.id).is("deleted_at", null).is("completed_at", null).order("due_on", { nullsFirst: false }).then(need),
    sb.from("profiles").select("id, display_name").then(need),
  ]);
  return { company, contacts, activities, tasks, people: Object.fromEntries(people.map((p) => [p.id, p.display_name])) };
}
