// Turns what the Shortcut sends into one summary per day.
//
// Shortcuts can only drop a list into a request as text, one item per line. So each measurement
// arrives as matching lists: sleep (stages), sleep_start, sleep_end; hrv, hrv_date; rhr, rhr_date;
// weight, weight_date. Line 5 of one goes with line 5 of the others.

const HOUR = 3600000, DAY = 24 * HOUR;
const MAX_LINES = 5000;

const lines = (v) => (Array.isArray(v) ? v.map(String) : v == null ? [] : String(v).split(/\r?\n/)).map((s) => s.trim()).filter(Boolean).slice(0, MAX_LINES);

// A date as Shortcuts writes it, in either its ISO 8601 or its everyday format. `wall` is the clock
// time where the phone was (so a night belongs to the right date); `abs` is for measuring durations.
export function parseDate(text) {
  const iso = text.match(/^(\d{4})-(\d\d)-(\d\d)[T ](\d\d):(\d\d)(?::(\d\d))?(?:\.\d+)?\s*(Z|[+-]\d\d:?\d\d)?$/);
  if (iso) {
    const [, y, mo, d, h, mi, s = "0", zone] = iso;
    const wall = Date.UTC(+y, mo - 1, +d, +h, +mi, +s);
    const off = zone && zone !== "Z" ? (zone[0] === "-" ? -1 : 1) * (+zone.slice(1, 3) * 60 + +zone.slice(-2)) : 0;
    return { wall, abs: wall - off * 60000 };
  }
  const plain = text.replace(/[\u202f\u00a0]/g, " ").replace(/\s+at\s+/i, " ").replace(/^[A-Za-z]+day,\s*/, "");
  const ms = Date.parse(`${plain} UTC`);
  return isNaN(ms) ? null : { wall: ms, abs: ms };
}
const dayOf = (wall) => new Date(wall).toISOString().slice(0, 10);

const number = (text) => {
  const m = String(text).replace(/(\d),(\d)/, "$1.$2").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : NaN;
};

function stageOf(text) {
  const t = text.toLowerCase();
  if (t.includes("bed")) return "inBed";
  if (t.includes("awake")) return "awake";
  if (t.includes("deep")) return "deep";
  if (t.includes("rem")) return "rem";
  if (t.includes("core")) return "core";
  return t.includes("asleep") ? "asleep" : null;
}

// Minutes covered by a set of intervals, counting overlaps (iPhone and Watch both recording) once.
function covered(segments) {
  let total = 0, end = -Infinity;
  for (const s of [...segments].sort((a, b) => a.from.abs - b.from.abs)) {
    if (s.to.abs <= end) continue;
    total += s.to.abs - Math.max(end, s.from.abs);
    end = s.to.abs;
  }
  return Math.round(total / 60000);
}

// Nights: segments of sleep with less than three hours between them, filed under the day you woke.
function nights(segments) {
  const groups = [];
  let end = -Infinity;
  for (const s of segments.filter((x) => x.stage !== "inBed").sort((a, b) => a.from.abs - b.from.abs)) {
    if (s.from.abs - end > 3 * HOUR) groups.push([]);
    groups[groups.length - 1].push(s);
    end = Math.max(end, s.to.abs);
  }
  return groups.map((g) => {
    const asleep = g.filter((s) => s.stage !== "awake"), of = (k) => covered(g.filter((s) => s.stage === k));
    if (!asleep.length) return null;
    const last = asleep.reduce((a, b) => (b.to.abs > a.to.abs ? b : a));
    return {
      date: dayOf(last.to.wall), from: asleep[0].from, to: last.to,
      sleep: {
        asleep: covered(asleep), core: of("core"), deep: of("deep"), rem: of("rem"), awake: of("awake"),
        from: new Date(asleep[0].from.wall).toISOString().slice(0, 16), to: new Date(last.to.wall).toISOString().slice(0, 16),
      },
    };
  }).filter(Boolean);
}

export function parseUpload(body, now = Date.now()) {
  const days = {}, day = (d) => (days[d] ??= {});
  const skipped = { lines: 0, example: null };
  const skip = (text) => { skipped.lines++; skipped.example ??= String(text).slice(0, 60); };
  const recent = (d) => d && d.abs > now - 400 * DAY && d.abs < now + DAY;

  const stages = lines(body.sleep), from = lines(body.sleep_start), to = lines(body.sleep_end), segments = [];
  // Lists that don't line up would pair stages with the wrong times; better to say so.
  const uneven = [["sleep", stages, from, to], ["hrv", lines(body.hrv), lines(body.hrv_date)], ["rhr", lines(body.rhr), lines(body.rhr_date)], ["weight", lines(body.weight), lines(body.weight_date)]]
    .filter(([, ...lists]) => lists.some((l) => l.length !== lists[0].length)).map(([name]) => name);
  if (!uneven.includes("sleep")) {
    stages.forEach((text, i) => {
      const s = { stage: stageOf(text), from: parseDate(from[i]), to: parseDate(to[i]) };
      const ms = s.to && s.from ? s.to.abs - s.from.abs : 0;
      if (s.stage && recent(s.from) && ms > 0 && ms < 16 * HOUR) segments.push(s);
      else skip(`${text}, ${from[i]}`);
    });
  }
  const slept = nights(segments);
  for (const n of slept) if (!(days[n.date]?.sleep?.asleep >= n.sleep.asleep)) day(n.date).sleep = n.sleep; // the night, not the nap

  const readings = (name, min, max, convert = (v) => v) => {
    if (uneven.includes(name)) return [];
    const dates = lines(body[`${name}_date`]);
    return lines(body[name]).map((text, i) => ({ v: convert(number(text), text), at: parseDate(dates[i]), text: `${text}, ${dates[i]}` }))
      .filter((r) => (r.v >= min && r.v <= max && recent(r.at)) || skip(r.text))
      .sort((a, b) => a.at.abs - b.at.abs);
  };
  const byDay = (list) => list.reduce((m, r) => m.set(dayOf(r.at.wall), [...(m.get(dayOf(r.at.wall)) || []), r]), new Map());

  // HRV swings with what you're doing, so use the readings from during sleep when there are any.
  for (const [d, list] of byDay(readings("hrv", 3, 350))) {
    const night = slept.find((n) => n.date === d && n.sleep === days[d]?.sleep);
    const asleep = night ? list.filter((r) => r.at.abs >= night.from.abs && r.at.abs <= night.to.abs) : [];
    const use = asleep.length ? asleep : list;
    day(d).hrv = { ms: Math.round(use.reduce((a, r) => a + r.v, 0) / use.length), n: use.length };
  }
  for (const [d, list] of byDay(readings("rhr", 25, 140))) day(d).rhr = Math.round(list[list.length - 1].v);
  const pounds = (v, text) => (/kg/i.test(text) ? v * 2.20462 : v);
  for (const [d, list] of byDay(readings("weight", 60, 600, pounds))) day(d).weight = Math.round(list[list.length - 1].v * 10) / 10;

  return { days, uneven, skipped };
}
