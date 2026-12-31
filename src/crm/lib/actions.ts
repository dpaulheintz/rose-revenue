"use server";

import { revalidatePath } from "next/cache";
import { KINDS, keys, nyToIso, STAGES, WARMTHS, type Direction, type Kind, type Stage, type Warmth } from "./format";
import { db, getUser } from "./session";

export type Result = { error?: string; go?: string; match?: { slug: string; name: string }[] };

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const line = (f: FormData, k: string, max = 300) => {
  const v = f.get(k);
  return typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) || null : null;
};
const block = (f: FormData, k: string, max = 10_000) => {
  const v = f.get(k);
  return typeof v === "string" ? v.replace(/\r\n/g, "\n").trim().slice(0, max) || null : null;
};
const id = (f: FormData, k: string) => {
  const v = f.get(k);
  return typeof v === "string" && UUID.test(v) ? v : null;
};
const oneOf = <T extends string>(v: string | null, all: T[], fallback: T) => (all.includes(v as T) ? (v as T) : fallback);

/** Every action goes through here: check the person first, then report failures in plain words. */
async function change(work: (sb: Awaited<ReturnType<typeof db>>) => Promise<Result | void>): Promise<Result> {
  const me = await getUser();
  if (!me) return { error: "You've been signed out. Sign in again, then retry." };
  if (!me.canWrite) return { error: "Your account can look but not make changes." };
  const result = (await work(await db())) ?? {};
  if (!result.error) revalidatePath("/crm", "layout");
  return result;
}
type DbError = { code: string; message: string } | null;
function failed(error: DbError, rows?: unknown[] | null): Result | undefined {
  if (!error && rows?.length === 0) return { error: "That record is gone. Refresh the page." };
  if (!error) return;
  // 22023 is ours: the message was written for people.
  if (error.code === "22023") return { error: error.message };
  console.error("crm: save failed", error.code, error.message);
  return { error: "That didn't save. Try again." };
}

export async function logActivity(form: FormData): Promise<Result> {
  return change(async (sb) => {
    const company = id(form, "company"), kind = oneOf<Kind>(line(form, "kind"), keys(KINDS), "call"), summary = block(form, "summary");
    if (!company) return { error: "Pick a company first." };
    if (!summary) return { error: "Say what happened, even one word." };
    const when = line(form, "when"), dueOn = line(form, "due");
    const { error } = await sb.rpc("log_activity", {
      p_company: company, p_kind: kind, p_summary: summary,
      p_direction: oneOf<Direction>(line(form, "direction"), ["outbound", "inbound"], "outbound"),
      p_contact: id(form, "contact") ?? undefined,
      p_occurred_at: when && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(when) ? nyToIso(when) : undefined,
      p_next_step: line(form, "next_step") ?? undefined,
      p_due: dueOn && DAY.test(dueOn) ? dueOn : undefined,
    });
    return failed(error);
  });
}

export async function editActivity(form: FormData): Promise<Result> {
  return change(async (sb) => {
    const row = id(form, "id"), summary = block(form, "summary"), when = line(form, "when");
    if (!row || !summary || !when) return { error: "Say what happened and when." };
    const { data, error } = await sb.from("activities").update({ summary, occurred_at: nyToIso(when) }).eq("id", row).select("id");
    return failed(error, data);
  });
}

export async function setStage(company: string, stage: Stage): Promise<Result> {
  return change(async (sb) => {
    if (!UUID.test(company) || !(stage in STAGES)) return { error: "That stage doesn't exist." };
    const { data, error } = await sb.from("companies").update({ stage }).eq("id", company).select("id");
    return failed(error, data);
  });
}

export async function setNextStep(form: FormData): Promise<Result> {
  return change(async (sb) => {
    const company = id(form, "company"), next_step = line(form, "next_step", 500), dueOn = line(form, "due");
    if (!company) return { error: "That record is gone. Refresh the page." };
    let next_step_task_id: string | null = null;
    if (next_step && dueOn && DAY.test(dueOn)) {
      const { data, error } = await sb.from("tasks").insert({ company_id: company, title: next_step, due_on: dueOn }).select("id").single();
      if (error) return failed(error);
      next_step_task_id = data.id;
    }
    const { data, error } = await sb.from("companies").update({ next_step, next_step_task_id }).eq("id", company).select("id");
    return failed(error, data);
  });
}

export async function saveCompany(form: FormData): Promise<Result> {
  return change(async (sb) => {
    const row = id(form, "id"), name = line(form, "name", 200);
    if (!name) return { error: "The company needs a name." };
    const values = {
      name, website: line(form, "website"), industry: line(form, "industry"), company_type: line(form, "company_type"),
      size_notes: line(form, "size_notes", 500), address: line(form, "address"), city: line(form, "city"), state: line(form, "state", 30),
      owner_name: line(form, "owner_name"), source: line(form, "source", 500), notes: block(form, "notes"),
      warmth: oneOf<Warmth>(line(form, "warmth"), keys(WARMTHS), "cold"),
      tags: [...new Set((line(form, "tags", 1000) ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))],
    };
    if (row) {
      const { data, error } = await sb.from("companies").update(values).eq("id", row).select("id");
      return failed(error, data);
    }

    if (form.get("anyway") !== "yes") {
      const domain = values.website?.toLowerCase().replace(/^([a-z]+:\/\/)?(www\.)?/, "").replace(/[/?#: ].*$/, "");
      const same = (q: "name" | "domain", v: string) =>
        sb.from("companies").select("slug, name").is("deleted_at", null).ilike(q, v.replace(/[\\%_]/g, "\\$&")).limit(5);
      const found = (await Promise.all([same("name", name), ...(domain ? [same("domain", domain)] : [])])).flatMap((r) => r.data ?? []);
      const match = [...new Map(found.map((m) => [m.slug, m])).values()];
      if (match.length) return { error: "You may already have this one:", match };
    }

    const base = name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-$/, "") || "company";
    for (const slug of [base, `${base}-${Math.random().toString(36).slice(2, 6)}`]) {
      const { error } = await sb.from("companies").insert({ ...values, slug });
      if (!error) return { go: `/crm/companies/${slug}` };
      if (error.code !== "23505") return failed(error);
    }
    return { error: "That didn't save. Try again." };
  });
}

export async function saveContact(form: FormData): Promise<Result> {
  return change(async (sb) => {
    const row = id(form, "id"), company_id = id(form, "company"), full_name = line(form, "full_name", 200), email = line(form, "email");
    if (!full_name) return { error: "The contact needs a name." };
    if (email && !/^\S+@\S+\.\S+$/.test(email)) return { error: "That email address doesn't look right." };
    const values = {
      full_name, email, role: line(form, "role"), phone: line(form, "phone"), notes: block(form, "notes"),
      email_status: email ? line(form, "email_status") : null, is_decision_maker: form.get("is_decision_maker") === "on",
    };
    if (row) {
      const { data, error } = await sb.from("contacts").update(values).eq("id", row).select("id");
      return failed(error, data);
    }
    if (!company_id) return { error: "That record is gone. Refresh the page." };
    return failed((await sb.from("contacts").insert({ ...values, company_id })).error);
  });
}

export async function addTask(form: FormData): Promise<Result> {
  return change(async (sb) => {
    const title = line(form, "title", 500), dueOn = line(form, "due");
    if (!title) return { error: "Say what needs doing." };
    return failed((await sb.from("tasks").insert({ title, company_id: id(form, "company"), due_on: dueOn && DAY.test(dueOn) ? dueOn : null })).error);
  });
}

export async function setTaskDone(task: string, done: boolean): Promise<Result> {
  return change(async (sb) => {
    if (!UUID.test(task)) return { error: "That task is gone. Refresh the page." };
    const { data, error } = await sb.from("tasks").update({ completed_at: done ? new Date().toISOString() : null }).eq("id", task).select("id");
    return failed(error, data);
  });
}

/** Hides a record. It stays in the database, and an admin can bring it back. */
export async function remove(table: "companies" | "contacts" | "activities" | "tasks", row: string): Promise<Result> {
  return change(async (sb) => {
    if (!["companies", "contacts", "activities", "tasks"].includes(table) || !UUID.test(row)) return { error: "That record is gone. Refresh the page." };
    const { data, error } = await sb.from(table).update({ deleted_at: new Date().toISOString() }).eq("id", row).select("id");
    return failed(error, data) ?? (table === "companies" ? { go: "/crm/companies" } : {});
  });
}

/** For the Log button in the header, fetched only when it's opened. */
export async function companyOptions(): Promise<{ id: string; name: string }[]> {
  if (!(await getUser())) return [];
  const { data } = await (await db()).from("companies").select("id, name").is("deleted_at", null).order("name");
  return data ?? [];
}
