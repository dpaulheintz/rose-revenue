"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import type { Result } from "./actions";
import { db, getUser } from "./session";

const ADMIN_ONLY = "Only an admin can manage keys. Sign in again if that's you.";

/** Makes a key and returns it once. The database only gets its fingerprint. */
export async function makeKey(): Promise<Result & { key?: string }> {
  if (!(await getUser())?.isAdmin) return { error: ADMIN_ONLY };
  const key = `rrcrm_${randomBytes(32).toString("base64url")}`;
  const { error } = await (await db()).from("agent_keys").insert({ name: "Grok Bot", hint: key.slice(-4), key_hash: createHash("sha256").update(key).digest("hex") });
  if (error) {
    console.error("crm: key not saved", error.code);
    return { error: "The key didn't save. Try again." };
  }
  revalidatePath("/crm/bot");
  return { key };
}

export async function switchOffKey(id: string): Promise<Result> {
  if (!(await getUser())?.isAdmin) return { error: ADMIN_ONLY };
  const { data, error } = await (await db()).from("agent_keys").update({ revoked_at: new Date().toISOString() }).eq("id", id).select("id");
  if (error || !data.length) return { error: "That didn't work. Refresh the page and try again." };
  revalidatePath("/crm/bot");
  return {};
}
