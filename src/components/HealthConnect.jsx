import { useState } from "react";
import GlassCard, { Meters } from "./ui/GlassCard.jsx";

const SHORTCUT = "El Coyote Health";
const onPhone = /iPhone|iPad/.test(navigator.userAgent);
const PILL = { checking: "Checking…", off: "Not set up", locked: "Locked", on: "Connected", error: "Can't reach it" };

// Apple Health on the Connections page: unlock this browser, see what's arrived, and how to set it up.
export default function HealthConnect({ health }) {
  const { state, days } = health;
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);
  const act = async (fn) => { setBusy(true); setProblem(await fn()); setBusy(false); };
  const newest = days?.[days.length - 1]?.date;
  const recent = (days || []).slice(-14), share = (k) => recent.filter((d) => d[k] != null).length;

  return (
    <GlassCard title="Apple Health" pill={PILL[state]}>
      <p>Sleep, HRV, resting heart rate and weight, sent each morning by a Shortcut on your iPhone. It's kept in your own private storage and only shows in browsers you unlock.</p>
      {problem && <div className="banner warn" role="alert">{problem}</div>}

      {state === "on" && (
        <>
          {newest
            ? <><p><b>Latest day: {new Date(newest + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" })}.</b> In the last {recent.length} saved {recent.length === 1 ? "day" : "days"}:</p>
              <Meters rows={[["Sleep", "sleep"], ["HRV", "hrv"], ["Resting HR", "rhr"], ["Weight", "weight"]].map(([label, k]) => ({ label, share: share(k) / recent.length, value: `${share(k)}d` }))} /></>
            : <p><b>Unlocked, and waiting for the first upload.</b> Run the Shortcut on your iPhone, then check again.</p>}
          <div className="btn-row">
            {onPhone && <a className="btn" href={`shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT)}`}>Send from iPhone</a>}
            <button className="btn ghost" onClick={health.refresh}>Check again</button>
            <button className="btn ghost" disabled={busy} onClick={() => act(health.lock)}>Lock this browser</button>
            {newest && <button className="btn ghost" disabled={busy} onClick={() => window.confirm("Delete all Health data saved in El Coyote? Apple Health on your iPhone isn't touched.") && act(health.erase)}>Delete saved data</button>}
          </div>
        </>
      )}
      {state === "locked" && (
        <form onSubmit={(e) => { e.preventDefault(); act(async () => { const p = await health.unlock(key); if (!p) setKey(""); return p; }); }}>
          <div className="field">
            <label htmlFor="health-key">Your Health key</label>
            <input id="health-key" className="input" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} />
            <div className="hint">Once per browser. It's the HEALTH_KEY you saved in Vercel.</div>
          </div>
          <button className="btn" disabled={busy || !key.trim()}>{busy ? "Unlocking…" : "Unlock"}</button>
        </form>
      )}
      {state === "off" && <p className="hint">This needs the live site, with storage and a key added in Vercel. The steps are in the README, under Apple Health.</p>}
      {state === "error" && <div className="btn-row"><button className="btn ghost" onClick={health.refresh}>Try again</button></div>}
      {(state === "on" || state === "locked") && <ShortcutSteps />}
    </GlassCard>
  );
}

const FINDS = [
  ["Sleep", "Sleep", "sleep", [["sleep", "Value"], ["sleep_start", "Start Date"], ["sleep_end", "End Date"]]],
  ["HRV", "Heart Rate Variability", "hrv", [["hrv", "Value"], ["hrv_date", "Start Date"]]],
  ["RHR", "Resting Heart Rate", "rhr", [["rhr", "Value"], ["rhr_date", "Start Date"]]],
  ["Weight", "Weight", "weight", [["weight", "Value"], ["weight_date", "Start Date"]]],
];

function ShortcutSteps() {
  return (
    <details className="steps">
      <summary>Set up the Shortcut on your iPhone</summary>
      <ol>
        <li>In <b>Shortcuts</b>, tap <b>+</b> and name it <b>{SHORTCUT}</b>.</li>
        <li>Add <b>Find Health Samples</b> four times, one for each type below. In each, add a filter: <b>Start Date</b> · <b>is in the last</b> · <b>4 days</b>. Leave Limit off.
          <ul>{FINDS.map(([name, type]) => <li key={name}>{type}</li>)}</ul>
        </li>
        <li>Add <b>Get Contents of URL</b> with this address: <code>{window.location.origin}/api/health/sync</code></li>
        <li>Open its options. Method: <b>POST</b>. Headers: add <code>Authorization</code> with the value <code>Bearer</code>, a space, then your Health key.</li>
        <li>Request Body: <b>JSON</b>. Add these as <b>Text</b> fields. For each, insert the results of that Find action, then tap the inserted bubble and choose the detail shown. For dates, also set Date Format to <b>ISO 8601</b> and turn on <b>Include ISO 8601 Time</b>.
          <table className="grid-table"><thead><tr><th>Key</th><th>From</th><th>Detail</th></tr></thead>
            <tbody>{FINDS.flatMap(([, type, , fields]) => fields.map(([k, detail]) => <tr key={k}><td><code>{k}</code></td><td>{type}</td><td>{detail}</td></tr>))}</tbody></table>
        </li>
        <li>Add <b>Get Dictionary Value</b> for <code>message</code>, then <b>Show Notification</b> with the result. Tap play and allow access when asked.</li>
        <li>To make it automatic: <b>Automation</b> · <b>+</b> · <b>App</b>, pick an app you open every morning, choose <b>Is Opened</b> and <b>Run Immediately</b>, then pick this Shortcut. iPhones keep Health locked while the screen is locked, so a set time won't work reliably.</li>
      </ol>
    </details>
  );
}
