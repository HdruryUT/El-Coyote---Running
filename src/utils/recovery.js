// Reading last night against your own normal. Three signs — sleep, HRV and resting heart rate —
// each compared with your recent average; how many are off sets the advice. Deliberately simple
// and visible rather than a mystery score, and no substitute for how you feel.
import { dateKey } from "./log.js";

const BASE_DAYS = 30;
const ENOUGH = 7; // days of history before "your normal" means anything
const SHORT_NIGHT = 6.5 * 60;

const avg = (v) => v.reduce((a, b) => a + b, 0) / v.length;
const spread = (v) => { const m = avg(v); return Math.sqrt(avg(v.map((x) => (x - m) ** 2))); };
const back = (now, n) => { const d = new Date(now); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return dateKey(d); };

function against(history, pick) {
  const v = history.map(pick).filter((x) => x != null);
  return v.length >= ENOUGH ? { mean: avg(v), sd: spread(v) } : null;
}

// days: [{ date, sleep: { asleep, deep, rem, … }, hrv: { ms }, rhr }], oldest first.
export function recovery(days, now = new Date()) {
  if (!days?.length) return null;
  const today = days.find((d) => d.date === dateKey(now)) || null;
  const from = back(now, BASE_DAYS);
  const history = days.filter((d) => d.date >= from && d.date < dateKey(now));
  const base = { sleep: against(history, (d) => d.sleep?.asleep), hrv: against(history, (d) => d.hrv?.ms), rhr: against(history, (d) => d.rhr) };

  const signs = [];
  if (today?.sleep) signs.push({ off: today.sleep.asleep < SHORT_NIGHT, text: "sleep was short" });
  if (today?.hrv && base.hrv) signs.push({ off: today.hrv.ms < base.hrv.mean - Math.max(base.hrv.sd, base.hrv.mean * 0.08), text: "HRV is below your normal" });
  if (today?.rhr != null && base.rhr) signs.push({ off: today.rhr > base.rhr.mean + Math.max(base.rhr.sd, 3), text: "resting heart rate is up" });
  const off = signs.filter((s) => s.off).map((s) => s.text);

  // Two signs at least, one of them measured against a baseline, before giving a verdict.
  const ready = signs.length >= 2 && (base.hrv || base.rhr);
  const verdict = !ready ? null : off.length === 0 ? "Ready" : off.length === 1 ? "Go by feel" : "Take it easy";
  const last14 = Array.from({ length: 14 }, (_, i) => back(now, 13 - i)).map((date) => ({ date, ...days.find((d) => d.date === date) }));
  return { today, base, off, verdict, last14, learning: !(base.hrv || base.rhr), newest: days[days.length - 1].date };
}

export const hm = (min) => `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, "0")}m`;

// Made-up nights to go with the demo runs.
export function demoHealth(now = new Date()) {
  const wave = (i, k) => Math.sin(i * k) * 0.6 + Math.sin(i * k * 2.7 + 1) * 0.4;
  return Array.from({ length: 45 }, (_, i) => {
    const asleep = Math.round(440 + 45 * wave(i, 1.3));
    return {
      date: back(now, 44 - i),
      sleep: { asleep, deep: Math.round(asleep * 0.15), rem: Math.round(asleep * 0.23), core: Math.round(asleep * 0.62), awake: 14 },
      hrv: { ms: Math.round(64 + 9 * wave(i, 0.9)), n: 6 }, rhr: Math.round(48 + 2.4 * wave(i, 0.7)), weight: 150,
    };
  });
}
