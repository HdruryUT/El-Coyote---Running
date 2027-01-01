import { useState, useEffect, useMemo } from "react";
import { useLocalStorage } from "./useLocalStorage.js";
import { sunElevation, nightness, DEFAULT_PLACE } from "../utils/sun.js";

// Day, Night, or Auto — which follows the real sun where you are, dusk and all.
//   choice — what's picked: "day" | "night" | "auto"
//   mix    — how far toward night it is now, 0–1
//   mode   — "day" | "night" for the colours and soundtrack, flipping at the middle of dusk
export function useTimeOfDay() {
  const [stored, setStored] = useLocalStorage("orca.mode", "day");
  const choice = ["day", "night", "auto"].includes(stored) ? stored : "day"; // old saves: "blue" / "red"
  const [place, setPlace] = useLocalStorage("orca.place", null);
  const [minute, setMinute] = useState(0);
  useEffect(() => {
    if (choice !== "auto") return;
    const id = setInterval(() => setMinute((n) => n + 1), 60 * 1000);
    return () => clearInterval(id);
  }, [choice]);
  const mix = useMemo(
    () => (choice === "auto" ? nightness(sunElevation(new Date(), place || DEFAULT_PLACE)) : choice === "night" ? 1 : 0),
    [choice, place, minute]
  );

  function choose(id) {
    setStored(id);
    // Auto asks where you are (once); without an answer it uses Orem.
    if (id === "auto" && !place && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (p) => setPlace({ lat: +p.coords.latitude.toFixed(2), lon: +p.coords.longitude.toFixed(2) }),
        () => {},
        { maximumAge: 24 * 3600 * 1000, timeout: 15000 }
      );
    }
  }
  return { choice, mix, mode: mix > 0.5 ? "night" : "day", choose };
}
