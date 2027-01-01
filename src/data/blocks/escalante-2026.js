// The Escalante Marathon block (Aug 3 – Oct 10, 2026), kept as history.
// Each day: { type, miles, label, ... } — see data/plan.js for the day types.

const rest = { type: "rest", miles: 0, label: "Rest" };
const strength = (label) => ({ type: "strength", miles: 0, label: `Strength — ${label}` });

const weeks = [
  {
    week: 1, dates: "Aug 3–9", phase: "Base", focus: "Ease in, find your rhythm",
    days: {
      Mon: strength("Foundation A"),
      Tue: { type: "easy", miles: 4, label: "Easy 4 + strides" },
      Wed: { type: "tempo", miles: 5, tempoMiles: 3, label: "Tempo 5 (3 @ threshold)" },
      Thu: { type: "easy", miles: 4, label: "Easy 4" },
      Fri: strength("Foundation B"),
      Sat: { type: "long", miles: 10, label: "Long 10" },
      Sun: { type: "recovery", miles: 3, label: "Recovery 3" },
    },
  },
  {
    week: 2, dates: "Aug 10–16", phase: "Base", focus: "Build the base",
    days: {
      Mon: strength("Foundation A"),
      Tue: { type: "easy", miles: 5, label: "Easy 5 + strides" },
      Wed: { type: "tempo", miles: 6, tempoMiles: 4, label: "Tempo 6 (4 @ threshold)" },
      Thu: { type: "easy", miles: 4, label: "Easy 4" },
      Fri: strength("Foundation B"),
      Sat: { type: "long", miles: 12, label: "Long 12" },
      Sun: { type: "recovery", miles: 3, label: "Recovery 3" },
    },
  },
  {
    week: 3, dates: "Aug 17–23", phase: "Build", focus: "Add some speed",
    days: {
      Mon: strength("Heavy"),
      Tue: { type: "intervals", miles: 5, reps: "6 × 400m", label: "Intervals 5 (6 × 400m)" },
      Wed: { type: "easy", miles: 6, label: "Easy 6" },
      Thu: { type: "easy", miles: 5, label: "Easy 5" },
      Fri: strength("Power & stability"),
      Sat: { type: "long", miles: 14, label: "Long 14" },
      Sun: { type: "recovery", miles: 4, label: "Recovery 4" },
    },
  },
  {
    week: 4, dates: "Aug 24–30", phase: "Cutback", focus: "Cutback — half marathon tune-up race",
    days: {
      Mon: strength("Heavy"),
      Tue: { type: "easy", miles: 4, label: "Easy 4" },
      Wed: { type: "tempo", miles: 5, tempoMiles: 3, label: "Tempo 5 (3 @ threshold)" },
      Thu: { type: "easy", miles: 4, label: "Easy 4" },
      Fri: strength("Activation only (half tomorrow)"),
      Sat: { type: "halfmarathon", miles: 13.1, label: "🏁 Half Marathon — 13.1" },
      Sun: { type: "recovery", miles: 3, label: "Recovery 3" },
    },
  },
  {
    week: 5, dates: "Aug 31–Sep 6", phase: "Recovery", focus: "Off — healing heel blisters from the half",
    days: {
      Mon: rest,
      Tue: { type: "rest", miles: 0, label: "Rest — blister recovery" },
      Wed: { type: "rest", miles: 0, label: "Rest — blister recovery" },
      Thu: { type: "rest", miles: 0, label: "Rest — blister recovery" },
      Fri: { type: "rest", miles: 0, label: "Rest — blister recovery" },
      Sat: { type: "rest", miles: 0, label: "Rest — blister recovery" },
      Sun: { type: "rest", miles: 0, label: "Rest — blister recovery" },
    },
  },
  {
    week: 6, dates: "Sep 7–13", phase: "Build", focus: "Return to running — ease back in after blisters heal",
    days: {
      Mon: strength("Heavy"),
      Tue: { type: "easy", miles: 5, label: "Easy 5 + strides" },
      Wed: { type: "easy", miles: 6, label: "Easy 6" },
      Thu: { type: "easy", miles: 5, label: "Easy 5" },
      Fri: strength("Power & stability"),
      Sat: { type: "long", miles: 12, label: "Long 12" },
      Sun: { type: "recovery", miles: 3, label: "Recovery 3" },
    },
  },
  {
    week: 7, dates: "Sep 14–20", phase: "Peak", focus: "Peak endurance",
    days: {
      Mon: strength("Heavy + fast"),
      Tue: { type: "easy", miles: 6, label: "Easy 6 + strides" },
      Wed: { type: "tempo", miles: 8, tempoMiles: 6, label: "Tempo 8 (6 @ threshold)" },
      Thu: { type: "easy", miles: 5, label: "Easy 5" },
      Fri: strength("Reactive"),
      Sat: { type: "long", miles: 18, label: "Long 18" },
      Sun: { type: "recovery", miles: 4, label: "Recovery 4" },
    },
  },
  {
    week: 8, dates: "Sep 21–27", phase: "Peak", focus: "Peak week — the 20-miler",
    days: {
      Mon: strength("Heavy + fast (last heavy)"),
      Tue: { type: "easy", miles: 6, label: "Easy 6" },
      Wed: { type: "tempo", miles: 8, tempoMiles: 6, label: "Tempo 8 (6 @ threshold)" },
      Thu: { type: "easy", miles: 5, label: "Easy 5" },
      Fri: strength("Reactive"),
      Sat: { type: "recovery", miles: 4, label: "Recovery 4" },
      Sun: { type: "rest", miles: 0, label: "Rest — long run postponed" },
    },
  },
  {
    week: 9, dates: "Sep 28–Oct 4", phase: "Taper", focus: "Taper — trim volume, keep sharp (lower calf/Achilles watch)",
    days: {
      Mon: { type: "long", miles: 20, label: "Long 20 (moved from Sat)" },
      Tue: { type: "recovery", miles: 3, label: "Recovery 3 — buffer after Monday's 20" },
      Wed: { type: "tempo", miles: 6, tempoMiles: 4, label: "Tempo 6 (4 @ threshold)" },
      Thu: { type: "easy", miles: 4, label: "Easy 4" },
      Fri: strength("Taper maintenance (last loaded)"),
      Sat: { type: "rest", miles: 0, label: "Skipped — lower calf/Achilles soreness since Wed's tempo" },
      Sun: { type: "rest", miles: 0, label: "Rest — let the Achilles fully settle, no running" },
    },
  },
  {
    week: 10, dates: "Oct 5–11", phase: "Race week", focus: "Race week — protect the Achilles first, then rest, fuel, run",
    days: {
      Mon: { type: "rest", miles: 0, label: "Rest — no activation, ice/gentle calf stretch only" },
      Tue: { type: "easy", miles: 4, label: "Easy 4 — ONLY if pain-free walking + single-leg calf raise; otherwise rest" },
      Wed: { type: "easy", miles: 3, label: "Easy 3, no strides — contingent on Tuesday being pain-free" },
      Thu: { type: "shakeout", miles: 2, label: "Shakeout 2, short & easy — skip if any Achilles pain this week" },
      Fri: rest,
      Sat: { type: "race", miles: 26.2, label: "🏁 RACE — 26.2" },
      Sun: { type: "rest", miles: 0, label: "Post-race recovery" },
    },
  },
];

const pacing = {
  intro:
    "Sub-3 plan. Every range below is set so that even running its slowest pace, on every section, finishes in " +
    "about 2:59:20, already allowing for the watch measuring the course ~0.6% long and a 30-second cushion. " +
    "The course profile still suits a slightly negative-ish split around the midrace climb:",
  sections: [
    {
      range: "Miles 1–11",
      terrain: "net downhill, ~1000 ft loss",
      note: "Hold 6:23–6:33/mile. Gravity is helping, so this should feel controlled, but don't dip into the 6:00s chasing the downhill — you'll pay for it on the climb.",
    },
    {
      range: "Miles 11–17",
      terrain: "sustained climb, ~900 ft gain",
      note: "Ease to 7:12–7:32/mile. That's 40–60 sec/mile slower than the downhill and fully built into the sub-3 math. Trying to hold 6:30s here is the classic way to blow up this course.",
    },
    {
      range: "Hogsback / exposed rock spine",
      terrain: "within the climb stretch",
      note: "No pace change beyond the climb range above — keep effort smooth and controlled on the exposed footing.",
    },
    {
      range: "Miles 17–26.2",
      terrain: "net downhill, rolling",
      note: "Back to 6:28–6:38/mile. Legs will be tired from the climb; hold the range rather than hammering sub-6:20s to \"make up time\" — the time is already in the bank.",
    },
  ],
  // The same sections as numbers, for the Watch workout plan (pace as m:ss per mile). These are
  // the sub-3 ranges: the slow edges sum to ~2:59:20 over a GPS-padded 26.2.
  segments: [
    { from: 0, to: 11, lo: "6:23", hi: "6:33", terrain: "down" },
    { from: 11, to: 17, lo: "7:12", hi: "7:32", terrain: "climb" },
    { from: 17, to: 26.2, lo: "6:28", hi: "6:38", terrain: "down" },
  ],
  summary:
    "The math: middle of each range — ~6:28 for the first 11, ~7:22 up the climb, ~6:33 home — lands around " +
    "2:56–2:57. Slowest edge of every range is still ~2:59:20. Stay inside the ranges (your Watch alerts enforce " +
    "them) and sub-3 holds; the climb is where it's won or lost, so respect its range. With the Achilles this " +
    "week, run by feel first: if the calf/Achilles complains, back off — no time goal is worth a DNF.",
};

export default {
  id: "escalante-2026",
  race: "Escalante Marathon",
  start: "2026-08-03",
  raceDate: "2026-10-10",
  climbFt: 1880,
  result: { race: "Escalante Marathon", place: 1, time: "3:20:00", seconds: 3 * 3600 + 20 * 60 },
  weeks,
  pacing,
};
