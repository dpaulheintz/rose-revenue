import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "./database.types";
import { connected, cookieOptions, SUPABASE_KEY, SUPABASE_URL } from "./env";

/** A database connection that acts as whoever is signed in, so the database's own rules apply. */
export async function db() {
  const jar = await cookies();
  return createServerClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {
          // Pages can't set cookies while rendering. proxy.ts has already refreshed them.
        }
      },
    },
  });
}

/** The signed-in person, or null. Asks Supabase each time, so a disabled account stops working at once. */
export const getUser = cache(async () => {
  if (!connected) return null;
  const sb = await db();
  const { data } = await sb.auth.getUser();
  if (!data.user) return null;
  const { data: me } = await sb.from("profiles").select("id, display_name, role, is_active").eq("id", data.user.id).maybeSingle();
  if (!me?.is_active) return null;
  return { id: me.id, name: me.display_name, role: me.role, canWrite: me.role !== "viewer", isAdmin: me.role === "admin" };
});

export type CrmUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

/** Every CRM page starts with this. */
export async function requireUser(): Promise<CrmUser> {
  return (await getUser()) ?? redirect("/crm/login");
}
