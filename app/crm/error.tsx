"use client";

export default function CrmError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main id="main" className="c-door">
      <div className="c-form">
        <h1 className="c-h1">That page didn&rsquo;t load</h1>
        <p>The CRM couldn&rsquo;t reach its data. Nothing you saved is lost.</p>
        <button className="c-btn" data-main onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
