import { useState, useEffect, useRef } from "react";

// Persist a piece of state to localStorage so checkboxes and settings survive reloads.
// Every component using the same key stays in sync: a write in one (e.g. a background Strava
// sync) updates the others immediately instead of only after they remount.
const EVENT = "orca-storage";

// A saved value of the wrong kind (damaged, or from a much older version) counts as not saved.
function read(raw, initial) {
  const value = JSON.parse(raw);
  return initial == null || (value != null && typeof value === typeof initial) ? value : initial;
}

export function useLocalStorage(key, initial) {
  const shared = useRef(null); // the last value this copy sent or received
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw != null ? read(raw, initial) : initial;
    } catch {
      return initial;
    }
  });

  useEffect(() => {
    const raw = JSON.stringify(value);
    if (shared.current === raw) return;
    const first = shared.current === null;
    shared.current = raw;
    try {
      if (localStorage.getItem(key) === raw) return;
      localStorage.setItem(key, raw);
    } catch {
      /* storage full or blocked: it won't survive a reload, but still show it everywhere now */
    }
    if (first) return; // just the starting value: nothing for the others to hear about
    window.dispatchEvent(new CustomEvent(EVENT, { detail: { key, raw } }));
  }, [key, value]);

  useEffect(() => {
    const onChange = (e) => {
      if (e.detail.key !== key || e.detail.raw === shared.current) return;
      shared.current = e.detail.raw;
      try {
        setValue(JSON.parse(e.detail.raw));
      } catch {
        /* ignore */
      }
    };
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, [key]);

  return [value, setValue];
}
