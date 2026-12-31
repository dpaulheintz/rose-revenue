import { getUser } from "@/src/crm/lib/session";
import { ExpiredLink, NewPasswordForm } from "@/src/crm/ui/auth";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: PageProps<"/crm/reset-password">) {
  const { token_hash } = await searchParams;
  const token = typeof token_hash === "string" ? token_hash : "";
  return <main id="main" className="c-door">{token || (await getUser()) ? <NewPasswordForm token={token} /> : <ExpiredLink />}</main>;
}
