// Strava integration.
//
// For a personal, local app the simplest path is a short-lived **access token** that you
// generate from your own Strava API application page. Paste it into the Paces tab.
// (Full OAuth needs a client secret + redirect server — see README for how to add that later.)
//
// This module fetches recent running activities, picks the run that best represents your
// CURRENT fitness (the one predicting the fastest marathon via Riegel), and returns it as
// an `effort` the pace engine can use.

import { riegelPredict } from "../utils/paces.js";
import { PLAN_START } from "../data/plan.js";

// The earliest activity the app keeps: all of 2026, so the Year page has the full year.
export const HISTORY_START = "2026-01-01";
const historyStart = () => Math.floor(new Date(HISTORY_START + "T00:00:00").getTime() / 1000);
const blockStart = () => new Date(PLAN_START + "T00:00:00").getTime();

const API = "https://www.strava.com/api/v3";
const MARATHON_MI = 26.2188;
export const METERS_PER_MILE = 1609.344;
const PER_PAGE = 200; // Strava's max
const MAX_PAGES = 15;

// Keep only what the app shows. Full activities would overflow the browser's storage.
const slim = (a) => ({
  id: a.id, name: a.name, type: a.type, sport_type: a.sport_type,
  start_date: a.start_date, start_date_local: a.start_date_local,
  distance: a.distance, moving_time: a.moving_time,
  total_elevation_gain: a.total_elevation_gain,
  average_heartrate: a.average_heartrate, max_heartrate: a.max_heartrate,
  map: a.map?.summary_polyline ? { summary_polyline: a.map.summary_polyline } : undefined,
});

async function allPages(getPage) {
  const out = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const batch = await getPage(page);
    out.push(...batch.map(slim));
    if (batch.length < PER_PAGE) break;
  }
  return out;
}

// A pasted token, remembered until the page closes so the Analyzer can use it too. Never saved.
let sessionToken = null;

async function stravaGet(path, token) {
  const res = await fetch(`${API}${path}`, { headers: { Authorization: `Bearer ${token}` } });
  if (res.status === 401) throw new Error("Strava token invalid or expired. Generate a fresh one.");
  if (!res.ok) throw new Error(`Strava error ${res.status}`);
  return res.json();
}

export async function fetchActivities(token) {
  const data = await allPages((page) => stravaGet(`/athlete/activities?per_page=${PER_PAGE}&page=${page}&after=${historyStart()}`, token));
  sessionToken = token;
  return data;
}

const isRun = (a) => a.type === "Run" || a.sport_type === "Run";
// Strava writes local start times with a "Z" that isn't true; drop it, or early-morning runs land
// on the day before.
export const localStart = (a) => (a.start_date_local ? a.start_date_local.replace(/Z$/, "") : a.start_date);
const toRun = (a) => ({
  id: a.id,
  name: a.name,
  date: localStart(a),
  miles: a.distance / METERS_PER_MILE,
  seconds: a.moving_time,
  climbFt: a.total_elevation_gain != null ? a.total_elevation_gain * 3.28084 : null,
  hr: a.average_heartrate || null,
  maxHr: a.max_heartrate || null,
  polyline: a.map?.summary_polyline || null,
});

export function filterRecentRuns(activities, weeks = 6, minMiles = 3) {
  const cutoff = Date.now() - weeks * 7 * 24 * 3600 * 1000;
  return (activities || [])
    .filter(isRun)
    .filter((a) => new Date(a.start_date).getTime() >= cutoff)
    .map(toRun)
    .filter((a) => a.miles >= minMiles && a.seconds > 0);
}

// Every synced run, oldest to newest as Strava sent them.
export function everyRun(activities) {
  return (activities || []).filter(isRun).map(toRun).filter((a) => a.seconds > 0);
}

// Runs since the training block started, for matching against the plan.
export function allRuns(activities) {
  const from = blockStart();
  return everyRun(activities).filter((r) => new Date(r.date).getTime() >= from);
}

export function bestEffort(runs) {
  if (!runs || !runs.length) return null;
  let best = null;
  let bestPredicted = Infinity;
  for (const r of runs) {
    const predicted = riegelPredict(r.miles, r.seconds, MARATHON_MI);
    if (predicted < bestPredicted) {
      bestPredicted = predicted;
      best = r;
    }
  }
  return best
    ? { miles: best.miles, seconds: best.seconds, source: "strava", name: best.name, date: best.date }
    : null;
}

export function effortFromActivities(activities) {
  const runs = filterRecentRuns(activities);
  if (!runs.length) throw new Error("No qualifying runs (≥3 mi in the last 6 weeks) found on Strava yet.");
  return { effort: bestEffort(runs), runs };
}

export async function effortFromStrava(token) {
  return effortFromActivities(await fetchActivities(token));
}

// ---- Connect-once mode (via the /api/strava/* serverless functions) -------
// No token handling in the browser at all — the backend holds the refresh token
// and re-authenticates with Strava on every call. Requires this app to be
// deployed (or run under `vercel dev`) since plain `vite dev` has no /api routes.

export async function stravaStatus() {
  try {
    const res = await fetch("/api/strava/status");
    if (!res.ok) return { connected: false };
    return await res.json();
  } catch {
    return { connected: false };
  }
}

export async function fetchActivitiesFromBackend() {
  return allPages(async (page) => {
    const res = await fetch(`/api/strava/activities?per_page=${PER_PAGE}&page=${page}&after=${historyStart()}`);
    if (res.status === 401) throw new Error("Strava isn't connected. Connect it first.");
    if (!res.ok) throw new Error(`Strava sync failed (${res.status}).`);
    return res.json();
  });
}

// One run in detail for the Analyzer: { splits_standard, device_name, streams }. Kept in memory
// only, for as long as the page is open.
const details = new Map();
export async function activityDetail(id) {
  if (details.has(id)) return details.get(id);
  let data;
  if (sessionToken) {
    const [d, streams] = await Promise.all([
      stravaGet(`/activities/${id}`, sessionToken),
      stravaGet(`/activities/${id}/streams?keys=time,distance,heartrate,velocity_smooth,altitude,cadence&key_by_type=true`, sessionToken).catch(() => null),
    ]);
    data = { splits_standard: d.splits_standard || [], device_name: d.device_name || null, streams };
  } else {
    const res = await fetch(`/api/strava/activity?id=${encodeURIComponent(id)}`);
    if (res.status === 401) throw new Error("Connect Strava to load this run's details.");
    if (!res.ok || !(res.headers.get("content-type") || "").includes("json")) throw new Error("Couldn't load this run's details from Strava.");
    data = await res.json();
  }
  details.set(id, data);
  return data;
}

export async function effortFromStravaBackend() {
  return effortFromActivities(await fetchActivitiesFromBackend());
}

export async function disconnectStrava() {
  await fetch("/api/strava/disconnect", { method: "POST" });
}

// ---- Demo mode -------------------------------------------------------------
// Sample effort for trying out the paces; the demo activity history is in utils/demo.js.
export const DEMO_RUNS = [
  { id: 1, name: "Easy morning loop", date: "2026-07-28", miles: 5.2, seconds: 5.2 * 555 },
  { id: 2, name: "Tempo Tuesday", date: "2026-07-24", miles: 6.0, seconds: 6.0 * 505 },
  { id: 3, name: "Long run", date: "2026-07-21", miles: 12.0, seconds: 12.0 * 560 },
  { id: 4, name: "10-miler (strong)", date: "2026-07-14", miles: 10.0, seconds: 10.0 * 512 },
  { id: 5, name: "Recovery jog", date: "2026-07-30", miles: 3.5, seconds: 3.5 * 600 },
];

export function demoEffort() {
  return { effort: bestEffort(DEMO_RUNS), runs: DEMO_RUNS };
}
