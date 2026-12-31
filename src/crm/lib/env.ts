// Only server code reads these. Nothing in the CRM needs a key in the browser.
export const SUPABASE_URL = process.env.SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";
export const connected = Boolean(SUPABASE_URL && SUPABASE_KEY);

export const cookieOptions = {
  name: "rr-crm",
  path: "/crm",
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};
