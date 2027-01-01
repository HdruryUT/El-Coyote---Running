import { useState } from "react";
import { BLOCK, PAST_BLOCKS, RACE_NAME } from "../data/plan.js";
import { daysUntilRace } from "../utils/schedule.js";
import { fmtDuration } from "../utils/paces.js";
import { useGoal } from "../hooks/useGoal.js";
import courseMapImg from "../assets/course-map.jpg";
import PageHeader, { Segmented } from "../components/ui/PageHeader.jsx";
import GlassCard, { Figure } from "../components/ui/GlassCard.jsx";
import RaceDayTab from "../components/RaceDayTab.jsx";
import GearTab from "../components/GearTab.jsx";

const TABS = [{ id: "plan", label: "Race day" }, { id: "gear", label: "Gear" }, { id: "past", label: "Escalante" }];
const past = PAST_BLOCKS[0];

export default function RacePage({ now }) {
  const [tab, setTab] = useState("plan");
  const [goal] = useGoal();
  const date = new Date(BLOCK.raceDate + "T12:00:00").toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const head = tab === "past"
    ? { context: `${past.race} · October 10, 2026`, lead: past.result.time, rest: "the hard way.", facts: [`${past.climbFt.toLocaleString()} ft of climbing`, `${past.weeks.length}-week block`] }
    : { context: `${RACE_NAME} · ${date}`, lead: `${fmtDuration(goal)} at`, rest: "Utah Valley.", facts: [daysUntilRace(now) > 0 && `${daysUntilRace(now)} ${daysUntilRace(now) === 1 ? "day" : "days"} out`, `${BLOCK.startTime} start`, `${BLOCK.dropFt.toLocaleString()} ft net drop`] };
  return (
    <>
      <PageHeader {...head}>
        <Segmented label="Race section" options={TABS} value={tab} onChange={setTab} />
      </PageHeader>
      {tab === "plan" && <RaceDayTab />}
      {tab === "gear" && <GearTab />}
      {tab === "past" && <PastRace />}
    </>
  );
}

function PastRace() {
  return (
    <>
      <div className="grid two">
        <GlassCard title="Result" pill={past.result.place === 1 ? "1st place" : null}><Figure value={past.result.time} sub={past.race} /></GlassCard>
        <GlassCard title="Course"><img className="course" src={courseMapImg} alt="Escalante Marathon course map and elevation profile" /></GlassCard>
      </div>
      <GlassCard title="How it was paced" pill="Plan">
        <ul className="list">{past.pacing.sections.map((s) => <li key={s.range} className="tall"><span><b>{s.range}</b> · {s.terrain}<br /><span className="muted">{s.note}</span></span></li>)}</ul>
      </GlassCard>
      <GlassCard title="The block">
        <ul className="list">{past.weeks.map((w) => <li key={w.week}><span className="when">W{w.week}</span><span>{w.focus}</span><em>{w.dates}</em></li>)}</ul>
      </GlassCard>
    </>
  );
}
