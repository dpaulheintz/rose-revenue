import { redirect } from "next/navigation";
import { connected } from "@/src/crm/lib/env";
import { getUser } from "@/src/crm/lib/session";
import { LoginForm } from "@/src/crm/ui/auth";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: PageProps<"/crm/login">) {
  const { next } = await searchParams;
  if (await getUser()) redirect("/crm");
  return (
    <main id="main" className="c-door">
      {connected ? null : <p className="c-error">The CRM isn&rsquo;t connected to its database yet. Two settings are missing in Vercel.</p>}
      <LoginForm next={typeof next === "string" ? next : undefined} />
    </main>
  );
}
