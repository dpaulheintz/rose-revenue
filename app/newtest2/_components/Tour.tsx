import type { ReactNode } from "react";
import Px, { type PxName } from "./Px";

/**
 * One example system, toured by scrolling. Every name, date and number is made up.
 * data-a="kind,start" marks what moves; start counts in stops from when its screen
 * lands. Without motion everything simply sits at its finished place.
 */
const a = (kind: string, start: number) => ({ "data-a": `${kind},${start}` });
const Face = ({ children, tone = 0 }: { children: string; tone?: number }) => <b className="e-face" data-tone={tone}>{children}</b>;
const Chip = ({ children, tone }: { children: ReactNode; tone: string }) => <em className="e-chip" data-tone={tone}>{children}</em>;
const Top = ({ title, note }: { title: string; note: string }) => <div className="e-top"><strong>{title}</strong><span>{note}</span></div>;

const PEOPLE: [string, string, string, string, string, string][] = [
  ["RC", "Ruth C.", "Called today", "$2,400", "Won", "good"],
  ["LN", "Lee N.", "Quote sent Tuesday", "$4,200", "Follow up", "hot"],
  ["PR", "Priya R.", "New this morning", "$1,150", "New", "plain"],
  ["WK", "Walt K.", "Quiet for 3 weeks", "$900", "Check in", "warn"],
  ["JA", "June A.", "Sixth job with you", "$3,600", "Won", "good"],
  ["TB", "Tom B.", "Asked for a quote", "$1,800", "New", "plain"],
];
const Crm = () => (
  <div className="e-split">
    <div className="e-main">
      <Top title="Customers" note="6 open" />
      <ul className="e-rows">
        {PEOPLE.map(([mark, name, last, worth, next, tone], i) => (
          <li key={mark} data-pick={i === 1 || undefined}><Face tone={i % 4}>{mark}</Face><span>{name}<small>{last}</small></span><u>{worth}</u><Chip tone={tone}>{next}</Chip></li>
        ))}
      </ul>
    </div>
    <div className="e-side" data-over {...a("sheet", 0.06)}>
      <p className="e-who"><Face tone={1}>LN</Face><span>Lee N.<small>$4,200 quote</small></span></p>
      <ol className="e-log">
        <li>Called<small>Mon</small></li>
        <li>Quote sent<small>Tue</small></li>
        <li data-new {...a("pop", 0.3)}>Follow-up set<small>Fri</small></li>
      </ol>
      <p className="e-foot"><small>Note</small>Text first. Works nights.</p>
    </div>
  </div>
);

const BARS = [44, 50, 47, 58, 62, 56, 68, 73, 66, 78, 82, 94];
const LAST = [40, 43, 46, 49, 52, 55, 56, 60, 63, 64, 70, 76];
const SELLERS: [string, string, string, number][] = [["MT", "Mia T.", "$31,400", 1], ["OB", "Owen B.", "$28,900", 0.92], ["KW", "Kay W.", "$23,900", 0.76]];
const Sales = () => (
  <div className="e-split">
    <div className="e-main">
      <div className="e-stats">
        <p><small>Sold this month</small><strong>$84,200</strong></p>
        <p><small>Sales</small><strong>61</strong></p>
        <p><small>Average sale</small><strong>$1,380</strong></p>
      </div>
      <div className="e-card e-chart">
        <div>
          {BARS.map((h, i) => <i key={i} style={{ height: `${h}%` }} {...a("gy", -0.16 + i * 0.022)} />)}
          <svg viewBox="0 0 120 100" preserveAspectRatio="none" {...a("in", 0.16)}><polyline points={LAST.map((v, i) => `${i * 10 + 5},${100 - v}`).join(" ")} /></svg>
        </div>
        <p><span data-key="now">This year</span><span data-key="then">Last year</span></p>
      </div>
    </div>
    <div className="e-side">
      <p className="e-side-h">Who sold it</p>
      <ul className="e-sellers">
        {SELLERS.map(([mark, name, sold, w], i) => <li key={mark}><Face tone={i}>{mark}</Face><span>{name}</span><u>{sold}</u><i><b style={{ width: `${w * 100}%` }} {...a("gx", 0.08 + i * 0.07)} /></i></li>)}
      </ul>
      <p className="e-foot"><small>Biggest sale</small><strong>$6,800</strong></p>
    </div>
  </div>
);

const TRACKED: [PxName, string, string, string, string][] = [
  ["wrench", "Van 2 oil change", "Due Friday", "Due soon", "warn"],
  ["shop", "Business license", "Renews in 30 days", "On track", "plain"],
  ["hat", "Safety inspection", "Was due Monday", "Late", "hot"],
  ["house", "Cooler repair", "Part comes Thursday", "Waiting", "plain"],
  ["people", "New hire paperwork", "5 of 5 forms in", "Done", "good"],
  ["list", "Supply order", "Every other week", "On track", "plain"],
];
const Trackers = () => (
  <div className="e-main">
    <Top title="Everything with a due date" note="6 tracked" />
    <ul className="e-rows">
      {TRACKED.map(([icon, name, due, status, tone], i) => (
        <li key={name} {...a("up", -0.24 + i * 0.05)}>
          <b className="e-icon"><Px name={icon} size={22} /></b><span>{name}<small>{due}</small></span>
          {i === 2 ? <span className="e-flip"><i {...a("out", 0.26)}><Chip tone={tone}>{status}</Chip></i><i {...a("pop", 0.3)}><Chip tone="good"><Px name="check" size={12} />Done</Chip></i></span> : <Chip tone={tone}>{status}</Chip>}
        </li>
      ))}
    </ul>
  </div>
);

/** Day, top and height in percent, words, colour. */
const WEEK: [number, number, number, string, string][] = [
  [0, 4, 24, "Crew meeting", "ink"], [0, 48, 30, "Install", "coral"], [1, 18, 24, "Quote visit", "gold"],
  [2, 4, 34, "Install", "coral"], [3, 6, 20, "Team lunch", "ink"], [4, 12, 30, "Big event", "green"], [4, 58, 24, "Payroll", "gold"], [2, 60, 24, "Repair", "green"],
];
const Calendar = () => (
  <div className="e-main">
    <Top title="This week" note="Everyone’s schedule" />
    <div className="e-week">
      {["Mon", "Tue", "Wed", "Thu", "Fri"].map((d) => <span key={d}>{d}</span>)}
      <div>
        {WEEK.map(([day, top, h, what, tone], i) => <i key={i} data-tone={tone} style={{ left: `calc(${day * 20}% + 3px)`, top: `${top}%`, height: `${h}%` }} {...a("drop", -0.2 + i * 0.04)}>{what}</i>)}
        <i data-tone="rose" className="e-moved" {...a("shift", 0.28)}>Tune-up</i>
      </div>
    </div>
  </div>
);

const TODO: [string, string, string, number, number | null][] = [
  ["Order parts for Thursday", "KD", "Today", 1, 0.02],
  ["Send Lee the new quote", "MT", "Today", 0, 0.18],
  ["Photos from the Oak St. job", "JM", "Today", 2, 0.34],
  ["Post the new schedule", "KW", "Tomorrow", 3, null],
  ["Train the new hire", "OB", "Friday", 1, null],
];
const Tasks = () => (
  <div className="e-split">
    <div className="e-main">
      <Top title="Today" note="5 on the list" />
      <ul className="e-rows e-todo">
        {TODO.map(([what, who, due, tone, done]) => (
          <li key={what}>
            <b className="e-tick">{done !== null && <i {...a("pop", done)}><Px name="check" size={16} /></i>}</b>
            <span><span>{what}{done !== null && <i {...a("gx", done + 0.03)} />}</span><small>{due}</small></span><Face tone={tone}>{who}</Face>
          </li>
        ))}
      </ul>
    </div>
    <div className="e-side e-chat">
      <p className="e-side-h">Team chat</p>
      <p {...a("pop", 0.1)}><Face tone={2}>JM</Face><span>Oak St. is done.</span></p>
      <p {...a("pop", 0.24)}><Face tone={1}>KD</Face><span>Send photos?</span></p>
      <p {...a("pop", 0.38)}><Face tone={2}>JM</Face><span>They’re in.</span></p>
      <div className="e-foot e-type">Message the team</div>
    </div>
  </div>
);

const COSTS: [string, string, number, boolean?][] = [["Payroll", "$34,100", 1], ["Materials", "$19,600", 0.575], ["Rent", "$5,200", 0.152], ["Fuel", "$3,000", 0.088, true]];
const Profit = () => (
  <div className="e-main e-pl">
    <div className="e-stats">
      <p data-left><small>Left this month</small><strong>$22,300</strong></p>
      <p><small>Money in</small><strong>$84,200</strong></p>
      <p><small>Money out</small><strong>$61,900</strong></p>
    </div>
    <ul className="e-card e-costs">
      {COSTS.map(([name, sum, w, up], i) => <li key={name}><span>{name}</span><u>{sum}</u><i><b data-up={up} style={{ width: `${w * 100}%` }} {...a("gx", -0.12 + i * 0.07)} /></i></li>)}
    </ul>
    <p className="e-alert" {...a("pop", 0.28)}><b>!</b><span>Fuel is up 18% from last month.</span></p>
  </div>
);

const TILES: [PxName, string, string, string][] = [
  ["people", "CRM", "2", "to call back"], ["chart", "Sales dashboard", "$84,200", "this month"], ["list", "Trackers", "1", "due Friday"],
  ["cal", "Calendar", "3", "jobs today"], ["check", "Team tasks", "2", "left to do"], ["coin", "P&L watch", "$22,300", "left this month"],
];
const Home = () => (
  <div className="e-main">
    <Top title="Good morning." note="Wednesday" />
    <ul className="e-tiles">
      {TILES.map(([icon, name, big, small], i) => <li key={name} data-tile data-n={i}><p><Px name={icon} size={20} />{name}</p><strong>{big}</strong><small>{small}</small></li>)}
    </ul>
  </div>
);

const STOPS: [PxName, string, string, string, ReactNode][] = [
  ["people", "CRM", "CRM", "Every customer, every conversation.", <Crm key="1" />],
  ["chart", "Sales", "Sales dashboard", "What sold, and who sold it.", <Sales key="2" />],
  ["list", "Trackers", "Trackers", "If it has a due date, it’s in here.", <Trackers key="3" />],
  ["cal", "Calendar", "Calendar", "Who’s where, and when.", <Calendar key="4" />],
  ["check", "Tasks", "Team tasks", "Who’s doing what, and what’s done.", <Tasks key="5" />],
  ["coin", "P&L", "P&L watch", "Money in, money out, what’s left.", <Profit key="6" />],
  ["house", "Home", "One login.", "All of it, on one screen.", <Home key="7" />],
];

export default function Tour() {
  return (
    <section id="work" className="n2-tour" data-tour aria-labelledby="n2-tour-h">
      <div className="n2-stage" data-stage data-glow="0,0.8,0.5,0.24,0.8;1,0.12,0.45,0.22,0.6">
        <div className="n2-panel" data-panel>
          <i className="n2-back" data-back aria-hidden="true" />
          <h2 id="n2-tour-h" className="n2-sr">An example system</h2>
          <div className="e-win" aria-hidden="true" />
          <nav className="e-nav" aria-label="Parts of the example system">
            <p aria-hidden="true">Your Business</p>
            <div data-strip>
              <i className="e-pill" data-pill aria-hidden="true" />
              {STOPS.map(([icon, short, name], i) => <button key={name} type="button" data-go={i}><Px name={icon} size={18} />{short}</button>)}
            </div>
          </nav>
          <ol className="e-stops">
            {STOPS.map(([, , name, line, screen], i) => (
              <li key={name}>
                <div className="e-title" data-title><h3>{name}</h3><p>{line}</p></div>
                <div className="e-screen" data-screen data-k={i} aria-hidden="true">{screen}</div>
              </li>
            ))}
          </ol>
          <p className="e-note">Example system. Made-up data.</p>
        </div>
      </div>
    </section>
  );
}
