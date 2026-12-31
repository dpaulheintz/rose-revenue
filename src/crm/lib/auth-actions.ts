"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connected } from "./env";
import { db, getUser } from "./session";

export type FormResult = { error?: string; sent?: boolean } | undefined;
const text = (f: FormData, k: string) => (typeof f.get(k) === "string" ? (f.get(k) as string) : "");
const NOT_CONNECTED = "The CRM isn't connected to its database yet.";

export async function login(_: FormResult, form: FormData): Promise<FormResult> {
  if (!connected) return { error: NOT_CONNECTED };
  const sb = await db();
  const { error } = await sb.auth.signInWithPassword({ email: text(form, "email").trim(), password: text(form, "password") });
  if (error) {
    if (error.status === 429) return { error: "Too many tries. Wait a few minutes, then try again." };
    if (error.status && error.status < 500) return { error: "That email and password don't match." };
    return { error: "Couldn't reach the login service. Try again in a minute." };
  }
  const { data: me } = await sb.from("profiles").select("is_active").maybeSingle();
  if (!me?.is_active) {
    await sb.auth.signOut();
    return { error: "That account isn't switched on for the CRM yet." };
  }
  const next = text(form, "next");
  redirect(/^\/crm(\/[\w-]+)*$/.test(next) ? next : "/crm");
}

export async function logout() {
  const sb = await db();
  await sb.auth.signOut({ scope: "local" });
  redirect("/crm/login");
}

export async function sendReset(_: FormResult, form: FormData): Promise<FormResult> {
  if (!connected) return { error: NOT_CONNECTED };
  const email = text(form, "email").trim();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Enter your email address." };
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "rose-revenue.com";
  const sb = await db();
  // Supabase only accepts addresses on its approved list, so a faked host goes nowhere.
  const { error } = await sb.auth.resetPasswordForEmail(email, {
    redirectTo: `${host.startsWith("localhost") ? "http" : "https"}://${host}/crm/reset-password`,
  });
  if (error?.status === 429) return { error: "A link was sent moments ago. Check your inbox and spam, or wait and try again." };
  if (error) {
    console.error("crm: reset email failed", error.code, error.status);
    if (!error.status || error.status >= 500) return { error: "The email didn't go out. Try again in a minute." };
  }
  // Same answer whether or not the account exists.
  return { sent: true };
}

export async function setPassword(_: FormResult, form: FormData): Promise<FormResult> {
  if (!connected) return { error: NOT_CONNECTED };
  const password = text(form, "password"), token = text(form, "token_hash");
  if (password.length < 10) return { error: "Use at least 10 characters." };
  if (password !== text(form, "again")) return { error: "The two passwords don't match." };
  const sb = await db();
  // The link is used here, on submit, so an email scanner opening it can't spend it.
  // On a second try the first one has already signed them in.
  if (token) {
    const { error } = await sb.auth.verifyOtp({ type: "recovery", token_hash: token });
    if (error && !(await sb.auth.getUser()).data.user) return { error: "expired" };
  } else if (!(await getUser())) return { error: "expired" };
  const { error } = await sb.auth.updateUser({ password });
  if (error) return { error: error.code === "same_password" ? "That's already your password. Pick a new one." : error.code === "weak_password" ? "That password is too easy to guess. Try a longer one." : "The password didn't save. Try again." };
  await sb.auth.signOut({ scope: "others" });
  redirect("/crm");
}
