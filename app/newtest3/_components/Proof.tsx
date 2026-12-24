import { SHOW_CLIENT_NAMES } from "../config";
import { Check } from "./Face";
import Px from "./Px";

/** Little lit-up screens, one per window. All of it is made up. */
const SCREENS: Record<string, React.ReactNode> = {
  "Customer tracking": <span className="m-people"><i>AR</i><i>CB</i><i>MO</i><b /></span>,
  "Meetings": <span className="m-rows"><i><b>10:00</b>Bar team</i><i><b>1:30</b>Events</i></span>,
  "Tasting calendar": <span className="m-cal">{Array.from({ length: 21 }, (_, i) => <i key={i} data-on={[4, 5, 11, 12, 13, 18, 19].includes(i)} />)}</span>,
  "Maintenance": <span className="m-rows"><i><Check />Boiler</i><i><Check />Ice machine</i></span>,
  "Projects": <span className="m-bars"><i data-keep-style style={{ width: "88%" }} /><i data-keep-style style={{ width: "54%" }} /><i data-keep-style style={{ width: "70%" }} /></span>,
  "Team messaging": <span className="m-chat"><i>Dough’s in.</i><i>On it!</i></span>,
  "Marketing calendar": <span className="m-week"><i>M</i><i>T</i><i data-on>W</i><i>T</i><i data-on>F</i></span>,
  "HR": <span className="m-people m-hr"><i>KL</i><i>DS</i><i data-new>+</i></span>,
};

const TOWERS = [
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

/** Scene 6. Two shops go up a floor at a time; every floor is a tool. */
export default function Proof() {
  return (
    <section data-s="proof" className="n3-proof" aria-labelledby="n3-proof-h">
      <div className="n3-stage">
        <h2 id="n3-proof-h" className="n3-h2">Built for real businesses. In use now.</h2>
        <div className="n3-street">
          {TOWERS.map((t) => (
            <div key={t.key} data-tower className="n3-tower" data-t={t.key}>
              <div data-floor className="n3-shop">
                <span className="n3-awning" aria-hidden="true" />
                <h3>{t.name}</h3>
                {t.small && <p>{t.small}</p>}
              </div>
              {t.pieces.map((p) => (
                <div key={p} data-floor className="n3-floor">
                  <p>{p}</p>
                  <span className="n3-pane" aria-hidden="true">{SCREENS[p]}</span>
                </div>
              ))}
              <div data-floor className="n3-more"><Px name="hat" size={4} /><p>and a lot more</p></div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
