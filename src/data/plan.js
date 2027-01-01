// The training block the app is currently following, plus past ones.
// To start a new block: add a file in data/blocks/, import it here and make it BLOCK.
//
// Each day: { type, miles, label }
// type drives which pace zone is shown: easy | recovery | long | tempo | intervals | test |
// halfmarathon | shakeout | race | rest | strength
import utahValley from "./blocks/utah-valley-2027.js";
import escalante from "./blocks/escalante-2026.js";

export const BLOCK = utahValley;
export const PAST_BLOCKS = [escalante];

export const PLAN = BLOCK.weeks;
export const PLAN_START = BLOCK.start;
export const RACE_DATE = BLOCK.raceDate;
export const RACE_NAME = BLOCK.race;
// Fill in `result` in the block's file once the race is run: { race, place, time, seconds }.
export const RACE_RESULT = BLOCK.result;
export const RACE_PACING = BLOCK.pacing;

export const DAY_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Body areas to keep an eye on, shown on the hologram's body map (amber) while active:
// { from: "2027-02-01", to: "2027-02-10", note: "Achilles: easy does it" }
export const BODY_WATCH = [];

export function weeklyMiles(week) {
  return Object.values(week.days).reduce((s, d) => s + (d.miles || 0), 0);
}

// Phase → accent color (saddle leather, ochre and chili — the El Coyote palette).
export const PHASE_COLOR = {
  Base: "#8a5a2e",
  Build: "#8a5a2e",
  Cutback: "#8f6a1c",
  Recovery: "#8f6a1c",
  Checkpoint: "#2b6b66",
  Peak: "#b03f26",
  Taper: "#8f6a1c",
  "Race week": "#b03f26",
};
