// Made-up Strava-shaped data for trying the app without an account: a year of runs (plus a few
// rides and gym sessions), each with a route and second-by-second streams. Every activity is
// flagged `demo`, and the pages label it. Deterministic, so reloads look the same.
import { HISTORY_START, METERS_PER_MILE } from "../services/strava.js";

const noise = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const localIso = (d) => {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}:00`;
};

// Google's polyline encoding, as Strava uses.
function encodePolyline(points) {
  let out = "", pa = 0, pb = 0;
  const put = (v) => {
    v = v < 0 ? ~(v << 1) : v << 1;
    while (v >= 0x20) { out += String.fromCharCode((0x20 | (v & 0x1f)) + 63); v >>= 5; }
    out += String.fromCharCode(v + 63);
  };
  for (const [lat, lon] of points) {
    const a = Math.round(lat * 1e5), b = Math.round(lon * 1e5);
    put(a - pa); put(b - pb);
    pa = a; pb = b;
  }
  return out;
}

function demoRoute(seed, miles) {
  const r = (miles / 2 / Math.PI) / 69, pts = [];
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI * 2;
    const k = 1 + 0.35 * Math.sin(t * 2 + seed) + 0.15 * Math.sin(t * 5 + seed * 2);
    pts.push([38 + r * k * Math.sin(t), -110 + (r * k * 1.5 * Math.cos(t)) / 0.79]);
  }
  return encodePolyline(pts);
}

export function demoActivities(now = new Date()) {
  const acts = [];
  const day = new Date(HISTORY_START + "T07:10:00");
  for (let i = 0; day < now; i++, day.setDate(day.getDate() + 1)) {
    const dow = (day.getDay() + 6) % 7, month = day.getMonth();
    if (noise(i) < 0.16) continue;
    const build = 0.6 + 0.5 * Math.max(0, Math.sin(((month - 2) / 11) * Math.PI)); // busier in late summer
    const base = { demo: true, start_date: day.toISOString(), start_date_local: localIso(day) };
    if (dow === 0 || dow === 4) {
      if (noise(i + 5) < 0.5) continue;
      const ride = noise(i + 9) > 0.7;
      const min = 35 + Math.round(noise(i + 2) * 20);
      acts.push({ ...base, id: `demo-${i}`, name: ride ? "Easy spin" : "Strength session", type: ride ? "Ride" : "WeightTraining", sport_type: ride ? "Ride" : "WeightTraining", distance: ride ? min * 420 : 0, moving_time: min * 60, total_elevation_gain: ride ? 120 : 0, average_heartrate: 112 });
      continue;
    }
    const miles = Math.round((dow === 5 ? 12 : dow === 2 ? 6 : 4.5) * build * (0.85 + noise(i + 1) * 0.3) * 10) / 10;
    const pace = (dow === 5 ? 505 : dow === 2 ? 440 : 520) + Math.round(noise(i + 3) * 20) - month * 2;
    const hr = (dow === 2 ? 163 : dow === 5 ? 149 : 141) + Math.round(noise(i + 4) * 6);
    acts.push({
      ...base, id: `demo-${i}`, name: dow === 5 ? "Long run" : dow === 2 ? "Tempo run" : "Easy run", type: "Run", sport_type: "Run",
      distance: miles * METERS_PER_MILE, moving_time: Math.round(miles * pace), total_elevation_gain: Math.round(miles * 14),
      average_heartrate: hr, max_heartrate: hr + 14, map: { summary_polyline: demoRoute(i, miles) },
    });
  }
  return acts;
}

// Streams matching one demo run's distance, pace and heart rate.
export function demoDetail(a) {
  const n = 400, seed = Number(String(a.id).replace(/\D/g, "")) || 1;
  const time = [], distance = [], heartrate = [], velocity = [], altitude = [];
  const avg = a.distance / a.moving_time;
  let d = 0;
  for (let i = 0; i <= n; i++) {
    const u = i / n, t = Math.round(u * a.moving_time);
    const v = avg * (1 + 0.06 * Math.sin(u * 14 + seed) + 0.03 * Math.sin(u * 47));
    if (i) d += v * (t - time[i - 1]);
    time.push(t); distance.push(d); velocity.push(v);
    heartrate.push(Math.round(a.average_heartrate + 7 * u - 3 + 3 * Math.sin(u * 20 + seed) - 32 * Math.exp(-u * 30)));
    altitude.push(1400 + a.total_elevation_gain * 0.5 * Math.sin(u * Math.PI * 2 + seed) + 6 * Math.sin(u * 25));
  }
  const k = a.distance / d;
  const wrap = (data) => ({ data });
  return {
    splits_standard: [], device_name: null, demo: true,
    streams: { time: wrap(time), distance: wrap(distance.map((x) => x * k)), heartrate: wrap(heartrate), velocity_smooth: wrap(velocity), altitude: wrap(altitude) },
  };
}
