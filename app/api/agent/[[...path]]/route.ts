import type { NextRequest } from "next/server";
import { agentDocs } from "@/src/crm/lib/agent-docs";
import { connected, SUPABASE_KEY, SUPABASE_URL } from "@/src/crm/lib/env";

/**
 * Grok Bot's API. This only turns web addresses into one database call:
 * public.agent_api checks the key and does the work as the bot's own user.
 * The rules live in supabase/migrations/*_agent_api.sql.
 */
type Args = Record<string, unknown>;
const MAX_BODY = 100_000;
const RECORDS = ["companies", "contacts", "activities", "tasks"];
const headers = { "Cache-Control": "no-store" };
const say = (status: number, error: string) => Response.json({ error }, { status, headers });

function find(method: string, path: string[], query: Args, body: Args): [string, Args] | null {
  const [kind, id, more] = path, n = path.length;
  if (method === "GET") {
    if (n === 0) return ["me", {}];
    if (n === 1 && ["me", "today", "deleted", "history"].includes(kind)) return [kind, kind === "me" ? {} : query];
    if (n === 1 && (kind === "companies" || kind === "tasks")) return [`${kind}.list`, query];
    if (n === 2 && kind === "companies") return ["companies.get", { company: id }];
    return null;
  }
  if (!RECORDS.includes(kind)) return null;
  if (method === "POST") {
    if (n === 1 && kind !== "contacts") return [`${kind}.create`, body];
    if (n === 3 && kind === "companies" && more === "contacts") return ["contacts.create", { ...body, company: id }];
    if (n === 3 && more === "restore") return ["restore", { table: kind, id }];
  }
  if (n !== 2) return null;
  if (method === "PATCH") return [`${kind}.update`, { ...body, [kind === "companies" ? "company" : "id"]: id }];
  if (method === "DELETE") return ["delete", { ...query, table: kind, id }];
  return null;
}

async function handle(request: NextRequest, ctx: RouteContext<"/api/agent/[[...path]]">) {
  const { path = [] } = await ctx.params;
  if (request.method === "GET" && path.length === 1 && path[0] === "docs") {
    return new Response(agentDocs(`${request.nextUrl.origin}/api/agent`), { headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" } });
  }
  const key = /^Bearer\s+(\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1] ?? request.headers.get("x-api-key")?.trim();
  if (!key || key.length > 200) return Response.json({ error: "Send your key as: Authorization: Bearer YOUR_KEY" }, { status: 401, headers: { ...headers, "WWW-Authenticate": "Bearer" } });
  if (!connected) return say(503, "The CRM isn't connected to its database.");

  let body: Args = {};
  if (request.method === "POST" || request.method === "PATCH") {
    const raw = await request.text();
    if (raw.length > MAX_BODY) return say(413, "That's too much in one request.");
    try {
      const parsed: unknown = raw.trim() ? JSON.parse(raw) : {};
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw 0;
      body = parsed as Args;
    } catch {
      return say(400, "The body should be a JSON object.");
    }
  }
  const call = find(request.method, path, Object.fromEntries(request.nextUrl.searchParams), body);
  if (!call) return say(404, "No such address. See /api/agent/docs");

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/agent_api`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ p_key: key, p_action: call[0], p_args: call[1], p_idempotency: request.method === "GET" ? null : request.headers.get("idempotency-key") }),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    const answer = (await res.json().catch(() => null)) as { status?: number; body?: unknown } | null;
    if (!res.ok || !answer?.status) {
      console.error("agent: database refused the call", res.status);
      return say(502, "The database didn't answer properly. Try again.");
    }
    return Response.json(answer.body, {
      status: answer.status,
      headers: { ...headers, ...(answer.status === 429 ? { "Retry-After": "60" } : {}), ...(answer.status === 401 ? { "WWW-Authenticate": "Bearer" } : {}) },
    });
  } catch {
    console.error("agent: could not reach the database");
    return say(504, "Couldn't reach the database. Try again.");
  }
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
