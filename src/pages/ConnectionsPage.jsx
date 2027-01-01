import { useState } from "react";
import { HISTORY_START } from "../services/strava.js";
import { dateKey } from "../utils/log.js";
import { byDay } from "../utils/stats.js";
import PageHeader from "../components/ui/PageHeader.jsx";
import HealthConnect from "../components/HealthConnect.jsx";
import GlassCard, { Meters } from "../components/ui/GlassCard.jsx";

const LOOK = 90;

// How many of the last 90 days have each kind of data.
function coverage(activities, now) {
  const days = byDay(activities), from = new Date(now);
  from.setDate(from.getDate() - LOOK + 1);
  const recent = [...days].filter(([k]) => k >= dateKey(from) && k <= dateKey(now)).map(([, d]) => d.activities);
  const count = (test) => recent.filter((list) => list.some(test)).length;
  return [
    ["Workouts", () => true],
    ["Runs", (a) => a.type === "Run"],
    ["Heart rate", (a) => a.average_heartrate],
    ["Routes", (a) => a.map?.summary_polyline],
    ["Strength", (a) => a.type === "WeightTraining" || a.type === "Workout"],
  ].map(([label, test]) => ({ label, share: count(test) / LOOK, value: `${count(test)}d` }));
}

export default function ConnectionsPage({ now, strava, health, denied }) {
  const { activities, syncedAt, connected, busy, status, isDemo } = strava;
  const [token, setToken] = useState("");
  const live = connected && !isDemo;

  return (
    <>
      <PageHeader
        context="Connections"
        lead={connected ? "Strava is connected." : isDemo ? "Showing demo data." : activities ? "Runs saved here." : "Strava isn't connected."}
        rest={connected ? "All set." : isDemo ? "Connect for the real thing." : "Connect it once."}
        facts={[activities && `${activities.length} activities`, syncedAt && `Last ${isDemo ? "loaded" : "synced"} ${new Date(syncedAt).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`]}
      />
      {denied && !status && !connected && <div className="banner warn" role="status">Strava wasn't connected because access was declined. You can try again any time.</div>}
      {status && <div className={`banner ${status.type}`} role="status">{status.msg}</div>}
      <div className="grid two loose">
        <GlassCard title="Strava" pill={connected == null ? "Checking…" : connected ? "Active" : "Not connected"}>
          <p>Provides your runs, rides and gym sessions: distance, time, pace, elevation and routes, plus heart rate if your watch records it. Everything since {new Date(HISTORY_START + "T12:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" })} syncs on its own when you open the app.</p>
          <div className="btn-row">
            {connected
              ? <><button className="btn" onClick={strava.sync} disabled={busy}>{busy ? "Syncing…" : "Sync now"}</button><button className="btn ghost" onClick={strava.disconnect} disabled={busy}>Disconnect</button></>
              : <a className="btn" href="/api/strava/login">Connect Strava</a>}
          </div>
          {!connected && <p className="hint">Connecting needs the live site (or <code>vercel dev</code>). It won't work under plain <code>npm run dev</code>.</p>}
        </GlassCard>

        <HealthConnect health={health} />

        <GlassCard title="Coverage, last 90 days" pill={isDemo ? "Demo data" : "Days with data"}>
          {activities ? <Meters rows={coverage(activities, now)} /> : <p className="muted">Nothing synced yet.</p>}
        </GlassCard>

        {!live && (
          <GlassCard title="Use a token instead">
            <p>For running the app on your own computer. Copy the access token from strava.com/settings/api; it lasts about 6 hours.</p>
            <form onSubmit={(e) => { e.preventDefault(); if (token.trim()) strava.syncWithToken(token.trim()); }}>
              <div className="field">
                <label htmlFor="strava-token">Strava access token</label>
                <input id="strava-token" className="input" type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} />
                <div className="hint">Used for this visit only and never saved.</div>
              </div>
              <button className="btn ghost" disabled={busy || !token.trim()}>{busy ? "Syncing…" : "Sync with token"}</button>
            </form>
          </GlassCard>
        )}

        <GlassCard title="Demo data" pill={isDemo ? "Showing" : null}>
          <p>{isDemo ? "These runs are made up. Clear them, or sync Strava to replace them." : activities ? "Your real runs are loaded, so demo data is off." : "Try every page with a made-up year of running."}</p>
          {isDemo ? <button className="btn ghost" onClick={strava.clear}>Clear demo data</button>
            : !activities && <button className="btn ghost" onClick={strava.loadDemo}>Load demo data</button>}
        </GlassCard>

        <GlassCard title="Your data">
          <p>Activities, paces and checklists are stored in this browser only. Your Strava secret stays on the server. Apple Health data, if you connect it, is kept in your own storage behind your Health key.</p>
        </GlassCard>
      </div>
    </>
  );
}
