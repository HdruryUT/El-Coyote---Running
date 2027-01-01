import { useState, useEffect, useCallback, useMemo } from "react";
import { useLocalStorage } from "./useLocalStorage.js";
import { stravaStatus, usable, fetchActivities, fetchActivitiesFromBackend, disconnectStrava } from "../services/strava.js";
import { demoActivities } from "../utils/demo.js";

// The synced activities, and everything that can change them.
export function useStrava() {
  const [saved, setActivities] = useLocalStorage("orca.activities", null);
  const activities = useMemo(() => usable(saved), [saved]);
  const [syncedAt, setSyncedAt] = useLocalStorage("orca.activities.syncedAt", null);
  const [connected, setConnected] = useState(null); // null = still checking
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let live = true;
    stravaStatus().then((s) => live && setConnected(!!s.connected));
    return () => { live = false; };
  }, []);

  const run = useCallback(async (get, done) => {
    setBusy(true);
    setStatus(null);
    try {
      const data = await get();
      setActivities(data);
      setSyncedAt(new Date().toISOString());
      setStatus({ type: "info", msg: done(data) });
      return data;
    } catch (err) {
      setStatus({ type: "warn", msg: err.message });
      return null;
    } finally {
      setBusy(false);
    }
  }, [setActivities, setSyncedAt]);

  const synced = (d) => `Synced ${d.length} activities.`;
  return {
    activities, syncedAt: isNaN(new Date(syncedAt)) ? null : syncedAt, connected, busy, status,
    isDemo: !!activities?.[0]?.demo,
    sync: () => run(fetchActivitiesFromBackend, synced),
    syncWithToken: (token) => run(() => fetchActivities(token), synced),
    loadDemo: () => run(async () => demoActivities(), () => "Demo data loaded. It's made up, and a real sync replaces it."),
    clear: () => { setActivities(null); setSyncedAt(null); setStatus(null); },
    disconnect: async () => { await disconnectStrava(); setConnected(false); setStatus({ type: "info", msg: "Strava disconnected. Runs already synced stay in this browser." }); },
  };
}
