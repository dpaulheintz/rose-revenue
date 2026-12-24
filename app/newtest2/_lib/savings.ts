/** The sums behind "What could you get back?". Estimates only. */
export const MINUTES_SAVED = 20; // per person, per workday
export const WORKDAYS = 21; // in a month
export const QUOTES_PER_WIN = 20; // one extra win for every 20 quotes

export const hoursBack = (people: number) => (people * MINUTES_SAVED * WORKDAYS) / 60;
export const dealsSaved = (quotes: number, job: number) => (quotes / QUOTES_PER_WIN) * job;
export const usd = (n: number) => "$" + Math.round(n).toLocaleString("en-US");
