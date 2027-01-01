import { useEffect, useState } from "react";
import { dateKey } from "../utils/log.js";

// The current time, refreshed when the date changes — at midnight, or when the app is reopened
// on a later day — so the workout, countdown and verse turn over without a reload.
export function useToday() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const check = () => setNow((old) => (dateKey(old) === dateKey(new Date()) ? old : new Date()));
    const id = setInterval(check, 20 * 1000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);
  return now;
}
