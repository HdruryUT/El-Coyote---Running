import { useState } from "react";
import { routineFor } from "../data/routines.js";
import GlassCard from "./ui/GlassCard.jsx";
import { Segmented } from "./ui/PageHeader.jsx";

const TABS = [{ id: "before", label: "Before" }, { id: "after", label: "After" }];

// Warm-up and cool-down for a planned run. Opens on "After" once the run is logged; give it a
// `key` per day so that resets when another day is picked.
export default function RoutineCard({ day, done }) {
  const [tab, setTab] = useState(done ? "after" : "before");
  const routine = routineFor(day);
  if (!routine) return null;
  const { time, items } = routine[tab];
  return (
    <GlassCard title={tab === "before" ? "Warm up" : "Cool down"} pill={time}>
      <Segmented label="Before or after the run" options={TABS} value={tab} onChange={setTab} />
      <ul className="list routine">
        {items.map(([name, amount, how]) => <li key={name}><span><b>{name}</b><br /><span className="muted">{how}</span></span>{amount && <em>{amount}</em>}</li>)}
      </ul>
      {tab === "after" && <p className="hint">Stretch gently, never into pain. Skip any that bother you.</p>}
    </GlassCard>
  );
}
