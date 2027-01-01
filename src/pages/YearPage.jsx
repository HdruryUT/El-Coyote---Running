import { useMemo, useState } from "react";
import { PAST_BLOCKS, RACE_RESULT, BLOCK } from "../data/plan.js";
import { localStart } from "../services/strava.js";
import { yearStats } from "../utils/stats.js";
import { dateKey } from "../utils/log.js";
import PageHeader, { Segmented } from "../components/ui/PageHeader.jsx";
import GlassCard, { Figure, Meters } from "../components/ui/GlassCard.jsx";
import { Bars, Heatmap } from "../components/ui/charts.jsx";
import { Empty } from "./HomePage.jsx";

const n = (x) => Math.round(x).toLocaleString();
const shortDate = (d) => new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const MONTHS = Array.from({ length: 12 }, (_, m) => new Date(2026, m, 1).toLocaleDateString(undefined, { month: "short" }));

// Races already run, newest first.
const RACES = [BLOCK, ...PAST_BLOCKS].filter((b) => b.result).map((b) => ({ ...b.result, date: b.raceDate, climbFt: b.climbFt }));

export default function YearPage({ now, activities, isDemo, goTo }) {
  const years = useMemo(() => {
    const seen = new Set((activities || []).map((a) => new Date(localStart(a)).getFullYear()));
    RACES.forEach((r) => seen.add(Number(r.date.slice(0, 4))));
    return [...seen].sort((a, b) => b - a);
  }, [activities, now]);
  const [year, setYear] = useState(years[0]);
  const s = useMemo(() => yearStats(activities, year, now), [activities, year, now]);
  const race = RACES.find((r) => r.date.startsWith(String(year)));

  const raceCard = race && (
    <GlassCard title="Race of the year" pill={race.place === 1 ? "1st place" : null} className="race-year">
      <Figure value={race.time} sub={<><b>{race.race}</b><br />26.2 mi · {shortDate(race.date + "T12:00:00")}{race.climbFt ? ` · ${race.climbFt.toLocaleString()} ft of climbing` : ""}</>} />
    </GlassCard>
  );

  return (
    <>
      <PageHeader
        context={`${year} · Year in review`}
        lead={s.sessions ? `${n(s.sessions)} sessions.` : race ? `${race.time}` : "A blank page."}
        rest={s.sessions ? `${n(s.daysMoving)} days moving.` : race ? `at ${race.race}.` : null}
        facts={s.sessions ? [`${n(s.hours)} hours`, `${n(s.miles)} mi run`, `${n(s.climbFt)} ft climbed`, isDemo && "Demo data"] : []}
      >
        {years.length > 1 && <Segmented label="Year" options={years.map((y) => ({ id: y, label: y }))} value={year} onChange={setYear} />}
      </PageHeader>

      {!s.sessions ? (
        <div className="grid two">
          <GlassCard title="Every day you trained"><Empty goTo={goTo}>Sync Strava to fill in {year}: a square for every day, miles by month, your longest streak.</Empty></GlassCard>
          {raceCard}
        </div>
      ) : (
        <>
          <div className="grid year-top">
            <GlassCard title="Every day you trained" pill="Minutes per day">
              <Heatmap year={year} days={s.days} keyOf={dateKey}
                tip={(d) => { const x = s.days.get(dateKey(d)); return `${shortDate(d)}: ${x ? `${Math.round(x.minutes)} min, ${x.activities.map((a) => a.name).join(" + ")}` : "rest"}`; }} />
            </GlassCard>
            {raceCard}
          </div>
          <div className="grid year-low">
            <GlassCard title="Miles by month" pill={`Peak ${MONTHS[s.peak]} · ${n(s.months[s.peak].miles)} mi`}>
              <Bars height={190} label={`Miles run each month of ${year}`}
                data={s.months.map((m, i) => ({ label: MONTHS[i], value: m.miles, active: year === now.getFullYear() && i === now.getMonth(), tip: `${MONTHS[i]}: ${n(m.miles)} mi, ${n(m.minutes / 60)} h in total` }))} />
            </GlassCard>
            <GlassCard title="By sport" pill="Hours">
              <Meters rows={s.sports.slice(0, 6).map((x) => ({ label: x.name, share: x.hours / s.sports[0].hours, value: `${n(x.hours)} h` }))} />
            </GlassCard>
            <GlassCard title="Highlights">
              <div className="highlights">
                <div><Figure value={s.streak.days} unit="days" sub={<>Longest streak<br />{s.streak.from && `${shortDate(s.streak.from)} to ${shortDate(s.streak.to)}`}</>} /></div>
                {s.longest && (
                  <button className="plain" onClick={() => goTo("analyzer", s.longest.id)}>
                    <Figure value={s.longest.miles.toFixed(1)} unit="mi" sub={<>Longest run<br />{shortDate(s.longest.date)}</>} />
                  </button>
                )}
              </div>
            </GlassCard>
          </div>
        </>
      )}
    </>
  );
}
