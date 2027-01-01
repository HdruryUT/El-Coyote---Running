// The Utah Valley Marathon block: 22 weeks, Mon Jan 4 – Sat June 5, 2027.
// Starts from under 20 miles a week; strength Mon + Fri, long run Sat, easy Sunday.
// Paces shown in the app come from CURRENT fitness, not the goal; the goal is checked at the
// 10K test (week 12) and the half tune-up (week 16).

const START = "2027-01-04";

const rest = (label = "Rest") => ({ type: "rest", miles: 0, label });
const strength = (label) => ({ type: "strength", miles: 0, label: `Strength — ${label}` });
const easy = (miles, extra = "") => ({ type: "easy", miles, label: `Easy ${miles}${extra}` });
const tempo = (miles, detail) => ({ type: "tempo", miles, label: `Tempo ${miles} (${detail})` });
const intervals = (miles, detail) => ({ type: "intervals", miles, label: `Intervals ${miles} (${detail})` });
const long = (miles, detail) => ({ type: "long", miles, label: `Long ${miles}${detail ? ` (${detail})` : ""}` });
const recovery = (miles) => ({ type: "recovery", miles, label: `Recovery ${miles}` });

const shortDate = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
function weekDates(i) {
  const a = new Date(`${START}T00:00:00`), b = new Date(a);
  a.setDate(a.getDate() + i * 7);
  b.setDate(b.getDate() + i * 7 + 6);
  return `${shortDate(a)}–${a.getMonth() === b.getMonth() ? b.getDate() : shortDate(b)}`;
}

const FOUNDATION = ["Foundation A", "Foundation B"];
const HEAVY = ["Heavy", "Power & stability"];
const POWER = ["Heavy + fast", "Reactive"];

// [phase, focus, [Mon, Fri] strength, Tue, Wed, Thu, Sat, Sun]
const ROWS = [
  ["Base", "Ease in: every run conversational", FOUNDATION, easy(4), easy(3), easy(3), long(7), recovery(3)],
  ["Base", "Find your rhythm", FOUNDATION, easy(4, " + strides"), easy(4), easy(3), long(9), recovery(3)],
  ["Base", "Back to double digits", FOUNDATION, easy(4, " + strides"), easy(5), easy(4), long(10), recovery(3)],
  ["Cutback", "Cutback: absorb the first three weeks", FOUNDATION, easy(4), easy(3, " + strides"), easy(3), long(8), recovery(3)],
  ["Base", "First gentle quality", HEAVY, easy(5, " + strides"), tempo(5, "2 @ threshold"), easy(4), long(11), recovery(3)],
  ["Base", "Grow the long run", HEAVY, easy(5, " + strides"), tempo(6, "3 @ threshold"), easy(5), long(12), recovery(3)],
  ["Base", "Biggest base week", HEAVY, easy(6, " + strides"), tempo(7, "2 × 2 mi @ threshold"), easy(5), long(13), recovery(3)],
  ["Cutback", "Cutback: lighter legs before the build", HEAVY, easy(5), easy(5, " + strides"), easy(4), long(10), recovery(3)],
  ["Build", "Threshold, plus gentle downhills", HEAVY, easy(6, " + 6 hill strides"), tempo(7, "4 @ threshold"), easy(6), long(14, "last 3 gently downhill"), recovery(4)],
  ["Build", "Speed returns", HEAVY, intervals(7, "6 × 800m"), tempo(8, "4 @ threshold"), easy(6), long(15, "rolling route"), recovery(4)],
  ["Build", "Biggest week so far", HEAVY, intervals(7, "5 × 1000m"), tempo(9, "5 @ threshold"), easy(7), long(16, "last 4 downhill"), recovery(4)],
  ["Checkpoint", "Checkpoint 1: 10K test on Saturday", ["Heavy", "Activation only (test tomorrow)"], easy(6, " + strides"), easy(7), easy(5), { type: "test", miles: 10, label: "10K test (10 mi with warm-up + cool-down)" }, recovery(6)],
  ["Build", "Marathon-pace work begins", HEAVY, easy(7, " + strides"), tempo(9, "6 @ marathon pace"), easy(8), long(17), recovery(4)],
  ["Build", "Longer at marathon pace", HEAVY, intervals(8, "5 × 1000m"), tempo(10, "7 @ marathon pace"), easy(8), long(18, "last 4 downhill"), recovery(4)],
  ["Build", "Hold the volume", HEAVY, intervals(9, "4 × 1 mi"), tempo(11, "8 @ marathon pace"), easy(8), long(18, "6 @ marathon pace"), recovery(5)],
  ["Checkpoint", "Checkpoint 2: half marathon tune-up on Saturday", ["Heavy", "Activation only (half tomorrow)"], easy(7, " + strides"), easy(8), easy(5), { type: "halfmarathon", miles: 15, label: "🏁 Half tune-up (13.1 + warm-up)" }, recovery(5)],
  ["Peak", "Recover early, then long and downhill", POWER, easy(9), tempo(11, "7 @ marathon pace"), easy(9), long(18, "last 6 downhill"), recovery(5)],
  ["Peak", "The first 20", POWER, easy(9, " + strides"), tempo(11, "6 @ threshold"), easy(9), long(20, "downhill, rehearse fueling"), recovery(5)],
  ["Peak", "Peak week: longest run, 3 weeks out", POWER, easy(9), tempo(11, "8 @ marathon pace"), easy(9), long(21, "8 @ marathon pace, downhill"), recovery(5)],
  ["Taper", "Taper: trim volume, keep the rhythm", ["Heavy + fast (last heavy)", "Reactive"], easy(8, " + strides"), tempo(10, "5 @ threshold"), easy(6), long(14), recovery(4)],
  ["Taper", "Sharpen and rest", [null, "Taper maintenance (last loaded)"], easy(6, " + strides"), tempo(7, "3 @ marathon pace"), easy(4), long(10), recovery(3)],
  ["Race week", "Race week: rest, fuel, run", ["Activation (optional)", null], easy(5, " + strides"), easy(4, ", 2 @ marathon pace"), { type: "shakeout", miles: 3, label: "Shakeout 3" }, { type: "race", miles: 26.2, label: "🏁 RACE — 26.2" }, rest("Post-race recovery")],
];

const weeks = ROWS.map(([phase, focus, [mon, fri], Tue, Wed, Thu, Sat, Sun], i) => ({
  week: i + 1, dates: weekDates(i), phase, focus,
  days: { Mon: mon ? strength(mon) : rest(), Tue, Wed, Thu, Fri: fri ? strength(fri) : rest(), Sat, Sun },
}));

// Even effort until there's a mile-by-mile profile of the course to shape it with.
const pacing = {
  provisional: true,
  intro:
    "Even pace from start to finish. This is provisional: the race publishes a 1,444 ft net drop, but the plan " +
    "doesn't have a mile-by-mile profile yet, so climbs and steep drops aren't built in.",
  sections: [
    { range: "First 3 miles", terrain: "cold legs, usually fast", note: "Slow edge of the range. Going out too fast downhill costs more than it gains." },
    { range: "Miles 3–20", terrain: "settle in", note: "Middle of the range. Short quick steps on the descents, no braking." },
    { range: "Miles 20–26.2", terrain: "the race", note: "Hold the range. If the quads feel good at 20, drift to the fast edge." },
  ],
  segments: [{ from: 0, to: 26.2, pace: "6:24", terrain: "even" }],
  summary: "Aim for the middle of the range. Adjust the goal on the Paces page after each checkpoint.",
};

export default {
  id: "utah-valley-2027",
  race: "Utah Valley Marathon",
  start: START,
  raceDate: "2027-06-05",
  startTime: "6:00 AM",
  dropFt: 1444,
  goalSeconds: 2 * 3600 + 48 * 60,
  // Flat-course equivalents (Riegel, same as utils/paces.js) for each possible goal.
  checkpoints: [
    { week: 12, date: "2027-03-27", name: "10K test", miles: 6.21371 },
    { week: 16, date: "2027-04-24", name: "Half tune-up", miles: 13.1094 },
  ],
  result: null,
  weeks,
  pacing,
};
