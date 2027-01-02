import { useMemo, useState } from "react";
import { BLOCK, DAY_NAMES, RACE_NAME, weeklyMiles } from "../data/plan.js";
import { currentPosition, daysUntilRace, plannedOn, weekDate } from "../utils/schedule.js";
import { byDay } from "../utils/stats.js";
import { dateKey, weeklyActualMiles } from "../utils/log.js";
import { paceFor, shortLabel, listLabel, tagFor, isRunDay, round1 } from "../utils/workout.js";
import { useGoal } from "../hooks/useGoal.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import GlassCard, { Figure } from "../components/ui/GlassCard.jsx";
import RoutineCard from "../components/RoutineCard.jsx";
import { Bars } from "../components/ui/charts.jsx";

const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const noon = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
const shortDate = (d) => d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });

// Consecutive weeks of the same phase, for the strip under the block chart.
const PHASE_RUNS = BLOCK.weeks.reduce((runs, w) => {
  const last = runs[runs.length - 1];
  if (last?.phase === w.phase) last.weeks++;
  else runs.push({ phase: w.phase, weeks: 1, from: w.week });
  return runs;
}, []);

export default function CalendarPage({ now, zones, activities, isDemo, goTo }) {
  const today = noon(now), pos = currentPosition(now);
  const [goal] = useGoal();
  const [month, setMonth] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1, 12));
  const [picked, setPicked] = useState(today);
  const done = useMemo(() => byDay(activities), [activities]);
  const actual = useMemo(() => weeklyActualMiles(activities), [activities]);

  const start = addDays(month, -((month.getDay() + 6) % 7));
  const rows = Math.ceil(((month.getDay() + 6) % 7 + new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) / 7);
  const cells = Array.from({ length: rows * 7 }, (_, i) => addDays(start, i));
  const move = (n) => setMonth(new Date(month.getFullYear(), month.getMonth() + n, 1, 12));

  const during = pos.state === "during", before = pos.state === "before";
  const weekPlan = round1(weeklyMiles(pos.week)), weekDone = during ? actual[pos.weekIndex] : 0;
  const upFrom = before ? weekDate(0) : addDays(today, 1);
  const upNext = Array.from({ length: 5 }, (_, i) => addDays(upFrom, i)).map((d) => ({ d, plan: plannedOn(d) })).filter((x) => x.plan);

  const plan = plannedOn(picked), log = done.get(dateKey(picked));
  const pace = plan && paceFor(zones, plan.day, goal);

  return (
    <>
      <PageHeader
        context={`Calendar · ${month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}`}
        lead={before ? "Week 1 starts" : during ? `Week ${pos.week.week}:` : "The block is"}
        rest={before ? `${weekDate(0).toLocaleDateString(undefined, { weekday: "long" })}.` : during ? `${pos.week.focus.charAt(0).toLowerCase() + pos.week.focus.slice(1)}.` : "complete."}
        facts={[daysUntilRace(now) > 0 && `${daysUntilRace(now)} ${daysUntilRace(now) === 1 ? "day" : "days"} to ${RACE_NAME}`, `${BLOCK.weeks.length} weeks`, "Strength Mon + Fri, long run Sat"]}
      />
      <div className="split">
        <GlassCard
          title={month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
          pill={
            <div className="month-nav">
              <button onClick={() => move(-1)} aria-label="Previous month">‹</button>
              <button onClick={() => { setMonth(new Date(now.getFullYear(), now.getMonth(), 1, 12)); setPicked(today); }}>Today</button>
              <button onClick={() => move(1)} aria-label="Next month">›</button>
            </div>
          }
          note={isDemo ? "Demo data" : null}
        >
          <div className="cal">
            {DAY_NAMES.map((n) => <div key={n} className="cal-dow">{n}</div>)}
            {cells.map((d) => {
              const key = dateKey(d), p = plannedOn(d), did = done.get(key);
              const missed = !did && p && isRunDay(p.day) && d < today && activities;
              return (
                <button
                  key={key}
                  className={`cal-day ${d.getMonth() !== month.getMonth() ? "out" : ""} ${key === dateKey(today) ? "today" : ""} ${key === dateKey(picked) ? "picked" : ""}`}
                  aria-pressed={key === dateKey(picked)}
                  aria-label={`${shortDate(d)}${p ? `: ${p.day.label}` : ""}${did ? `. Done: ${Math.round(did.minutes)} minutes` : missed ? ". Not logged" : ""}`}
                  onClick={() => setPicked(d)}
                >
                  <span className="cal-top"><b>{d.getDate()}</b>{did ? <em className="done">{Math.round(did.minutes)} min</em> : missed ? <em>Not logged</em> : null}</span>
                  {p && p.day.type !== "rest" && <span className={`cal-plan t-${p.day.type}`}><i>{tagFor(p.day)}</i><span>{shortLabel(p.day)}</span></span>}
                </button>
              );
            })}
          </div>
        </GlassCard>

        <div className="stack">
          <GlassCard title={shortDate(picked)} pill={plan ? `Week ${plan.week.week}` : "No plan"} className={dateKey(picked) === dateKey(today) ? "is-today" : ""}>
            {plan && <div className="workout">{shortLabel(plan.day)}</div>}
            {pace && <p>Target <b>{pace.text}</b> /mi · {pace.label}</p>}
            {plan?.day.type === "strength" && plan.block === BLOCK && <button className="btn small" onClick={() => goTo("strength")}>Open strength</button>}
            {log ? (
              <ul className="list">
                {log.activities.map((a) => (
                  <li key={a.id}>
                    <span>{a.name}</span>
                    <em>{a.distance > 0 ? `${(a.distance / 1609.344).toFixed(1)} mi · ` : ""}{Math.round(a.moving_time / 60)} min</em>
                  </li>
                ))}
              </ul>
            ) : <p className="muted">{picked > today ? "Still to come." : activities ? "Nothing logged." : "Sync Strava to see what you did."}</p>}
          </GlassCard>

          {plan && <RoutineCard key={`${dateKey(picked)}-${log?.runMiles > 0}`} day={plan.day} done={log?.runMiles > 0} />}
        </div>
      </div>

      <div className="grid two">
        <GlassCard title={before ? "First week" : "This week"} pill={`Week ${pos.week.week}`}>
          <Figure value={during ? weekDone : weekPlan} unit={during ? `of ${weekPlan} mi` : "mi planned"} />
          {during && <div className="bar"><i style={{ width: `${Math.min(100, (weekDone / weekPlan) * 100)}%` }} /></div>}
          <p>{pos.week.focus}.</p>
        </GlassCard>

        {upNext.length > 0 && (
          <GlassCard title="Up next">
            <ul className="list">
              {upNext.map(({ d, plan: p }) => <li key={dateKey(d)}><span className="when">{d.toLocaleDateString(undefined, { weekday: "short" })}</span><span>{listLabel(p.day)}</span></li>)}
            </ul>
          </GlassCard>
        )}
      </div>

      <GlassCard title="Block to race" pill={`${BLOCK.weeks.length} weeks`}>
        <Bars
          height={150} label="Miles each week of the block, planned and run" every={2}
          data={BLOCK.weeks.map((w, i) => ({
            label: `W${w.week}`, ghost: round1(weeklyMiles(w)), value: actual[i], active: during && i === pos.weekIndex,
            tip: `Week ${w.week}, ${w.dates} (${w.phase}): ${round1(weeklyMiles(w))} mi planned${actual[i] ? `, ${actual[i]} run` : ""}`,
          }))}
        />
        <div className="phases" aria-hidden="true">
          {PHASE_RUNS.map((p) => <span key={p.from} className={`ph-${p.phase.toLowerCase().replace(" ", "-")}`} style={{ flexGrow: p.weeks }} title={p.phase}>{{ Checkpoint: "Test", "Race week": "Race" }[p.phase] || p.phase}</span>)}
        </div>
        <div className="key"><span><i className="k-solid" />Run</span><span><i className="k-ghost" />Planned</span><span>Checks: {BLOCK.checkpoints.map((c) => `${c.name} in week ${c.week}`).join(", ")}</span></div>
      </GlassCard>

      <GlassCard title="Why it's built this way">
        <ul className="list method">
          {BLOCK.method.map((m) => <li key={m.title} className="tall"><span><b>{m.title}</b><br /><span className="muted">{m.text}{m.source && <> <a href={m.source.url} target="_blank" rel="noreferrer">{m.source.label}</a></>}</span></span></li>)}
        </ul>
      </GlassCard>

      <WeekList goal={goal} zones={zones} actual={actual} pos={pos} />
    </>
  );
}

// Every week of the block, opened one at a time.
function WeekList({ goal, zones, actual, pos }) {
  return (
    <GlassCard title="Week by week">
      {BLOCK.weeks.map((w, i) => (
        <details key={w.week} className="wk" open={pos.state === "during" ? i === pos.weekIndex : i === 0}>
          <summary><b>Week {w.week}</b><span>{w.dates}</span><span className="wk-focus">{w.focus}</span><em>{actual[i] ? `${actual[i]} / ` : ""}{round1(weeklyMiles(w))} mi</em></summary>
          <div className="wk-days">
            {DAY_NAMES.map((n) => {
              const d = w.days[n], p = paceFor(zones, d, goal);
              return <div key={n} className={`wk-day ${d.type}`}><span>{n}</span><b>{listLabel(d)}</b>{p && <em>{p.text}</em>}</div>;
            })}
          </div>
        </details>
      ))}
    </GlassCard>
  );
}
