import Px from "./Px";

const WINDOWS = ["Customers", "Invoicing", "Scheduling", "Job board", "Reports", "Email", "Team chat", "Forms", "Files", "Signatures", "Website", "Timesheets"];
const TOASTS = ["Password expired", "3 unread", "Sync failed", "Update now", "New message", "Log in again", "Trial ending", "File not found", "Overdue", "2 unread"];

/** A different little screen for each app, so they read as twelve different products. */
function Guts({ i }: { i: number }) {
  if (i % 4 === 0) return <><i style={{ width: "86%" }} /><i style={{ width: "62%" }} /><i style={{ width: "74%" }} /></>;
  if (i % 4 === 1) return <span className="n3-w-table">{Array.from({ length: 6 }, (_, k) => <i key={k} />)}</span>;
  if (i % 4 === 2) return <span className="n3-w-cal">{Array.from({ length: 12 }, (_, k) => <i key={k} data-on={(k * 5 + i) % 7 < 2} />)}</span>;
  return <span className="n3-w-bars">{[50, 85, 35, 65, 95].map((h) => <i key={h} style={{ height: `${h}%` }} />)}</span>;
}

/** Scenes 2 and 3 share one stage, because the same twelve windows do both. */
export default function Night() {
  return (
    <section data-s="night" className="n3-night">
      <div data-night-stage className="n3-stage">
        <h2 data-night-head className="n3-h2 n3-night-head">9:40 pm. Still doing paperwork.</h2>
        <div className="n3-wins" aria-hidden="true" data-keep-style>
          {WINDOWS.map((name, i) => (
            <div key={name} data-win className="n3-win" data-hue={i % 5}>
              <p><span>{name}</span><b data-badge>{(i * 7) % 23 + 2}</b></p>
              <div className="n3-guts"><Guts i={i} /></div>
            </div>
          ))}
          {TOASTS.map((t, i) => <span key={i} data-toast className="n3-toast">{t}</span>)}
        </div>
        <div className="n3-pull">
          <h2 data-pull-head className="n3-h2 n3-pull-head"><span>Twelve logins.</span> <span data-pull-one>Now one.</span></h2>
          <div data-app className="n3-app" aria-hidden="true">
            <p data-app-row className="n3-app-top"><span>Today</span><Px name="sun" size={3} /></p>
            <p data-app-row className="n3-app-job"><time>9:00</time><span>Dana Whitfield<small>Water heater</small></span></p>
            <p data-app-row className="n3-app-row"><time>11:30</time><span>Marcus Bell<small>Leaky shower</small></span></p>
            <p data-app-row className="n3-app-row"><time>2:00</time><span>Joan Pike<small>New faucet</small></span></p>
            <p data-app-row className="n3-app-money"><span>Paid today</span><b>$2,310</b></p>
          </div>
        </div>
      </div>
    </section>
  );
}
