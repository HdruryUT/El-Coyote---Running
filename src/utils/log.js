// Matches synced activities against the plan's calendar.
import { PLAN, PLAN_START } from "../data/plan.js";
import { allRuns } from "../services/strava.js";

export function dateKey(d) {
  const y = d.getFullYear(), m = String(d.getMonth() + 1).padStart(2, "0"), day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Actual miles run per plan week (index-aligned with PLAN), for overlaying onto the
// planned-mileage chart. Weeks with no matching runs come back as 0.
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
