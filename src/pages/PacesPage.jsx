import { useState } from "react";
import { BLOCK, RACE_NAME } from "../data/plan.js";
import { effortFromActivities } from "../services/strava.js";
import { zonePace, fmtPace, fmtDuration, effortFromManual, riegelPredict, DISTANCE_PRESETS } from "../utils/paces.js";
import { dateKey } from "../utils/log.js";
import { useGoal } from "../hooks/useGoal.js";
import PageHeader, { Segmented } from "../components/ui/PageHeader.jsx";
import GlassCard from "../components/ui/GlassCard.jsx";

const ZONE_ORDER = ["recovery", "easy", "long", "marathon", "tempo", "tenk", "intervals"];
const MARATHON_MI = 26.2188;
const GOALS = [BLOCK.goalSeconds, 2 * 3600 + 55 * 60, 3 * 3600 - 1, 3 * 3600 + 10 * 60];
const goalName = (s) => (s === 3 * 3600 - 1 ? "Sub-3" : fmtDuration(s).replace(/:00$/, ""));
const MARATHON_PRESET = DISTANCE_PRESETS.findIndex((p) => p.label === "Marathon");

export default function PacesPage({ now, zones, effort, onSetEffort, activities, goTo }) {
  const [goal, setGoal] = useGoal();
  const [status, setStatus] = useState(null);
  const [presetIdx, setPresetIdx] = useState(MARATHON_PRESET);
  const [customMiles, setCustomMiles] = useState("");
  const [timeStr, setTimeStr] = useState("3:10:00");
  const gap = zones ? zones.marathonSeconds - goal : null;

  // After a checkpoint, if the goal is well out of reach of current fitness, point to the nearest
  // one that isn't. It's only a suggestion.
  const checked = BLOCK.checkpoints.some((c) => c.date < dateKey(now));
  const suggested = checked && zones && zones.marathonSeconds > goal * 1.02
    ? GOALS.find((g) => zones.marathonSeconds <= g * 1.02) ?? GOALS[GOALS.length - 1] : null;

  function fromStrava() {
    try {
      const { effort: e } = effortFromActivities(activities);
      onSetEffort(e);
      setStatus({ type: "info", msg: `Paces set from "${e.name}" (${e.miles.toFixed(1)} mi).` });
    } catch (err) {
      setStatus({ type: "warn", msg: err.message });
    }
  }

  function applyManual(ev) {
    ev.preventDefault();
    const preset = DISTANCE_PRESETS[presetIdx];
    const e = effortFromManual(preset.miles ?? Number(customMiles), timeStr, "manual");
    if (!e) return setStatus({ type: "warn", msg: "That doesn't look right. Enter a distance and a time like 1:45:00." });
    onSetEffort(e);
    setStatus({ type: "info", msg: `Paces set from ${preset.miles ? preset.label.toLowerCase() : `${e.miles} miles`} in ${timeStr}.` });
  }

  return (
    <>
      <PageHeader
        context="Paces + goal"
        lead={zones ? `${fmtDuration(zones.marathonSeconds)} today.` : "No paces yet."}
        rest={zones ? `${goalName(goal)} is the goal.` : "Add a recent run."}
        facts={zones ? [`${fmtPace(zones.marathonPace)}/mi predicted`, `${fmtPace(goal / MARATHON_MI)}/mi needed`, effort?.name ? `From "${effort.name}"` : `From your ${effort.miles.toFixed(1)}-mile effort`] : []}
      />
      {status && <div className={`banner ${status.type}`} role="status">{status.msg}</div>}

      <GlassCard title="Training paces" pill="min / mile" note="Built from what you can run now, not from the goal. Training at goal pace too soon is how blocks go wrong.">
        {zones ? (
          <div className="zones-grid">
            {ZONE_ORDER.map((k) => {
              const p = zonePace(zones, k);
              return <div className="zone" key={k}><span>{k === "marathon" ? "Marathon, current" : p.label}</span><b>{p.text}</b></div>;
            })}
          </div>
        ) : <p>Enter a recent race below and every workout in the plan gets a target pace.</p>}
      </GlassCard>

      <div className="grid two">
        <GlassCard title={`Goal for ${RACE_NAME}`} pill={gap == null ? null : gap <= 0 ? "On track" : `${fmtDuration(gap).replace(/^0:/, "")} to find`}>
          <Segmented label="Goal time" options={GOALS.map((g) => ({ id: g, label: goalName(g) }))} value={goal} onChange={setGoal} />
          {suggested && suggested !== goal && (
            <div className="callout">Going by your current paces, <b>{goalName(suggested)}</b> looks like the better target. <button className="btn small" onClick={() => setGoal(suggested)}>Switch to {goalName(suggested)}</button></div>
          )}
          <p>The race watch plan follows this goal. Revisit it after each checkpoint.</p>
          <table className="grid-table">
            <thead><tr><th>Checkpoint</th><th>When</th><th>Run about</th></tr></thead>
            <tbody>
              {BLOCK.checkpoints.map((c) => (
                <tr key={c.name}><td>{c.name}</td><td>{new Date(c.date + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })}</td><td><b>{fmtDuration(riegelPredict(MARATHON_MI, goal, c.miles)).replace(/^0:/, "")}</b></td></tr>
              ))}
            </tbody>
          </table>
          <p className="hint">Flat-course times. Run them at about 4,500–5,000 ft, like the second half of the race, and there is no altitude to adjust for. If a checkpoint comes in well slower, pick the goal it points to.</p>
        </GlassCard>

        <GlassCard title="Set from a recent run">
          <p>A race or hard effort from the last couple of months works best.</p>
          <div className="btn-row">
            {activities
              ? <button className="btn" onClick={fromStrava}>Use my fittest recent run</button>
              : <button className="btn ghost" onClick={() => goTo("connections")}>Connect Strava</button>}
          </div>
          <form onSubmit={applyManual}>
            <div className="fields">
              <div className="field">
                <label htmlFor="pace-dist">Distance</label>
                <select id="pace-dist" className="select" value={presetIdx} onChange={(e) => setPresetIdx(Number(e.target.value))}>
                  {DISTANCE_PRESETS.map((p, i) => <option key={p.label} value={i}>{p.label}</option>)}
                </select>
              </div>
              {DISTANCE_PRESETS[presetIdx].miles == null && (
                <div className="field">
                  <label htmlFor="pace-miles">Miles</label>
                  <input id="pace-miles" className="input" inputMode="decimal" value={customMiles} onChange={(e) => setCustomMiles(e.target.value)} placeholder="8" />
                </div>
              )}
              <div className="field">
                <label htmlFor="pace-time">Time</label>
                <input id="pace-time" className="input" value={timeStr} onChange={(e) => setTimeStr(e.target.value)} placeholder="1:45:00" />
              </div>
            </div>
            <button className="btn ghost">Set paces</button>
            <p className="hint">Starts at marathon, 3:10:00: a rough flat-course guess for your hilly 3:20 at Escalante. A new race or time trial will be more accurate.</p>
          </form>
        </GlassCard>
      </div>
    </>
  );
}
