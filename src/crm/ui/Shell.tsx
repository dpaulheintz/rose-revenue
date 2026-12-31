import Link from "next/link";
import type { ReactNode } from "react";
import { logout } from "../lib/auth-actions";
import type { CrmUser } from "../lib/session";
import { QuickLog } from "./QuickLog";

const PAGES = [["/crm", "Today"], ["/crm/companies", "Companies"]] as const;

export function Shell({ user, here, children }: { user: CrmUser; here: string; children: ReactNode }) {
  return (
    <>
      <div className="c-bar">
        <div>
          <Link href="/crm" className="c-brand">Rose<span> <i>Revenue</i></span></Link>
          <nav className="c-nav" aria-label="CRM">
            {PAGES.map(([href, label]) => <Link key={href} href={href} aria-current={here === href ? "page" : undefined}>{label}</Link>)}
          </nav>
          {user.canWrite ? <QuickLog label="Log" /> : null}
          <form action={logout}><button className="c-btn" data-plain>Sign out</button></form>
        </div>
      </div>
      <main id="main" className="c-main">
        {children}
        {user.isAdmin && here !== "/crm/bot" ? <p style={{ marginTop: 28 }}><Link className="c-link" href="/crm/bot">Grok Bot access</Link></p> : null}
      </main>
    </>
  );
}
