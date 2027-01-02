import { useState, useMemo } from "react";
import { BLOCK, RACE_PACING } from "../data/plan.js";
import { useGoal } from "../hooks/useGoal.js";
import { RACE_GEL } from "../data/nutrition.js";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import { buildWatchPlan, fmtClock, planAsText, GEL_INTERVALS } from "../utils/watchPlan.js";

const RACE_MI = 26.2;
const pct = (mi) => `${(mi / RACE_MI) * 100}%`;

// Race-day plan for the Apple Watch: the course as segments that end where something happens
// (gel, climb, finish), each with a pace alert — so the wrist does the coaching and the phone
// stays in the pocket.
export default function WatchPlanCard() {
  const [stored, setGelEvery] = useLocalStorage("orca.watchPlan.gelMin.v3", RACE_GEL.everyMin); // v3: drop choices saved under the old 25-min default
  const gelEvery = GEL_INTERVALS.includes(stored) ? stored : RACE_GEL.everyMin;
  const [goal] = useGoal();
  const [copied, setCopied] = useState(false);
  const plan = useMemo(() => buildWatchPlan(RACE_PACING.segments, { goalSeconds: goal, gelEveryMin: gelEvery, gel: RACE_GEL, aid: BLOCK.course?.aid }), [gelEvery, goal]);
  const f = plan.fuel;
  const fmtPace = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(planAsText(plan, gelEvery, goal));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked — the table is still there to read */
    }
  }

  return (
    <div className="card watch-plan">
      <div className="card-row">
        <h2>⌚ Race Watch Plan</h2>
        <span className="week-total">≈ <b>{fmtClock(plan.expectedSec)}</b> expected</span>
      </div>
      <div className="sub">
        Your race as an Apple Watch custom workout. Each segment ends where something happens, so your wrist buzzes
        for every gel and every terrain change, with a pace alert if you drift. Set it up once; the phone stays put away.
      </div>

      <div className="wp-lock">
        <b>Goal {fmtClock(goal)}.</b> The middle of the pace range finishes in <b>{fmtClock(plan.expectedSec)}</b>; its slow
        edge is {fmtClock(plan.slowEdgeSec)}. That allows for your watch measuring ~0.6% long (tangents, GPS). Keep{" "}
        <b>Auto-Pause off</b> so aid-station stops still count.
      </div>

      <div className="wp-controls">
        <div className="phase-picker" role="radiogroup" aria-label="Gel spacing">
          {GEL_INTERVALS.map((m) => (
            <button key={m} className={`phase-pill ${m === gelEvery ? "active" : ""}`} onClick={() => setGelEvery(m)} role="radio" aria-checked={m === gelEvery}>
              Gel every {m} min
            </button>
          ))}
        </div>
      </div>

      {/* Course strip: terrain sections with gel markers */}
      <div className="wp-strip" aria-label="Course sections and gel points">
        {plan.sections.map((s) => (
          <div key={s.from} className={`wp-sec ${s.terrain}`} style={{ left: pct(s.from), width: pct(s.to - s.from) }} title={`Miles ${s.from}–${s.to}: ${fmtPace(s.lo)}–${fmtPace(s.hi)}`}>
            <span>{{ climb: "⛰", down: "↘" }[s.terrain] || ""}{s.len >= 5 && ` ${fmtPace(s.lo)}–${fmtPace(s.hi)}`}</span>
          </div>
        ))}
        {plan.gels.map((mi, i) => (
          <div key={i} className="wp-gel" style={{ left: pct(mi) }} title={`Gel #${i + 1} at mile ${mi.toFixed(1)}`}>
            <i>⚡</i><em>{mi.toFixed(1)}</em>
          </div>
        ))}
      </div>
      <div className="wp-axis"><span>Start</span><span>Mile 13.1</span><span>26.2</span></div>

      {f && (
        <div className="wp-fuel">
          <div><span className="lbl">Gels</span><b>{f.count}</b><span className="lbl">+ {f.pre} pre-start · carry {f.count + f.pre + 1}</span></div>
          <div><span className="lbl">Carbs</span><b>{Math.round(f.carbsPerHour)} g/h</b><span className="lbl">{f.carbsG} g incl. pre-start · build toward 60 if long runs go well</span></div>
          <div><span className="lbl">Sodium</span><b>{Math.round(f.sodiumPerHour)} mg/h</b><span className="lbl">from the gels · chews only for heat or cramps</span></div>
        </div>
      )}
      {f && (
        <ol className="wp-routine">
          <li><b>10–15 min before:</b> 1 gel with a few sips of water.</li>
          <li><b>Every gel buzz:</b> you're at an aid station. 1 gel + several good swallows of plain water. They fall about every {gelEvery} min, skipping the stations on the climbs.</li>
          <li><b>Sports drink:</b> only in place of a gel, never on top of one.</li>
          <li><b>Stomach turning?</b> Slow down, water only for 15 minutes, skip that gel.</li>
        </ol>
      )}

      <div className="wp-steps">
        {plan.steps.map((s) => (
          <div className={`wp-step ${s.kind}`} key={s.n}>
            <div className="wp-step-row">
              <span className="wp-step-n">{s.n}</span>
              <b className="wp-mile">{s.to.toFixed(1)} mi</b>
              <span className="wp-step-pace">{s.paceLo}–{s.paceHi}/mi</span>
            </div>
            <div className="wp-setup">Watch step: {s.miles.toFixed(2)} mi</div>
            <div className="wp-step-then">{s.kind === "gel" ? "⚡ " : s.kind === "finish" ? "🏁 " : s.then.startsWith("Climb") ? "⛰ " : "↘ "}{s.then}</div>
          </div>
        ))}
      </div>

      <div className="section-title">Set it up on your Watch (about 5 minutes, the night before)</div>
      <ol className="wp-howto">
        <li>Open <b>Workout</b> on the Watch, scroll to <b>Outdoor Run</b>, tap <b>⋯</b> → <b>Create Workout</b> → <b>Custom</b>.</li>
        <li>Set <b>Warmup</b> and <b>Cooldown</b> to off (or skip them).</li>
        <li>For each row above, add a <b>Work</b> step: Goal = <b>Distance</b> (the small "Watch step" miles under each mile marker), Alert = <b>Pace range</b> (the pace shown). No recovery steps.</li>
        <li>Name it <b>"Race"</b>. On race morning: Workout → Outdoor Run → ⋯ → <b>Race</b> → Start.</li>
      </ol>
      <div className="btn-row">
        <button className="btn small" onClick={copy}>{copied ? "Copied ✓" : "Copy plan as text"}</button>
      </div>
      <div className="hint" style={{ marginTop: 10 }}>
        Menu names can differ slightly between watchOS versions. A web app can't send workouts to the Watch directly
        (only native iPhone apps can), which is why this is a card you follow once.
      </div>
    </div>
  );
}
