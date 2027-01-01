// Numbers derived from synced activities: training load, the year's totals, mile splits and
// heart rate zones. Everything takes Strava-shaped activities (see services/strava.js).
import { localStart, METERS_PER_MILE } from "../services/strava.js";
import { dateKey } from "./log.js";

const FT = 3.28084;
const isRun = (a) => a.type === "Run" || a.sport_type === "Run";
const addDay = (d, n = 1) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

// ---- Per day ---------------------------------------------------------------

// Map of "YYYY-MM-DD" → { minutes, runMiles, activities }.
export function byDay(activities) {
  const days = new Map();
  for (const a of activities || []) {
    const key = dateKey(new Date(localStart(a)));
    const d = days.get(key) || { minutes: 0, runMiles: 0, activities: [] };
    d.minutes += (a.moving_time || 0) / 60;
    if (isRun(a)) d.runMiles += (a.distance || 0) / METERS_PER_MILE;
    d.activities.push(a);
    days.set(key, d);
  }
  return days;
}

// ---- Training load (an estimate) -------------------------------------------
// Each session scores 100 for an hour at threshold pace, scaled by intensity². Strava gives no
// effort measure we can rely on, so non-runs count as an easy hour. Fitness and fatigue are the
// usual 42- and 7-day weighted averages; form is the gap between them.
const EASY = 0.65;

function sessionLoad(a, thresholdSec) {
  const hours = (a.moving_time || 0) / 3600;
  let intensity = EASY;
  if (isRun(a) && a.distance > 0 && thresholdSec) {
    intensity = Math.min(1.15, Math.max(0.5, thresholdSec / (a.moving_time / (a.distance / METERS_PER_MILE))));
  }
  return hours * intensity * intensity * 100;
}

export function trainingLoad(activities, thresholdSec, show = 42, now = new Date()) {
  if (!activities?.length) return null;
  const loads = new Map();
  let first = null;
  for (const a of activities) {
    const d = new Date(localStart(a)), key = dateKey(d);
    if (!first || d < first) first = d;
    loads.set(key, (loads.get(key) || 0) + sessionLoad(a, thresholdSec));
  }
  let fitness = 0, fatigue = 0;
  const series = [], end = dateKey(now);
  for (let d = new Date(first.getFullYear(), first.getMonth(), first.getDate(), 12); ; d = addDay(d)) {
    const key = dateKey(d), load = loads.get(key) || 0;
    fitness += (load - fitness) / 42;
    fatigue += (load - fatigue) / 7;
    series.push({ date: key, load, fitness, fatigue });
    if (key >= end) break;
  }
  const last = series[series.length - 1];
  const form = last.fitness - last.fatigue;
  return {
    series: series.slice(-show), fitness: last.fitness, fatigue: last.fatigue, form,
    // Needs about six weeks of history before the averages mean much.
    settled: series.length >= 42,
    label: form > 5 ? "Fresh" : form < -10 ? "Loaded" : "Balanced",
  };
}

// ---- Year ------------------------------------------------------------------

const SPORT = { WeightTraining: "Strength", Workout: "Strength", VirtualRide: "Ride", VirtualRun: "Run", TrailRun: "Run" };
const sportName = (a) => {
  const s = a.sport_type || a.type || "Other";
  return SPORT[s] || s.replace(/([a-z])([A-Z])/g, "$1 $2");
};

export function yearStats(activities, year, now = new Date()) {
  const list = (activities || []).filter((a) => new Date(localStart(a)).getFullYear() === year);
  const days = byDay(list);
  const months = Array.from({ length: 12 }, () => ({ miles: 0, minutes: 0 }));
  const sports = new Map();
  let seconds = 0, miles = 0, climbFt = 0, longest = null;
  for (const a of list) {
    const m = months[new Date(localStart(a)).getMonth()];
    seconds += a.moving_time || 0;
    m.minutes += (a.moving_time || 0) / 60;
    climbFt += (a.total_elevation_gain || 0) * FT;
    sports.set(sportName(a), (sports.get(sportName(a)) || 0) + (a.moving_time || 0) / 3600);
    if (isRun(a)) {
      const mi = (a.distance || 0) / METERS_PER_MILE;
      miles += mi;
      m.miles += mi;
      if (!longest || mi > longest.miles) longest = { miles: mi, name: a.name, date: localStart(a), id: a.id };
    }
  }
  let streak = { days: 0 }, run = 0;
  const end = year === now.getFullYear() ? now : new Date(year, 11, 31, 12);
  for (let d = new Date(year, 0, 1, 12); dateKey(d) <= dateKey(end); d = addDay(d)) {
    run = days.has(dateKey(d)) ? run + 1 : 0;
    if (run > streak.days) streak = { days: run, to: new Date(d), from: addDay(d, 1 - run) };
  }
  const peak = months.reduce((best, m, i) => (m.miles > months[best].miles ? i : best), 0);
  return {
    sessions: list.length, daysMoving: days.size, hours: seconds / 3600, miles, climbFt,
    days, months, peak, streak, longest,
    sports: [...sports].map(([name, hours]) => ({ name, hours })).sort((a, b) => b.hours - a.hours),
  };
}

// ---- One run ---------------------------------------------------------------

// Strava's stream set → an array of points, or null when there's nothing to draw.
export function streamPoints(streams) {
  const dist = streams?.distance?.data, time = streams?.time?.data;
  if (!time?.length || !(dist?.length > 1) || !(dist[dist.length - 1] > 0)) return null; // treadmill runs can have no distance
  const hr = streams.heartrate?.data, v = streams.velocity_smooth?.data, alt = streams.altitude?.data;
  return dist.map((d, i) => ({
    mi: d / METERS_PER_MILE,
    t: time[i],
    hr: hr?.[i] || null,
    pace: v?.[i] > 0.9 ? METERS_PER_MILE / v[i] : null, // below ~30 min/mi is standing still
    ft: alt?.[i] != null ? alt[i] * FT : null,
  }));
}

// Average down to about n points so the chart stays readable.
export function thin(points, n = 160) {
  const size = Math.max(1, Math.ceil(points.length / n)), out = [];
  const mean = (arr, k) => {
    const v = arr.map((p) => p[k]).filter((x) => x != null);
    return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  };
  for (let i = 0; i < points.length; i += size) {
    const g = points.slice(i, i + size);
    out.push({ mi: g[g.length >> 1].mi, t: g[g.length >> 1].t, hr: mean(g, "hr"), pace: mean(g, "pace"), ft: mean(g, "ft") });
  }
  return out;
}

// Mile splits: Strava's own when it sent them, otherwise worked out from the streams.
export function mileSplits(detail, points) {
  const own = detail?.splits_standard || [];
  if (own.length) {
    return own.filter((s) => s.distance > 160).map((s) => ({
      mile: s.split, miles: s.distance / METERS_PER_MILE, pace: s.moving_time / (s.distance / METERS_PER_MILE),
      hr: s.average_heartrate || null, ft: s.elevation_difference != null ? s.elevation_difference * FT : null,
    }));
  }
  if (!points) return [];
  const groups = new Map();
  for (const p of points) {
    const k = Math.floor(p.mi);
    groups.set(k, [...(groups.get(k) || []), p]);
  }
  const out = [];
  let prev = points[0];
  for (const [k, g] of groups) {
    const last = g[g.length - 1], miles = last.mi - prev.mi;
    if (miles > 0.1) {
      const hrs = g.map((p) => p.hr).filter(Boolean);
      out.push({
        mile: k + 1, miles, pace: (last.t - prev.t) / miles,
        hr: hrs.length ? hrs.reduce((a, b) => a + b, 0) / hrs.length : null,
        ft: last.ft != null && prev.ft != null ? last.ft - prev.ft : null,
      });
    }
    prev = last;
  }
  return out;
}

export const HR_ZONES = [
  { name: "Z1", label: "Recovery", from: 0 },
  { name: "Z2", label: "Easy", from: 0.6 },
  { name: "Z3", label: "Steady", from: 0.7 },
  { name: "Z4", label: "Threshold", from: 0.8 },
  { name: "Z5", label: "Max", from: 0.9 },
];

// Share of the run in each heart rate zone (percent of max HR), or null without heart rate.
export function timeInZones(points, maxHr) {
  if (!points || !maxHr) return null;
  const secs = HR_ZONES.map(() => 0);
  for (let i = 1; i < points.length; i++) {
    if (!points[i].hr) continue;
    const pct = points[i].hr / maxHr;
    let z = 0;
    while (z < 4 && pct >= HR_ZONES[z + 1].from) z++;
    secs[z] += Math.min(30, points[i].t - points[i - 1].t); // ignore long pauses
  }
  const total = secs.reduce((a, b) => a + b, 0);
  return total ? secs.map((s) => s / total) : null;
}

// How the second half compared with the first: pace and heart rate change, skipping the first
// half mile while the heart rate climbs.
export function halves(points) {
  const pts = (points || []).filter((p) => p.mi > 0.5);
  if (pts.length < 20) return null;
  const midMi = (pts[0].mi + pts[pts.length - 1].mi) / 2;
  const a = pts.filter((p) => p.mi <= midMi), b = pts.filter((p) => p.mi > midMi);
  const pace = (g) => (g[g.length - 1].t - g[0].t) / (g[g.length - 1].mi - g[0].mi);
  const hr = (g) => { const v = g.map((p) => p.hr).filter(Boolean); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; };
  const h1 = hr(a), h2 = hr(b);
  return { paceChange: pace(b) - pace(a), hrChange: h1 && h2 ? h2 - h1 : null };
}

export function decodePolyline(str) {
  const pts = [];
  let i = 0, lat = 0, lon = 0;
  const next = () => {
    let shift = 0, result = 0, b;
    do { b = str.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20 && i < str.length);
    return result & 1 ? ~(result >> 1) : result >> 1;
  };
  while (i < str.length) { lat += next(); lon += next(); pts.push([lat / 1e5, lon / 1e5]); }
  return pts;
}
