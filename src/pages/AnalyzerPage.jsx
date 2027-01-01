import { useEffect, useMemo, useState } from "react";
import { everyRun, activityDetail } from "../services/strava.js";
import { demoDetail } from "../utils/demo.js";
import { fmtDuration, fmtPace } from "../utils/paces.js";
import { streamPoints, thin, mileSplits, timeInZones, halves, decodePolyline, HR_ZONES } from "../utils/stats.js";
import { useLocalStorage } from "../hooks/useLocalStorage.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import GlassCard, { Meters } from "../components/ui/GlassCard.jsx";
import { Route, Tip, smoothPath, useWidth } from "../components/ui/charts.jsx";
import { Empty } from "./HomePage.jsx";

const longDate = (iso) => new Date(iso).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

// The run in one sentence, from how its second half compared with its first.
function verdict(h) {
  if (!h) return null;
  const pace = h.paceChange < -6 ? "You finished faster." : h.paceChange > 10 ? "Pace faded late." : "Pace held.";
  if (h.hrChange == null) return [pace, null];
  return [pace, h.hrChange > 5 ? "Heart rate crept up." : h.hrChange < -3 ? "Heart rate came down." : "Heart rate stayed steady."];
}

export default function AnalyzerPage({ activities, isDemo, runId, onPick, goTo }) {
  const runs = useMemo(() => everyRun(activities).sort((a, b) => new Date(b.date) - new Date(a.date)), [activities]);
  const run = runs.find((r) => r.id === runId) || runs[0];
  const [state, setState] = useState({ id: null });
  const [maxHr, setMaxHr] = useLocalStorage("orca.maxHr", "");
  const [shown, setShown] = useState(12);

  useEffect(() => {
    if (!run) return;
    let live = true;
    const raw = activities.find((a) => a.id === run.id);
    Promise.resolve(raw.demo ? demoDetail(raw) : activityDetail(run.id))
      .then((detail) => live && setState({ id: run.id, detail }))
      .catch((err) => live && setState({ id: run.id, error: err.message }));
    return () => { live = false; };
  }, [run?.id, activities]);

  const detail = state.id === run?.id ? state.detail : null;
  const error = state.id === run?.id ? state.error : null;
  const points = useMemo(() => streamPoints(detail?.streams), [detail]);
  const route = useMemo(() => (run?.polyline ? decodePolyline(run.polyline) : null), [run]);

  if (!run) {
    return (
      <>
        <PageHeader context="Workout analyzer" lead="No runs yet." rest="Let's fix that." />
        <GlassCard title="Nothing to analyze"><Empty goTo={goTo}>Sync Strava, or load demo data on the Connections page, to break down any run mile by mile.</Empty></GlassCard>
      </>
    );
  }

  const splits = detail ? mileSplits(detail, points) : [];
  const max = Number(maxHr) >= 120 && Number(maxHr) <= 230 ? Number(maxHr) : null;
  const zones = timeInZones(points, max);
  const hasHr = points?.some((p) => p.hr);
  const [lead, rest] = verdict(halves(points)) || [`${run.miles.toFixed(1)} miles`, "in the bank."];
  const paces = splits.map((s) => s.pace), fast = Math.min(...paces), slow = Math.max(...paces);

  return (
    <>
      <PageHeader
        context={`Workout analyzer · ${longDate(run.date)} · ${run.name}`} lead={lead} rest={rest}
        facts={[`${run.miles.toFixed(2)} mi in ${fmtDuration(run.seconds)}`, `${fmtPace(run.seconds / run.miles)}/mi`, run.hr && `${Math.round(run.hr)} bpm average`, run.climbFt != null && `+${Math.round(run.climbFt)} ft`]}
      >
        <label className="run-picker">
          <span className="sr">Choose a run</span>
          <select className="select" value={run.id} onChange={(e) => onPick(runs.find((r) => String(r.id) === e.target.value).id)}>
            {runs.map((r) => <option key={r.id} value={r.id}>{longDate(r.date)} · {r.miles.toFixed(1)} mi · {r.name}</option>)}
          </select>
        </label>
      </PageHeader>

      <GlassCard title="Heart rate, pace + elevation" pill={isDemo ? "Demo data" : points ? "Drag to read" : null} note={isDemo ? null : `Strava${detail?.device_name ? ` · ${detail.device_name}` : ""}`}>
        {points ? <RunChart points={points} /> : (
          <div className="empty"><p>{error || (detail ? "Strava didn't share second-by-second data for this run. The mile splits below still work." : "Loading the run…")}</p></div>
        )}
      </GlassCard>

      <div className="grid splits-row">
        <GlassCard title="Mile splits" pill={splits.length ? `${splits.length} splits` : null}>
          {splits.length ? (
            <table className="splits">
              <thead><tr><th>Mile</th><th>Pace</th><th aria-hidden="true" /><th>HR</th><th>Elev</th></tr></thead>
              <tbody>
                {splits.map((s) => (
                  <tr key={s.mile}>
                    <td>{s.miles < 0.95 ? s.miles.toFixed(2) : s.mile}</td>
                    <td><b>{fmtPace(s.pace)}</b></td>
                    <td className="split-bar" aria-hidden="true"><i><b style={{ width: `${slow > fast ? 45 + (55 * (slow - s.pace)) / (slow - fast) : 100}%` }} /></i></td>
                    <td>{s.hr ? Math.round(s.hr) : "–"}</td>
                    <td>{s.ft != null ? `${s.ft > 0 ? "+" : ""}${Math.round(s.ft)} ft` : "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">{error ? "Splits load with the run's details." : detail ? "No splits for this run." : "Loading…"}</p>}
        </GlassCard>

        <GlassCard title="Time in zones" pill={max ? `Max ${max}` : null}>
          {zones && <Meters rows={HR_ZONES.map((z, i) => ({ label: z.name, sub: z.label, share: zones[i], value: `${Math.round(zones[i] * 100)}%` }))} />}
          {!zones && <p className="muted">{points && !hasHr ? "This run has no heart rate." : max ? "Zones appear when the run has heart rate data." : "Enter your max heart rate to see your zones."}</p>}
          <div className="field inline">
            <label htmlFor="max-hr">Max heart rate</label>
            <input id="max-hr" className="input" type="number" inputMode="numeric" min="120" max="230" placeholder="bpm" value={maxHr} onChange={(e) => setMaxHr(e.target.value)} />
          </div>
        </GlassCard>

        {route && <GlassCard title="Route"><Route points={route} height={220} /></GlassCard>}
      </div>

      <GlassCard title="All runs" pill={`${runs.length} synced`}>
        <div className="runs">
          {runs.slice(0, shown).map((r) => (
            <button key={r.id} className={r.id === run.id ? "active" : ""} onClick={() => { onPick(r.id); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
              <span>{longDate(r.date)}</span><b>{r.name}</b><em>{r.miles.toFixed(1)} mi · {fmtPace(r.seconds / r.miles)}/mi</em>
            </button>
          ))}
        </div>
        {runs.length > shown && <button className="btn ghost small" onClick={() => setShown(shown + 24)}>Show more</button>}
      </GlassCard>
    </>
  );
}

// Three measures with three different scales, so three panels — sharing one distance axis and one
// scrubber instead of being forced onto the same chart.
const PANELS = [
  { key: "hr", title: "Heart rate", className: "s-hr", h: 96, text: (v) => `${Math.round(v)} bpm` },
  { key: "pace", title: "Pace", className: "s-main", h: 96, invert: true, text: (v) => `${fmtPace(v)}/mi` },
  { key: "ft", title: "Elevation", className: "s-quiet", h: 64, area: true, text: (v) => `${Math.round(v)} ft` },
];

function RunChart({ points }) {
  const [ref, w] = useWidth(700);
  const [at, setAt] = useState(null);
  const data = useMemo(() => thin(points), [points]);
  const panels = PANELS.filter((p) => data.some((d) => d[p.key] != null));
  const miles = data[data.length - 1].mi, X = (mi) => (mi / miles) * (w - 8) + 4;
  const GAP = 26, AXIS = 20;
  const height = panels.reduce((s, p) => s + p.h + GAP, 0) + AXIS;
  const every = Math.max(1, Math.ceil(miles / Math.max(1, w / 60)));
  const marks = Array.from({ length: Math.floor(miles / every) }, (_, i) => (i + 1) * every);

  const pick = (clientX) => {
    const mi = ((clientX - ref.current.getBoundingClientRect().left - 4) / (w - 8)) * miles;
    setAt(data.reduce((best, d, i) => (Math.abs(d.mi - mi) < Math.abs(data[best].mi - mi) ? i : best), 0));
  };
  const onKey = (e) => {
    const step = { ArrowLeft: -2, ArrowRight: 2 }[e.key];
    if (!step) return;
    e.preventDefault();
    setAt((i) => Math.max(0, Math.min(data.length - 1, (i ?? 0) + step)));
  };
  const d = at != null ? data[at] : null;
  let top = 0;

  return (
    <div className="chart run-chart" ref={ref} tabIndex={0} role="group" aria-label="Heart rate, pace and elevation over the run. Arrow keys move along it." onKeyDown={onKey}
      onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}>
      <svg width={w} height={height} aria-hidden="true">
        {marks.map((m) => <g key={m}><line x1={X(m)} x2={X(m)} y1={GAP} y2={height - AXIS} className="mile" /><text x={X(m)} y={height - 4} textAnchor="middle" className="axis">{m} mi</text></g>)}
        {panels.map((p) => {
          top += GAP;
          const y0 = top;
          top += p.h;
          // Scale to the middle 96% so one stop at a light doesn't flatten the whole line.
          const sorted = data.map((x) => x[p.key]).filter((v) => v != null).sort((a, b) => a - b);
          const cut = p.area ? 0 : Math.floor(sorted.length * 0.02);
          const lo = sorted[cut], hi = sorted[sorted.length - 1 - cut], span = hi - lo || 1;
          const Y = (v) => { const u = Math.max(0, Math.min(1, (v - lo) / span)); return y0 + 4 + (p.invert ? u : 1 - u) * (p.h - 8); };
          const pts = data.filter((x) => x[p.key] != null).map((x) => ({ x: X(x.mi), y: Y(x[p.key]) }));
          const path = smoothPath(pts);
          return (
            <g key={p.key} className={p.className}>
              <text x={4} y={y0 - 8} className="panel-name">{p.title}</text>
              <text x={w - 4} y={y0 - 8} textAnchor="end" className="axis">{p.text(p.invert ? hi : lo)} – {p.text(p.invert ? lo : hi)}</text>
              {p.area && <path d={`${path} L ${pts[pts.length - 1].x} ${y0 + p.h} L ${pts[0].x} ${y0 + p.h} Z`} className="area" />}
              <path d={path} className="line" />
              {d?.[p.key] != null && <circle cx={X(d.mi)} cy={Y(d[p.key])} r={4.5} className="end" />}
            </g>
          );
        })}
        {d && <line x1={X(d.mi)} x2={X(d.mi)} y1={GAP} y2={height - AXIS} className="cross" />}
      </svg>
      {d && (
        <Tip x={X(d.mi)} y={70} width={w}>
          <span aria-live="polite">Mile {d.mi.toFixed(1)} · {fmtDuration(Math.max(1, d.t))}{panels.map((p) => d[p.key] != null && <span key={p.key}><br />{p.title} <b>{p.text(d[p.key])}</b></span>)}</span>
        </Tip>
      )}
    </div>
  );
}
