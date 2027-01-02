// The Utah Valley Marathon block: 22 weeks, Mon Jan 4 – Sat June 5, 2027.
// Starts after a few very light months; strength Mon + Fri, long run Sat, easy Sunday.
//
// Rules the weeks follow (why: see METHOD below; checked when the plan was written):
// - Two hard days a week at most (Wed + Sat), never back to back. Tuesday grows into an easy
//   medium-long run.
// - Long runs grow 1 mile at a time up to 10, then by 10% or less over the longest run of the
//   30 days before. (1 mile is more than 10% early on: the price of getting back in time.)
// - Downhill running most weeks from week 6, small doses first; the last big one is 3 weeks out.
// - Mileage falls every week of the 3-week taper.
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
const DOWN = " + 6 downhill strides";
const ROWS = [
  ["Base", "Back into it: four short, easy runs", FOUNDATION, easy(3), rest(), easy(3), long(5), recovery(2)],
  ["Base", "Find your rhythm", FOUNDATION, easy(4), rest(), easy(3), long(6), recovery(3)],
  ["Base", "Five days a week, nothing hard", FOUNDATION, easy(4, " + strides"), easy(3), easy(3), long(7), recovery(3)],
  ["Cutback", "Cutback, with a 5K on Saturday to set your paces", FOUNDATION, easy(3), easy(3, " + strides"), easy(3), { type: "test", miles: 5, label: "5K time trial (5 mi with warm-up + cool-down)" }, recovery(2)],
  ["Base", "Grow the easy miles", HEAVY, easy(5), easy(5, " + strides"), easy(4), long(8), recovery(3)],
  ["Base", "First threshold miles and downhill strides", HEAVY, easy(6, DOWN), tempo(5, "2 @ threshold"), easy(4), long(9), recovery(3)],
  ["Base", "Back to double digits", HEAVY, easy(7, DOWN), tempo(6, "3 @ threshold"), easy(4), long(10), recovery(3)],
  ["Cutback", "Cutback: lighter legs before the build", HEAVY, easy(5), easy(5, " + strides"), easy(4), long(8), recovery(3)],
  ["Build", "Threshold, plus the first downhill long run", HEAVY, easy(7, " + 6 hill strides"), tempo(7, "4 @ threshold"), easy(6), long(11, "last 2 gently downhill"), recovery(4)],
  ["Build", "Speed returns", HEAVY, easy(8, DOWN), intervals(7, "5 × 800m"), easy(7), long(12, "rolling route"), recovery(4)],
  ["Build", "Longer downhill finish", HEAVY, easy(9), tempo(8, "4 @ threshold"), easy(7), long(13, "last 4 downhill"), recovery(4)],
  ["Checkpoint", "Checkpoint 1: 10K test on Saturday", ["Heavy", "Activation only (test tomorrow)"], easy(6, " + strides"), easy(6), easy(5), { type: "test", miles: 10, label: "10K test (10 mi with warm-up + cool-down)" }, recovery(5)],
  ["Build", "Marathon pace joins the long run", HEAVY, easy(10, DOWN), tempo(9, "5 @ threshold"), easy(7), long(14, "5 @ marathon pace"), recovery(4)],
  ["Build", "Speed, then a downhill finish", HEAVY, easy(11), intervals(9, "5 × 1000m"), easy(7), long(15, "last 5 downhill"), recovery(5)],
  ["Build", "Marathon pace over hills, like miles 7–12", HEAVY, easy(10, DOWN), tempo(10, "2 × 2.5 mi @ threshold"), easy(8), long(16.5, "8 @ marathon pace, rolling"), recovery(5)],
  ["Checkpoint", "Checkpoint 2: half marathon tune-up on Saturday", ["Heavy", "Activation only (half tomorrow)"], easy(7, " + strides"), easy(8), easy(5), { type: "halfmarathon", miles: 15, label: "🏁 Half tune-up (13.1 + warm-up)" }, recovery(5)],
  ["Peak", "Recover early, then long and downhill", POWER, easy(10), easy(10, " + strides"), easy(8), long(18, "last 6 downhill"), recovery(5)],
  ["Peak", "Rehearse the course: early and downhill", POWER, easy(11), tempo(10, "5 @ threshold"), easy(8), long(19.5, "downhill rehearsal, last 4 @ marathon pace"), recovery(5)],
  ["Peak", "Peak week: longest run, 3 weeks out", POWER, easy(12), intervals(9, "4 × 1000m"), easy(8), long(21, "10 @ marathon pace, downhill"), recovery(5)],
  ["Taper", "Taper: trim volume, keep the rhythm", ["Heavy + fast (last heavy)", "Reactive"], easy(9, " + strides"), tempo(9, "4 @ threshold"), easy(6), long(14, "flat or soft ground"), recovery(4)],
  ["Taper", "Sharpen and rest", [null, "Taper maintenance (last loaded)"], easy(6, " + strides"), tempo(7, "3 @ marathon pace"), easy(4), long(10), recovery(3)],
  ["Race week", "Race week: rest, fuel, run", ["Activation (optional)", null], easy(5, " + strides"), easy(4, ", 2 @ marathon pace"), { type: "shakeout", miles: 3, label: "Shakeout 3" }, { type: "race", miles: 26.2, label: "🏁 RACE — 26.2" }, rest("Post-race recovery")],
];

const weeks = ROWS.map(([phase, focus, [mon, fri], Tue, Wed, Thu, Sat, Sun], i) => ({
  week: i + 1, dates: weekDates(i), phase, focus,
  days: { Mon: mon ? strength(mon) : rest(), Tue, Wed, Thu, Fri: fri ? strength(fri) : rest(), Sat, Sun },
}));

// Height in feet at the start and then each kilometre (the last point is the finish), from the
// GoAndRace table for the 2026 course. It's smoothed, and its total drop is ~85 ft more than the
// race's official 1,444 ft, so it's good for the shape of the course, not for exact heights.
const METRES = [
  1854, 1828, 1803, 1775, 1750, 1731, 1716, 1704, 1691, 1683, 1670, 1665, 1677, 1694, 1695, 1680, 1635, 1631, 1641, 1645, 1618, 1612,
  1602, 1605, 1592, 1597, 1585, 1571, 1546, 1534, 1522, 1510, 1493, 1476, 1469, 1455, 1443, 1434, 1432, 1422, 1409, 1397, 1389, 1388,
];
const course = {
  profile: METRES.map((m, km) => ({ mi: Math.min(km, 42.195) / 1.609344, ft: Math.round(m / 0.3048) })),
  // Official aid stations (race FAQ). Water and sports drink at all of them.
  aid: [3, 5, 7, 9, 11, 12.8, 15, 17.4, 19.4, 21, 23, 24, 25],
  gels: [7, 12.8, 19.4],
  fruit: [11, 15, 21, 24],
  source: { label: "GoAndRace, 2026 course", url: "https://www.goandrace.com/en/map/2026/06/utah-valley-marathon-2026-provo-course-map-1.php" },
};

// Paces here set the SHAPE of the race; utils/watchPlan.js scales them to the chosen goal. They
// give back less on the downhills than the grade would allow, to spare the quads for the last 9.
const pacing = {
  intro:
    "Even effort, not even pace. About 40% of the drop comes in the first 7 miles, the climbs are at 7–9 and 10–12, " +
    "and the last 9 miles fall gently on tired legs. The watch plan turns these sections into exact paces for your goal.",
  sections: [
    { range: "Start to 6.8", terrain: "Wallsburg, ~620 ft down, steepest at the start", note: "Hold back. It should feel too easy for 3 miles. Quick, short steps; don't brake, don't bank time." },
    { range: "Miles 6.8–8.7", terrain: "the climbs by Deer Creek, ~100 ft up", note: "Let the pace slow by about 20 seconds a mile and keep the effort the same." },
    { range: "Miles 8.7–9.9", terrain: "steep drop, ~200 ft", note: "The hardest mile on your quads. Fast feet, slight lean from the ankles, no racing it." },
    { range: "Miles 9.9–11.8", terrain: "rolling, slightly up", note: "Settle back to effort. Runners report more small hills here than the chart shows." },
    { range: "Miles 11.8–17.4", terrain: "down Provo Canyon, past Bridal Veil Falls", note: "Your rhythm miles. Expect one or two short rises around 15–16 before the road drops again." },
    { range: "Miles 17.4–26.2", terrain: "out of the canyon and down University Ave, ~520 ft", note: "The race. A steady gentle downhill, warmer and more exposed. Hold pace to 20, then use whatever the quads have left." },
  ],
  segments: [
    { from: 0, to: 6.8, pace: "6:22", terrain: "down", cue: "Start easy — hold back" },
    { from: 6.8, to: 8.7, pace: "6:41", terrain: "climb", cue: "Climb starts — ease off to the climb pace" },
    { from: 8.7, to: 9.9, pace: "6:16", terrain: "down", cue: "Steep downhill — quick feet, no braking" },
    { from: 9.9, to: 11.8, pace: "6:32", terrain: "climb", cue: "Rolling, slightly up — settle" },
    { from: 11.8, to: 17.4, pace: "6:21", terrain: "down", cue: "Canyon downhill — find your rhythm" },
    { from: 17.4, to: 26.2, pace: "6:24", terrain: "down", cue: "Final 9 — hold the range" },
  ],
  summary: "Aim for the middle of each range. Adjust the goal on the Paces page after each checkpoint; these paces follow it.",
};

// Why the block looks the way it does, shown on the Calendar page.
const method = [
  { title: "Mostly easy miles", text: "More than four miles in five are easy. In data from 119,000 marathoners, faster runners did more easy running, not more hard running.", source: { label: "Study", url: "https://uhra.herts.ac.uk/id/eprint/11487/" } },
  { title: "Two hard days, never in a row", text: "Wednesday is threshold or intervals. Saturday rotates between marathon pace and downhill finishes." },
  { title: "Long runs grow slowly", text: "One mile at a time up to 10, then 10% or less. In 5,200 runners, a run more than 10% longer than their longest of the past 30 days came with a 64% higher injury rate, so if the early weeks leave you sore, repeat one before moving on.", source: { label: "Study", url: "https://blogs.bmj.com/bjsm/?p=11751" } },
  { title: "Downhill, little and often", text: "Ten downhill sessions cut quad soreness in a small study; five weren't clearly enough. So short downhill strides start in week 6 and long downhill finishes in week 9.", source: { label: "Study", url: "https://researchonline.ljmu.ac.uk/id/eprint/24976/" } },
  { title: "Practice on the course", text: "The paved Provo River Trail follows the lower canyon: climb easy, turn around, run the downhill finish. A rockslide closed part of it by Bridal Veil Falls in October 2026, so check what's open first. Stay off US-189.", source: { label: "Trail guide", url: "https://railtraillife.com/provo-river-parkway-guide/" } },
  { title: "Heavy lifting stays", text: "Heavy strength work improves running economy, most clearly at faster paces like yours.", source: { label: "Review", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC11052887/" } },
  { title: "A strict 3-week taper", text: "Across 158,000 runners, steady 3-week tapers went with finishes about 2.6% faster than minimal ones.", source: { label: "Study", url: "https://www.frontiersin.org/articles/10.3389/fspor.2021.735220" } },
];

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
  course,
  method,
};
