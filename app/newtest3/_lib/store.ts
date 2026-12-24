/** The few values React and the scroll engine share. */
export type Trade = "Plumbing" | "HVAC" | "Contractor" | "Restaurant";

export const story = {
  trade: "Plumbing" as Trade,
  /** Scene 5: dollars caught so far, and which cards have been caught. */
  total: 0,
  caught: [false, false, false],
  /** Wakes the animation loop. The engine swaps in the real one. */
  kick: () => {},
};
