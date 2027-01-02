// How a planned day is shown: its short tag, its target pace, and a note when there's no pace.
import { fmtPace, zoneForWorkout, zonePace } from "./paces.js";

const TAG = { rest: "Rest", strength: "Lift", race: "Race", halfmarathon: "Race", test: "Test" };
export const tagFor = (day) => TAG[day.type] || "Run";
export const isRunDay = (day) => day.miles > 0;
// Race day runs at the goal; everything else trains at current fitness.
export const paceFor = (zones, day, goalSeconds) => {
  if (day.type === "race") return { text: fmtPace(goalSeconds / 26.2188), label: "Goal pace" };
  if (/^5K/.test(day.label)) return zonePace(zones, "intervals");
  const zone = day.type === "tempo" && /marathon pace/.test(day.label) ? "marathon" : zoneForWorkout(day.type);
  const pace = zone ? zonePace(zones, zone) : null;
  // Long runs with marathon-pace miles need both numbers.
  if (pace && day.type === "long" && /marathon pace/.test(day.label)) return { ...pace, label: `Long, with the marathon-pace miles at ${zonePace(zones, "marathon").text}` };
  return pace;
};
// "Strength — Heavy" → "Heavy" where a tag already says what kind of day it is; runs get their unit.
export const shortLabel = (day) => day.label.replace(/^Strength — /, "").replace(/^((?:Easy|Long|Tempo|Intervals|Recovery|Shakeout) [\d.]+)/, "$1 mi");
// The same for lists without tags: "Lift: Heavy".
export const listLabel = (day) => (day.type === "strength" ? `Lift: ${shortLabel(day)}` : shortLabel(day));
export const round1 = (n) => Math.round(n * 10) / 10;
