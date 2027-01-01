import { useCallback, useEffect, useRef, useState } from "react";

const FRESH_MS = 5 * 60 * 1000;

// Apple Health summaries from the app's private storage (api/health/*). Kept in memory only: they
// are re-read on load, and when the app comes back to the front, and never written to the browser.
//   state — "checking" | "off" (server not set up, or running locally) | "locked" | "on" | "error"
export function useHealth() {
  const [state, setState] = useState("checking");
  const [days, setDays] = useState(null);
  const at = useRef(0);

  const load = useCallback(async () => {
    at.current = Date.now();
    try {
      const res = await fetch("/api/health/data");
      if (res.status === 401) { setDays(null); return setState("locked"); }
      if (res.status === 503 || res.status === 404) return setState("off");
      if (!(res.headers.get("content-type") || "").includes("json")) return setState("off"); // plain `npm run dev`
      const data = await res.json();
      if (!res.ok || !Array.isArray(data.days)) return setState("error");
      setDays(data.days.filter((d) => /^\d{4}-\d\d-\d\d$/.test(d?.date)));
      setState("on");
    } catch {
      setState((s) => (s === "on" ? "on" : "error")); // offline: keep what's showing
    }
  }, []);

  useEffect(() => {
    load();
    const onVisible = () => document.visibilityState === "visible" && Date.now() - at.current > FRESH_MS && load();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  // Each returns an error message, or null when it worked.
  const send = async (url, options, problem) => {
    try {
      const res = await fetch(url, options);
      if (!res.ok) return res.status === 401 ? "That key didn't match. Check it and try again." : problem;
      await load();
      return null;
    } catch {
      return problem;
    }
  };
  return {
    state, days, refresh: load,
    unlock: (key) => send("/api/health/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key }) }, "Couldn't unlock. Try again in a minute."),
    lock: () => send("/api/health/session", { method: "DELETE" }, "Couldn't disconnect. Try again in a minute."),
    erase: () => send("/api/health/data", { method: "DELETE" }, "Couldn't delete it. Try again in a minute."),
  };
}
