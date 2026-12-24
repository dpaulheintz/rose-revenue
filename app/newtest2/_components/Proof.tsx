import type { ReactNode } from "react";
import { SHOW_CLIENT_NAMES } from "../config";
import Px from "./Px";

/** Little working screens. Every name, date and number is made up. */
const SCREENS: Record<string, ReactNode> = {
  "Customer tracking": <span className="m-rows"><i><b>AR</b>Alex R.<em>VIP</em></i><i><b>CB</b>Cam B.</i><i><b>MO</b>Mo O.</i></span>,
  "Meetings": <span className="m-rows"><i><u>10:00</u>Bar team</i><i><u>1:30</u>Events</i><i><u>3:00</u>Kitchen</i></span>,
  "Tasting calendar": <span className="m-cal">{Array.from({ length: 28 }, (_, i) => <i key={i} data-on={[4, 5, 11, 12, 13, 19, 25, 26].includes(i)} />)}</span>,
  "Maintenance": <span className="m-rows"><i><Px name="check" size={14} />Boiler</i><i><Px name="check" size={14} />Ice machine</i><i data-open><Px name="wrench" size={14} />Patio heater</i></span>,
  "Projects": <span className="m-bars"><i style={{ width: "92%" }} /><i style={{ width: "56%" }} /><i style={{ width: "74%" }} /><i style={{ width: "38%" }} /></span>,
  "Team messaging": <span className="m-chat"><i>Dough’s in.</i><i>On it!</i></span>,
  "Marketing calendar": <span className="m-week"><i>M</i><i>T</i><i data-on>W</i><i>T</i><i data-on>F</i><em>Wing night</em></span>,
  "HR": <span className="m-rows"><i><b>KL</b>Day off<em>OK</em></i><i><b>DS</b>First day</i></span>,
};

const SYSTEMS = [
  {
    key: "a",
    name: SHOW_CLIENT_NAMES ? "High Bank Distillery" : "A distillery and restaurant group",
    small: SHOW_CLIENT_NAMES ? "Where I work, too." : null,
    pieces: ["Customer tracking", "Meetings", "Tasting calendar", "Maintenance"],
  },
  {
    key: "b",
    name: SHOW_CLIENT_NAMES ? "JT’s Pizza & Pub" : "A three-location pizza company",
    small: null,
    pieces: ["Projects", "Team messaging", "Marketing calendar", "HR"],
  },
];

export default function Proof() {
  return (
    <section className="n2-proof" data-glow="1.05,0.3,0.55,0.34,0.8;-0.05,0.78,0.5,0.36,0.75" data-glow-wide="0.98,0.16,0.34,0.4,0.8;0.02,0.9,0.36,0.44,0.85" aria-labelledby="n2-proof-h">
      <div className="n2-wrap">
        <h2 id="n2-proof-h" className="n2-h2" data-rise>Built for real businesses. In use now.</h2>
        <div className="n2-systems">
          {SYSTEMS.map((s) => (
            <div key={s.key} className="n2-system" data-s={s.key}>
              <header data-rise><h3>{s.name}</h3>{s.small && <p>{s.small}</p>}</header>
              <ul>
                {s.pieces.map((p, i) => (
                  <li key={p} data-rise data-n={i}>
                    <div><h4>{p}</h4><div className="n2-screen" aria-hidden="true">{SCREENS[p]}</div></div>
                  </li>
                ))}
                <li data-rise data-n="4"><div><p>and a lot more</p><Px name="arrow" size={20} /></div></li>
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
