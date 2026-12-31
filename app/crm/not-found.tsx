import Link from "next/link";

export default function CrmNotFound() {
  return (
    <main id="main" className="c-door">
      <div className="c-form">
        <h1 className="c-h1">Nothing here</h1>
        <p>That record was deleted or the address is wrong.</p>
        <Link className="c-btn" data-main href="/crm/companies">All companies</Link>
      </div>
    </main>
  );
}
