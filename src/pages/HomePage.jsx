import { lazy, Suspense, useMemo, useState } from "react";
import { BLOCK, DAY_NAMES, RACE_NAME, RACE_RESULT, weeklyMiles } from "../data/plan.js";
import { currentPosition, daysUntilRace, raceIsRun, weekDate } from "../utils/schedule.js";
import { fmtDuration, fmtPace } from "../utils/paces.js";
import { byDay, trainingLoad, decodePolyline } from "../utils/stats.js";
import { everyRun } from "../services/strava.js";
import { dateKey } from "../utils/log.js";
import { paceFor, shortLabel, tagFor, round1 } from "../utils/workout.js";
import { useGoal } from "../hooks/useGoal.js";
import ErrorBoundary from "../components/ErrorBoundary.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import GlassCard, { Figure } from "../components/ui/GlassCard.jsx";
import { Ring, Bars, Lines, Route } from "../components/ui/charts.jsx";
import RecoveryCard from "../components/RecoveryCard.jsx";
import VerseCard from "../components/VerseCard.jsx";

// three.js is big — load the 3D scene separately so the page paints immediately.
const Arena = lazy(() => import("../game/Arena.jsx"));

const shortDate = (d) => d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

function headline(pos, now) {
  if (pos.state === "before") {
    const wait = Math.round((weekDate(0) - new Date(now).setHours(12, 0, 0, 0)) / 86400000);
    return ["The next block starts", wait === 1 ? "tomorrow." : `in ${wait} days.`];
  }
  if (raceIsRun(now)) return RACE_RESULT?.time ? [`${RACE_NAME}:`, `${RACE_RESULT.time}.`] : [`${RACE_NAME} is behind you.`, "Rest up."];
  if (pos.today.type === "race") return ["It's race day.", "Trust the work."];
  const say = { Base: "Laying the base.", Build: "Building.", Cutback: "Backing off on purpose.", Checkpoint: "Time to check in.", Peak: "Peaking.", Taper: "Tapering.", "Race week": "Almost there." };
  return [`Week ${pos.week.week} of ${BLOCK.weeks.length}.`, say[pos.week.phase] || pos.week.phase];
}

export default function HomePage({ now, zones, thresholdSec, activities, isDemo, body, mix, pages, nights, demoNights, goTo }) {
  const pos = currentPosition(now);
  const [goal] = useGoal();
  const days = daysUntilRace(now);
  const done = useMemo(() => byDay(activities), [activities]);
  const load = useMemo(() => trainingLoad(activities, thresholdSec, 42, now), [activities, thresholdSec, now]);
  const latest = useMemo(() => everyRun(activities).sort((a, b) => new Date(b.date) - new Date(a.date))[0], [activities]);
  const route = useMemo(() => (latest?.polyline ? decodePolyline(latest.polyline) : null), [latest]);

  const before = pos.state === "before", after = raceIsRun(now);
  const today = before ? null : pos.today;
  const pace = today && paceFor(zones, today, goal);

  // This week: the plan's week once the block is on, otherwise just the calendar week.
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const week = DAY_NAMES.map((name, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    const miles = round1(done.get(dateKey(d))?.runMiles || 0);
    const planned = pos.state === "during" ? pos.week.days[name].miles : 0;
    return { label: name[0], value: miles, ghost: planned, active: dateKey(d) === dateKey(now), tip: `${name}: ${miles} mi run${planned ? ` of ${planned} planned` : ""}` };
  });
  const weekDone = round1(week.reduce((s, d) => s + d.value, 0));
  const weekPlan = pos.state === "during" ? round1(weeklyMiles(pos.week)) : 0;

  const [lead, rest] = headline(pos, now);
  const gap = zones ? zones.marathonSeconds - goal : null;
  const nextCheck = BLOCK.checkpoints.find((c) => c.date >= dateKey(now));
  const demoPill = isDemo ? "Demo data" : null;

  return (
    <>
      <PageHeader
        context={now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}
        lead={lead} rest={rest}
        facts={[
          !after && (days ? `${plural(days, "day")} to ${RACE_NAME}` : RACE_NAME),
          !after && `Goal ${fmtDuration(goal)}`,
          pos.state === "during" && !after && pos.week.focus,
        ]}
      />
      <VerseCard now={now} />

      <div className="home">
        <div className="home-side">
          <GlassCard title="Today" pill={today && !after ? tagFor(today) : before ? "Pre-block" : "Recovery"} className={today && !after ? "is-today" : ""}>
            {before ? (
              <>
                <div className="workout">Easy running, as you feel</div>
                <p>The plan opens {weekDate(0).toLocaleDateString(undefined, { weekday: "long" })} with strength, {shortLabel(BLOCK.weeks[0].days.Mon)}.</p>
              </>
            ) : after ? (
              <><div className="workout">Recover</div><p>Walk, sleep, eat. The next block can wait.</p></>
            ) : (
              <>
                <div className="workout">{shortLabel(today)}</div>
                {pace ? <p>Target <b>{pace.text}</b> /mi · {pace.label}</p>
                  : today.type === "strength" ? <button className="btn small" onClick={() => goTo("strength")}>Open the session</button>
                  : today.miles > 0 ? <button className="btn small" onClick={() => goTo("paces")}>Set your paces</button>
                  : <p>Rest is training too. This is when your body adapts.</p>}
              </>
            )}
          </GlassCard>

          <GlassCard title="This week" pill={demoPill || (weekPlan ? `${Math.round((weekDone / weekPlan) * 100)}% done` : "Miles run")} className="grow">
            {!activities ? <p>Your miles for each day land here once Strava is synced.</p> : <>
            <Figure value={weekDone} unit={weekPlan ? `of ${weekPlan} mi` : "mi"} />
            <Bars data={week} height={150} label="Miles run each day this week" />
            {weekPlan > 0 && <div className="key"><span><i className="k-solid" />Run</span><span><i className="k-ghost" />Planned</span></div>}
            </>}
          </GlassCard>
        </div>

        <Stage mix={mix} body={body} pos={pos} before={before} after={after} />

        <div className="home-side">
          <GlassCard title={after ? "Race result" : "Race day"} pill={after ? null : BLOCK.startTime}>
            {after
              ? <Figure value={RACE_RESULT?.time || "Done"} sub={RACE_NAME} />
              : <Figure value={days} unit={days === 1 ? "day" : "days"} sub={`${RACE_NAME} · ${shortDate(new Date(BLOCK.raceDate + "T12:00:00"))}`} />}
          </GlassCard>

          <GlassCard title="Latest run" pill={demoPill || (latest && shortDate(new Date(latest.date)))} className="grow">
            {latest ? (
              <button className="plain" onClick={() => goTo("analyzer", latest.id)} aria-label={`Analyze ${latest.name}`}>
                {route && <Route points={route} height={128} />}
                <div className="run-line"><b>{latest.miles.toFixed(2)} mi · {fmtPace(latest.seconds / latest.miles)}/mi</b><span>{[latest.hr && `${Math.round(latest.hr)} bpm`, latest.climbFt != null && `+${Math.round(latest.climbFt)} ft`].filter(Boolean).join(" · ")}</span></div>
                <div className="card-note">{latest.name}{!isDemo && " · Strava"}</div>
              </button>
            ) : (
              <Empty goTo={goTo}>Your latest run and its route show up here.</Empty>
            )}
          </GlassCard>
        </div>
      </div>

      {nights?.length > 0 && <ErrorBoundary fallback={null}><RecoveryCard days={nights} now={now} isDemo={demoNights} /></ErrorBoundary>}

      <div className="grid three">
        <GlassCard title="Training load" pill={demoPill || (load?.settled ? load.label : "Estimate")} note={load && "Estimated from each session's length and pace"}>
          {load ? (
            <>
              <Lines
                data={load.series} height={112} min={0} label="Fitness and fatigue, last six weeks"
                series={[{ key: "fitness", className: "s-main", area: true }, { key: "fatigue", className: "s-accent" }]}
                tip={(d) => <>{shortDate(new Date(d.date + "T12:00:00"))}<br />Fitness {Math.round(d.fitness)} · Fatigue {Math.round(d.fatigue)}</>}
              />
              <div className="trio">
                <div><span><i className="k-solid" />Fitness</span><b>{Math.round(load.fitness)}</b></div>
                <div><span><i className="k-accent" />Fatigue</span><b>{Math.round(load.fatigue)}</b></div>
                <div><span>Form</span><b>{load.form > 0 ? "+" : ""}{Math.round(load.form)}</b></div>
              </div>
            </>
          ) : <Empty goTo={goTo}>Fitness and fatigue build up from your synced runs.</Empty>}
        </GlassCard>

        <GlassCard title="Goal check" pill={after ? "Block over" : gap == null ? "No paces yet" : gap <= 0 ? "On track" : "Stretch"} note={nextCheck && `Next check: ${nextCheck.name}, ${shortDate(new Date(nextCheck.date + "T12:00:00"))}`}>
          {zones ? (
            <>
              <Figure value={fmtDuration(zones.marathonSeconds)} sub="Marathon predicted from your current paces" />
              <p>{after ? "Your fitness now. Pick the next goal once you've recovered."
                : gap <= 0
                ? <>That's <b>{fmtDuration(-gap).replace(/^0:/, "")}</b> inside your {fmtDuration(goal)} goal.</>
                : <><b>{fmtDuration(gap).replace(/^0:/, "")}</b> to find for {fmtDuration(goal)}{days > 0 && `, ${plural(Math.ceil(days / 7), "week")} to find it`}.</>}
              </p>
            </>
          ) : (
            <><p>Enter a recent race or sync Strava to see where you stand against {fmtDuration(goal)}.</p><button className="btn small" onClick={() => goTo("paces")}>Set your paces</button></>
          )}
        </GlassCard>

        <GlassCard title="The block" pill={before ? `${BLOCK.weeks.length} weeks` : after ? "Complete" : pos.week.phase}>
          <div className="ring-row">
            <Ring share={before ? 0 : after ? 1 : pos.week.week / BLOCK.weeks.length} size={132} label={before ? "Block not started" : `Week ${pos.week.week} of ${BLOCK.weeks.length}`}>
              <b>{before ? 0 : pos.week.week}</b><span>of {BLOCK.weeks.length} weeks</span>
            </Ring>
            <p>{before ? `Starts ${shortDate(weekDate(0))} at ${round1(weeklyMiles(BLOCK.weeks[0]))} miles and peaks at ${Math.max(...BLOCK.weeks.slice(0, -1).map(weeklyMiles))}.` : after ? `All ${BLOCK.weeks.length} weeks are in the books.` : pos.week.focus + "."}</p>
          </div>
        </GlassCard>
      </div>

      <div className="tiles">
        {pages.filter((p) => p.about).map((p) => (
          <button key={p.id} className="tile" onClick={() => goTo(p.id)}>
            <p.Icon size={22} />
            <b>{p.label}</b>
            <span>{p.about}</span>
          </button>
        ))}
      </div>
    </>
  );
}

export function Empty({ goTo, children }) {
  return (
    <div className="empty">
      <p>{children}</p>
      <button className="btn small" onClick={() => goTo("connections")}>Connect Strava</button>
    </div>
  );
}

function Stage({ mix, body, pos, before, after }) {
  const [dance, setDance] = useState(0);
  return (
    <div className="stage">
      <div className="stage-canvas">
        <ErrorBoundary fallback={null}><Suspense fallback={null}><Arena mix={mix} danceSignal={dance} bodyMap={body.levels} /></Suspense></ErrorBoundary>
      </div>
      <div className="player-plate">
        {/* Secret: tapping the name toggles the cat's dance. */}
        <div className="player-name" onClick={() => setDance((n) => n + 1)}>Drury</div>
        <div className="player-tag">Coyote of Orem</div>
        {!before && !after && <div className="player-level">Week {pos.week.week} · {pos.week.phase}</div>}
        {body.notes.length > 0 && (
          <div className="body-notes">
            {body.notes.map((n) => <span key={n.text} className={`body-note ${n.tone}`}>{n.text}</span>)}
          </div>
        )}
      </div>
    </div>
  );
}
