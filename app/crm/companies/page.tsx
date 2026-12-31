import { nyToday, STAGES, type Stage } from "@/src/crm/lib/format";
import { getCompanies } from "@/src/crm/lib/queries";
import { requireUser } from "@/src/crm/lib/session";
import { CompanyList } from "@/src/crm/ui/CompanyList";
import { CompanyForm } from "@/src/crm/ui/forms";
import { Shell } from "@/src/crm/ui/Shell";

export const metadata = { title: "Companies" };

export default async function CompaniesPage({ searchParams }: PageProps<"/crm/companies">) {
  const user = await requireUser();
  const [{ stage, sort }, rows] = await Promise.all([searchParams, getCompanies()]);
  return (
    <Shell user={user} here="/crm/companies">
      <div className="c-top"><h1 className="c-h1">Companies</h1>{user.canWrite ? <CompanyForm /> : null}</div>
      <CompanyList
        rows={rows}
        today={nyToday()}
        stage={typeof stage === "string" && Object.hasOwn(STAGES, stage) ? (stage as Stage) : undefined}
        sort={sort === "oldest" || sort === "newest" ? sort : undefined}
      />
    </Shell>
  );
}
