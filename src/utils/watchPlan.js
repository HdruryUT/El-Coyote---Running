// Turns the race pacing plan + gel timing into an Apple Watch Custom Workout: a list of
// distance-goal segments, each with a pace-range alert, ending exactly where something
// happens (take a gel, the climb starts/ends, the finish). On race day the wrist buzzes at
// each segment change, so the phone never has to come out.
//
// The ranges are centred so the MIDDLE of every range finishes just inside the goal time, with
// GPS/tangent slack (watches usually log a marathon ~0.5–1% long).
import { parsePace, fmtPaceMinSec } from "./fuel.js";

export const GEL_INTERVALS = [20, 25, 30, 35]; // minutes between gels
export const GPS_FACTOR = 1.006; // ~26.36 mi on the watch for a 26.2 course
const HALF_WIDTH = { even: 4, down: 5, climb: 10 }; // seconds/mile either side of the middle
const RACE_MI = 26.2;

// Scale the plan's section paces so the middles sum (over the padded distance) to the goal,
// keeping the course's shape. Middles round DOWN to whole seconds, so they never add up to
// more than the goal.
export function goalSections(sections, goalSeconds) {
  const raw = sections.map((s) => ({ ...s, len: s.to - s.from, mid: parsePace(s.pace) }));
  const k = goalSeconds / (raw.reduce((a, s) => a + s.len * s.mid, 0) * GPS_FACTOR);
  return raw.map((s) => {
    const mid = Math.floor(s.mid * k);
    const half = HALF_WIDTH[s.terrain] ?? 5;
    return { ...s, mid, lo: mid - half, hi: mid + half };
  });
}

export function buildWatchPlan(sections, { goalSeconds, gelEveryMin = 25, firstGelMin = gelEveryMin, gel, chew, aid } = {}) {
  const secs = goalSections(sections, goalSeconds);
  const sectionAt = (mi) => secs.find((s) => mi >= s.from && mi < s.to) || secs[secs.length - 1];

  // Walk the course in 0.01-mile steps at each section's mid pace (padded for GPS distance)
  // to find where each gel falls.
  const gels = [], lateGels = [];
  // Salt chews go with every gel, or with every Nth one (gels N, 2N, …) when chew.everyNthGel is set.
  const chewAt = (i) => !!chew && (i + 1) % (chew.everyNthGel || 1) === 0;
  let t = 0, nextGel = firstGelMin * 60, lateSpacing = false;
  for (let mi = 0; mi < RACE_MI; mi += 0.01) {
    t += sectionAt(mi).mid * 0.01 * GPS_FACTOR;
    // With aid stations given, gels are taken at one (so there's water), up to 6 minutes early,
    // and never on a climb.
    const due = aid
      ? t >= nextGel - 360 && sectionAt(mi).terrain !== "climb" && aid.some((a) => Math.round(a * 100) === Math.round(mi * 100))
      : t >= nextGel;
    if (due && RACE_MI - mi > (gel?.noGelLastMi ?? 1.5)) { // no gels inside the final stretch
      if (lateSpacing) lateGels.push(gels.length); // placed by the tighter late spacing
      gels.push(Math.round(mi * 100) / 100);
      // Tighter spacing for the final stretch, if the gel plan asks for it.
      lateSpacing = gel?.lateAfterMin != null && t >= gel.lateAfterMin * 60;
      nextGel = (aid ? t : nextGel) + (lateSpacing ? gel.lateEveryMin : gelEveryMin) * 60;
    }
  }
  const expectedSec = t;
  const slowEdgeSec = secs.reduce((a, s) => a + (s.to - s.from) * s.hi, 0) * GPS_FACTOR;

  // Segment boundaries: every gel point and every pace change.
  const events = [
    ...gels.map((mi, i) => {
      // The extra gels from tighter late spacing are optional: take them only if the stomach
      // feels good (the last gel stays a regular one).
      const bonus = lateGels.includes(i) && i !== gels.length - 1;
      const what = chewAt(i) ? `Gel #${i + 1} + ${chew.perGel} salt chew` : `Gel #${i + 1}`;
      return { mi, kind: "gel", bonus, label: bonus ? `Bonus: ${what} — only if your stomach feels good` : what };
    }),
    ...secs.slice(1).map((s) => ({
      mi: s.from,
      kind: "pace",
      label: s.cue ? s.cue : s.terrain === "climb" ? "Climb starts — ease off to the climb pace" : "Climb done — back to goal pace",
    })),
    { mi: RACE_MI, kind: "finish", label: "Finish" },
  ].sort((a, b) => a.mi - b.mi);

  const steps = [];
  let from = 0;
  for (const ev of events) {
    if (ev.mi - from < 0.05) { // event lands on a boundary already made — merge the labels
      const prev = steps[steps.length - 1];
      if (prev) prev.then = `${prev.then} + ${ev.label}`;
      continue;
    }
    const sec = sectionAt(from + 0.001);
    steps.push({
      n: steps.length + 1,
      from,
      to: ev.mi,
      miles: Math.round((ev.mi - from) * 100) / 100,
      paceLo: fmtPaceMinSec(sec.lo),
      paceHi: fmtPaceMinSec(sec.hi),
      terrain: sec.terrain,
      kind: ev.kind,
      then: ev.label,
    });
    from = ev.mi;
  }

  // Fuel from the actual gels.
  const hours = expectedSec / 3600;
  // Carbs and sodium over the race, counting the pre-start gel (it fuels the first half hour)
  // and the salt chews taken with the in-race gels.
  const pre = gel?.preStart || 0;
  const chews = chew ? gels.filter((_, i) => chewAt(i)).length * chew.perGel : 0;
  const sodiumMg = gel && (gels.length + pre) * gel.sodiumMg + (chew ? chews * chew.sodiumMg : 0);
  const fuel = gel && {
    count: gels.length,
    pre,
    chews,
    chewEvery: chew ? chew.everyNthGel || 1 : 0,
    carbsG: (gels.length + pre) * gel.carbsG,
    carbsPerHour: ((gels.length + pre) * gel.carbsG) / hours,
    sodiumMg,
    sodiumPerHour: sodiumMg / hours,
  };
  return { steps, gels, expectedSec, slowEdgeSec, sections: secs, fuel };
}

export function fmtClock(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

const ordinal = (n) => (n === 2 ? "2nd" : n === 3 ? "3rd" : `${n}th`);

export function planAsText(plan, gelEveryMin, goalSeconds) {
  const f = plan.fuel;
  const lines = [
    `RACE WATCH PLAN — goal ${fmtClock(goalSeconds)} (middle of each range ≈${fmtClock(plan.expectedSec)}, slow edge ≈${fmtClock(plan.slowEdgeSec)})`,
    f ? `Fuel: 1 gel 10–15 min before the start; then at each gel buzz (every ${gelEveryMin} min): gel${f.chews ? (f.chewEvery > 1 ? ` (+ 1 salt chew with every ${ordinal(f.chewEvery)} gel)` : " + 1 salt chew") : ""} + plain water, never sports drink on top of a gel (≈${Math.round(f.carbsPerHour)} g carbs/h, ≈${Math.round(f.sodiumPerHour)} mg sodium/h). Carry ${f.count + 2} gels${f.chews ? ` and ~${f.chews + 3} chews` : ""}.` : "",
    "Apple Watch › Workout › Outdoor Run › ⋯ › Create Workout › Custom — one Work step per line (distance = the Watch step):",
    ...plan.steps.map((s) => `${s.n}. Mile ${s.to.toFixed(1)}: ${s.then} — pace ${s.paceLo}–${s.paceHi}/mi (Watch step: Work ${s.miles.toFixed(2)} mi)`),
    "Keep Auto-Pause OFF so stops at aid stations still count against the clock.",
  ];
  return lines.filter(Boolean).join("\n");
}
