import type { Trade } from "./store";

export type FaceKind =
  | "call" | "slot" | "shelf" | "invoice" | "paid" | "map" | "history"
  | "quote" | "days" | "message" | "won" | "crew" | "kitchen" | "order" | "deposit" | "thanks";

export type Job = {
  name: string;
  job: string;
  amount: string;
  stops: { kind: FaceKind; line: string }[];
};

export const TRADES: Trade[] = ["Plumbing", "HVAC", "Contractor", "Restaurant"];

export const JOBS: Record<Trade, Job> = {
  Plumbing: {
    name: "Dana Whitfield",
    job: "Water heater",
    amount: "$1,480",
    stops: [
      { kind: "call", line: "7:02 am. No hot water." },
      { kind: "slot", line: "Mike’s on it at 9." },
      { kind: "shelf", line: "Water heater set aside." },
      { kind: "invoice", line: "Invoice sent from the driveway." },
      { kind: "paid", line: "Paid." },
    ],
  },
  HVAC: {
    name: "Ruth Calloway",
    job: "Furnace repair",
    amount: "$640",
    stops: [
      { kind: "call", line: "Furnace is out." },
      { kind: "map", line: "Closest tech is on the way." },
      { kind: "history", line: "Unit history on his phone." },
      { kind: "invoice", line: "Invoice sent." },
      { kind: "paid", line: "Paid. Tune-up booked." },
    ],
  },
  Contractor: {
    name: "Lee Novak",
    job: "Kitchen remodel",
    amount: "$31,500",
    stops: [
      { kind: "quote", line: "Kitchen remodel. Quote sent." },
      { kind: "days", line: "Five days, no answer." },
      { kind: "message", line: "Follow-up goes out." },
      { kind: "won", line: "Job won." },
      { kind: "crew", line: "Crew scheduled." },
    ],
  },
  Restaurant: {
    name: "Priya Raman",
    job: "Office lunch for 60",
    amount: "$450",
    stops: [
      { kind: "call", line: "Catering for 60." },
      { kind: "kitchen", line: "On the kitchen’s calendar." },
      { kind: "order", line: "Food order updated." },
      { kind: "deposit", line: "Deposit paid." },
      { kind: "thanks", line: "Thank-you sent." },
    ],
  },
};

/**
 * Where the name tag sits on each object, as an offset from the object's
 * centre in px. The object is a 300 x 250 box.
 */
export const SLOTS: Record<FaceKind, [number, number]> = {
  call: [0, -26],
  slot: [18, -14],
  shelf: [0, 88],
  invoice: [0, -74],
  paid: [0, 52],
  map: [0, 66],
  history: [0, -68],
  quote: [0, -74],
  days: [0, 74],
  message: [0, -36],
  won: [0, -74],
  crew: [0, 4],
  kitchen: [18, 40],
  order: [0, -80],
  deposit: [0, 52],
  thanks: [0, -46],
};
