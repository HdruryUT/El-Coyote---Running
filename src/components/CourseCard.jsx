import { BLOCK } from "../data/plan.js";
import GlassCard from "./ui/GlassCard.jsx";
import { Lines } from "./ui/charts.jsx";

const { profile, gels, aid, source } = BLOCK.course;
const climbs = BLOCK.pacing.segments.filter((s) => s.terrain === "climb");
// One evenly spaced point per kilometre (the last is the finish), with each climb as its own line on top.
const DATA = profile.filter((_, i) => i !== profile.length - 2).map((p) => ({
  ...p,
  ...Object.fromEntries(climbs.map((c, i) => [`climb${i}`, p.mi >= c.from - 0.1 && p.mi <= c.to + 0.1 ? p.ft : null])),
}));

export default function CourseCard() {
  return (
    <GlassCard title="The course" pill={`${BLOCK.dropFt.toLocaleString()} ft net drop`}>
      <Lines
        height={190} label="Course height by mile" data={DATA}
        series={[{ key: "ft", className: "s-main", area: true }, ...climbs.map((_, i) => ({ key: `climb${i}`, className: "s-climb" }))]}
        ends={["Wallsburg", "Provo"]}
        tip={(d) => <>Mile {d.mi.toFixed(1)} · <b>about {d.ft.toLocaleString()} ft</b></>}
      />
      <div className="key"><span><i className="k-climb" />Climbs: miles {climbs.map((c) => `${c.from}–${c.to}`).join(" and ")}</span><span>{aid.length} aid stations before the finish, GU at {gels.join(", ")}</span></div>
      <p className="hint">Shape from <a href={source.url} target="_blank" rel="noreferrer">{source.label}</a>; heights are approximate and small rollers are smoothed out. Check it again when the 2027 course is confirmed: US-189 is being widened along Deer Creek.</p>
    </GlassCard>
  );
}
