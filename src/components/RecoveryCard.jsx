import { recovery, hm } from "../utils/recovery.js";
import GlassCard, { Figure } from "./ui/GlassCard.jsx";
import { Bars, Lines } from "./ui/charts.jsx";

const day = (key, options) => new Date(key + "T12:00:00").toLocaleDateString(undefined, options);
const ADVICE = {
  Ready: "Everything looks normal for you. Run the day as planned.",
  "Go by feel": "Warm up, then decide. Keep the plan if your legs say yes.",
  "Take it easy": "Swap anything hard for easy miles or rest. The plan can bend.",
};
const list = (items) => items.join(" and ").replace(/^./, (c) => c.toUpperCase());

// Chart limits at least `room` apart, so an ordinary wobble of a beat or two looks ordinary.
function limits(values, room) {
  const lo = Math.min(...values), hi = Math.max(...values), pad = Math.max(0, (room - (hi - lo)) / 2);
  return { min: lo - pad, max: hi + pad };
}

// Last night's sleep, HRV and resting heart rate, each beside its last two weeks.
export default function RecoveryCard({ days, now, isDemo }) {
  const r = recovery(days, now);
  if (!r) return null;
  const { today, base, last14 } = r;
  const hrv = last14.filter((d) => d.hrv), rhr = last14.filter((d) => d.rhr != null);
  const normal = (b, unit) => (b ? `Your normal: ${Math.round(b.mean)} ${unit}` : "Learning your normal");

  return (
    <GlassCard title="Recovery" pill={isDemo ? "Demo data" : today ? "Last night" : `Latest: ${day(r.newest, { weekday: "short", month: "short", day: "numeric" })}`} className="recovery">
      <div className="recovery-row">
        <div>
          <div className="workout">{r.verdict || (today ? "Getting to know you" : "Nothing from last night yet")}</div>
          <p>{r.verdict ? <>{r.off.length > 0 && `${list(r.off)}. `}{ADVICE[r.verdict]}</>
            : today ? (r.learning ? "After about a week of nights, this compares each morning with your normal." : "There isn't enough from last night to judge.")
            : "It shows up after your iPhone sends this morning's Health data."}</p>
        </div>
        <div>
          <h3>Sleep</h3>
          <Figure value={today?.sleep ? hm(today.sleep.asleep) : "–"} sub={today?.sleep?.deep || today?.sleep?.rem ? `Deep ${hm(today.sleep.deep)} · REM ${hm(today.sleep.rem)}` : base.sleep ? `Your normal: ${hm(base.sleep.mean)}` : "Time asleep"} />
          <Bars height={84} every={2} label="Hours asleep, last two weeks" data={last14.map((d, i) => ({ label: day(d.date, { weekday: "narrow" }), value: (d.sleep?.asleep || 0) / 60, active: i === 13, tip: `${day(d.date, { weekday: "short", month: "short", day: "numeric" })}: ${d.sleep ? hm(d.sleep.asleep) : "no data"}` }))} />
        </div>
        <div>
          <h3>HRV</h3>
          <Figure value={today?.hrv?.ms ?? "–"} unit="ms" sub={normal(base.hrv, "ms")} />
          <Lines height={84} data={hrv.map((d) => ({ date: d.date, v: d.hrv.ms }))} {...limits(hrv.map((d) => d.hrv.ms), 40)} series={[{ key: "v", className: "s-main" }]} label="Heart rate variability, last two weeks" tip={(d) => `${day(d.date, { month: "short", day: "numeric" })}: ${d.v} ms`} />
        </div>
        <div>
          <h3>Resting heart rate</h3>
          <Figure value={today?.rhr ?? "–"} unit="bpm" sub={normal(base.rhr, "bpm")} />
          <Lines height={84} data={rhr.map((d) => ({ date: d.date, v: d.rhr }))} {...limits(rhr.map((d) => d.rhr), 14)} series={[{ key: "v", className: "s-hr" }]} label="Resting heart rate, last two weeks" tip={(d) => `${day(d.date, { month: "short", day: "numeric" })}: ${d.v} bpm`} />
        </div>
      </div>
    </GlassCard>
  );
}
