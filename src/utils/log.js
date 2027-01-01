// Matches actual Strava activities against the planned schedule so the Log tab can show
// planned-vs-actual instead of just the static plan.
import { PLAN, PLAN_START, DAY_NAMES, weeklyMiles } from "../data/plan.js";
import { allRuns } from "../services/strava.js";

function addDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

export function dateKey(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Every plan day up to and including today, with its real calendar date attached.
export function plannedDaysThroughToday(now = new Date()) {
  const start = new Date(PLAN_START + "T00:00:00");
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const out = [];
  PLAN.forEach((week, weekIndex) => {
    DAY_NAMES.forEach((dow, dowIndex) => {
      const date = addDays(start, weekIndex * 7 + dowIndex);
      if (date > today) return;
      out.push({ date, key: dateKey(date), isToday: dateKey(date) === dateKey(today), weekIndex, dayName: dow, week, planned: week.days[dow] });
    });
  });
  return out;
}

// Actual miles run per plan week (index-aligned with PLAN), for overlaying onto the
// planned-mileage chart. Weeks with no matching runs come back as 0, not null — callers
// that only want weeks through "today" should slice/mask the result themselves.
export function weeklyActualMiles(activities) {
  const runs = allRuns(activities);
  const start = new Date(PLAN_START + "T00:00:00");
  const totals = new Array(PLAN.length).fill(0);
  for (const r of runs) {
    const d = new Date(r.date);
    const localMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const diffDays = Math.round((localMidnight - start) / 86400000);
    if (diffDays < 0) continue;
    const weekIndex = Math.floor(diffDays / 7);
    if (weekIndex >= PLAN.length) continue;
    totals[weekIndex] += r.miles;
  }
  return totals.map((m) => Math.round(m * 10) / 10);
}

// Planned vs. actual mileage per week, through the current (or most recent) plan week —
// future weeks are omitted rather than shown as "0 actual", since nothing's due yet.
export function weeklyMileageThroughToday(activities, weekIndex) {
  if (weekIndex < 0) return [];
  const actual = weeklyActualMiles(activities);
  return PLAN.slice(0, weekIndex + 1).map((w, i) => ({
    week: w.week, dates: w.dates, phase: w.phase,
    planned: weeklyMiles(w), actual: actual[i],
  }));
}

// All synced runs, newest first — a simple activity feed rather than plan-matched.
export function recentRuns(activities) {
  return allRuns(activities).slice().sort((a, b) => new Date(b.date) - new Date(a.date));
}
