// Figures out where "today" falls in the plan so the Dashboard can show the
// current week and today's workout.
import { PLAN, PLAN_START, RACE_DATE, DAY_NAMES, BLOCK, PAST_BLOCKS } from "../data/plan.js";

function atMidnight(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

// Returns { state, weekIndex, dayName, week, today }
//   state: "before" | "during" | "after"
export function currentPosition(now = new Date()) {
  const start = atMidnight(new Date(PLAN_START + "T00:00:00"));
  const today = atMidnight(now);
  const diffDays = Math.round((today - start) / 86400000);

  if (diffDays < 0) {
    const week = PLAN[0];
    return { state: "before", weekIndex: 0, dayName: "Mon", week, today: week.days.Mon };
  }

  const weekIndex = Math.floor(diffDays / 7);
  if (weekIndex > PLAN.length - 1) {
    const week = PLAN[PLAN.length - 1];
    return { state: "after", weekIndex: PLAN.length - 1, dayName: "Sun", week, today: week.days.Sun };
  }

  const dow = (today.getDay() + 6) % 7; // convert Sun=0 → Mon=0 index
  const dayName = DAY_NAMES[dow];
  const week = PLAN[weekIndex];
  return { state: "during", weekIndex, dayName, week, today: week.days[dayName] };
}

// What was planned on any date, in this block or a past one: { day, week, block }, or null.
export function plannedOn(date) {
  for (const block of [BLOCK, ...PAST_BLOCKS]) {
    const i = Math.round((atMidnight(date) - atMidnight(new Date(block.start + "T00:00:00"))) / 86400000);
    const week = i >= 0 ? block.weeks[Math.floor(i / 7)] : null;
    if (week) return { day: week.days[DAY_NAMES[i % 7]], week, block };
  }
  return null;
}

// The date of a plan week's day: weekDate(0, 0) is the block's first Monday.
export function weekDate(weekIndex, dayIndex = 0) {
  const d = new Date(PLAN_START + "T12:00:00");
  d.setDate(d.getDate() + weekIndex * 7 + dayIndex);
  return d;
}

// Whole days from today until race day (0 on or after race day).
export function daysUntilRace(now = new Date()) {
  const race = atMidnight(new Date(RACE_DATE + "T00:00:00"));
  return Math.max(0, Math.ceil((race - atMidnight(now)) / 86400000));
}

// True once race day is behind us.
export function raceIsRun(now = new Date()) {
  return atMidnight(now) > atMidnight(new Date(RACE_DATE + "T00:00:00"));
}
