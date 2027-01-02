// What to do before and after each kind of run, shown on the Calendar page. Items are
// [name, amount, how]. Before: moving, not holding stretches. After: bring the effort down, then
// short, gentle holds.

const SWINGS = ["Leg swings", "10 each way", "Front to back, then side to side, each leg. Hold a wall."];
const LUNGES = ["Walking lunges", "8 each leg", "Slow and tall. Wakes up the quads and hips."];
const CALVES = ["Calf raises", "15", "Full range, both feet. Gets the calves and Achilles ready."];
const SKIPS = ["A-skips", "2 × 20 yd", "Knees up, quick light feet."];
const STRIDES = ["Strides", "4 × 20 sec", "Build to fast but relaxed. Walk back between them."];

const CALF_STRETCH = ["Calf stretch", "30 sec × 2", "Each leg against a wall: once with the knee straight, once bent."];
const HIP = ["Hip flexor stretch", "30 sec each", "Half-kneeling, squeeze the back glute, hips forward."];
const HAMSTRING = ["Hamstring stretch", "30 sec each", "Heel on a low step, hinge forward, back flat."];
const QUAD = ["Quad stretch", "30 sec each", "Standing, heel toward your glute, knees together."];
const walk = (amount, how = "Let your breathing settle before you stop.") => ["Walk", amount, how];

const EASY = {
  before: { time: "5 min", items: [["Brisk walk", "2 min", "Or walk to where you start."], SWINGS, LUNGES, CALVES, ["First mile slow", "1 mi", "Slower than your target pace. Let it come to you."]] },
  after: { time: "8 min", items: [walk("3 min"), CALF_STRETCH, HIP, HAMSTRING, QUAD] },
};
const HARD = {
  before: { time: "20 min", items: [["Easy running", "1–2 mi", "Part of the day's miles, not extra."], SWINGS, LUNGES, SKIPS, STRIDES] },
  after: { time: "20 min", items: [["Easy running", "1–2 mi", "Part of the day's miles. Truly slow."], walk("3 min"), CALF_STRETCH, HIP, HAMSTRING] },
};
const LONG = {
  before: { time: "6 min", items: [["Brisk walk", "2 min", "Good time for a last sip of water."], SWINGS, LUNGES, CALVES, ["First 2 miles slow", "2 mi", "Slower than your target pace, even if you feel great."]] },
  after: { time: "15 min", items: [walk("5–10 min", "Don't sit down right away."), ["Eat and drink", "Within an hour", "Carbs, some protein, and water."], CALF_STRETCH, HIP, HAMSTRING] },
};
const DOWNHILL = {
  before: LONG.before,
  after: { time: "15 min", items: [LONG.after.items[0], LONG.after.items[1], CALF_STRETCH, HIP, ["Go easy on the quads", "1–2 days", "Sore is normal after downhills. Skip deep quad stretches and take stairs slowly."]] },
};
const RECOVERY = {
  before: { time: "3 min", items: [["Walk", "2 min", "Loosen up after yesterday."], SWINGS, CALVES] },
  after: { time: "10 min", items: [walk("3 min"), CALF_STRETCH, HIP, ["Foam roll", "5 min", "Calves, quads and glutes. Light pressure."]] },
};
const RACE = {
  before: { time: "10 min", items: [["Walk and easy jog", "5 min", "Keep your warm layer on until the last minute."], SWINGS, CALVES, ["Short strides", "2 × 15 sec", "Relaxed. Save everything else for the race."]] },
  after: { time: "First hour", items: [walk("10 min", "Keep moving, even slowly."), ["Eat and drink", "Within 45 min", "Carbs, protein and fluids."], ["Get warm and dry", "", "Change your shirt and shoes."], ["Skip deep stretching", "1–2 days", "Your muscles are damaged. Gentle walking helps more."]] },
};

const BY_TYPE = { easy: EASY, shakeout: EASY, recovery: RECOVERY, long: LONG, tempo: HARD, intervals: HARD, test: HARD, halfmarathon: HARD, race: RACE };

// The routine for a planned day, or null when there's no run.
export function routineFor(day) {
  if (!day || !(day.miles > 0)) return null;
  if (day.type === "long" && /downhill/.test(day.label)) return DOWNHILL;
  return BY_TYPE[day.type] || EASY;
}
