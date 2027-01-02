import { useState, useEffect, useMemo } from "react";
import { computeZones } from "./utils/paces.js";
import { bestEffort, everyRun } from "./services/strava.js";
import { bodyStatus } from "./utils/bodyStatus.js";
import { useLocalStorage } from "./hooks/useLocalStorage.js";
import { useStravaAutoSync } from "./hooks/useStravaAutoSync.js";
import { useStrava } from "./hooks/useStrava.js";
import { useHealth } from "./hooks/useHealth.js";
import { demoHealth } from "./utils/recovery.js";
import { useToday } from "./hooks/useToday.js";
import { useTimeOfDay } from "./hooks/useTimeOfDay.js";
import { setSoundEnabled, setTrack, unlockAudio, playHover, playSelect } from "./game/audio.js";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Backdrop from "./components/Backdrop.jsx";
import Sidebar from "./components/ui/Sidebar.jsx";
import { ModeToggle, SoundToggle } from "./components/Toggles.jsx";
import HomePage from "./pages/HomePage.jsx";
import CalendarPage from "./pages/CalendarPage.jsx";
import AnalyzerPage from "./pages/AnalyzerPage.jsx";
import YearPage from "./pages/YearPage.jsx";
import StrengthPage from "./components/StrengthTab.jsx";
import FuelPage from "./pages/FuelPage.jsx";
import RacePage from "./pages/RacePage.jsx";
import PacesPage from "./pages/PacesPage.jsx";
import ConnectionsPage from "./pages/ConnectionsPage.jsx";
import { IconHome, IconCalendar, IconPulse, IconYear, IconDumbbell, IconEating, IconFlag, IconGauge, IconLink } from "./components/icons.jsx";

// `about` is the line on the page's tile on Home.
const PAGES = [
  { id: "home", label: "Home", Icon: IconHome },
  { id: "calendar", label: "Calendar", Icon: IconCalendar, about: "Every workout to race day, planned against done." },
  { id: "analyzer", label: "Analyzer", Icon: IconPulse, about: "Any run up close: pace, heart rate, splits." },
  { id: "strength", label: "Strength", Icon: IconDumbbell, about: "Monday and Friday sessions for this phase." },
  { id: "fuel", label: "Fuel", Icon: IconEating, about: "Long-run fueling, daily eating, groceries." },
  { id: "race", label: "Race", Icon: IconFlag, about: "Pacing, watch plan, race morning and gear." },
  { id: "paces", label: "Paces", Icon: IconGauge, about: "Training paces, and how close the goal is." },
  { id: "year", label: "Year", Icon: IconYear, about: "Every day you trained, and the best of it." },
  { id: "connections", label: "Connections", Icon: IconLink, about: "Strava and Apple Health: what's synced and when." },
];

// Coming back from Strava's sign-in, land on Connections.
const stravaResult = () => new URLSearchParams(window.location.search).get("strava");

export default function App() {
  const [page, setPage] = useState(() => (stravaResult() ? "connections" : "home"));
  const [denied] = useState(() => stravaResult() === "denied");
  const [runId, setRunId] = useState(null);
  const [effort, setEffort] = useLocalStorage("orca.effort", null);
  const [sound, setSound] = useLocalStorage("orca.sound", false);
  const { choice, mix, mode, choose } = useTimeOfDay();
  const now = useToday();
  useStravaAutoSync();
  const strava = useStrava();
  const { activities, isDemo } = strava;
  const health = useHealth();
  // Real Health data wins; the demo's made-up nights only fill in beside demo runs.
  const demoNights = isDemo && !health.days?.length;
  const nights = useMemo(() => (demoNights ? demoHealth(now) : health.days), [demoNights, health.days, now]);
  const weightLbs = demoNights ? null : [...(health.days || [])].reverse().find((d) => d.weight)?.weight ?? null;

  const zones = useMemo(() => computeZones(effort), [effort]);
  // Training load needs a threshold pace: from the saved paces, or the best synced run.
  const thresholdSec = useMemo(() => {
    const z = (zones || computeZones(bestEffort(everyRun(activities).filter((r) => r.miles >= 3))))?.zones.tempo;
    return z ? (z.lo + z.hi) / 2 : null;
  }, [zones, activities]);
  const body = useMemo(() => bodyStatus(activities, now), [activities, now]);

  // Track first, so turning sound on (possibly in the same render) starts the right song.
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", mode === "night" ? "#0e0f1b" : "#24160e");
    setTrack(mode);
  }, [mode]);
  useEffect(() => { setSoundEnabled(sound); }, [sound]);

  useEffect(() => {
    if (stravaResult()) window.history.replaceState({}, "", window.location.pathname);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = page === "home" ? "El Coyote" : `${PAGES.find((p) => p.id === page).label} · El Coyote`;
  }, [page]);

  function goTo(id, run) {
    if (run !== undefined) setRunId(run);
    if (id === page) return;
    playSelect();
    setPage(id);
  }

  // Picking a time of day is also "play that song", so it turns the music on.
  function pickMode(id) {
    unlockAudio(); // inside the tap itself — iOS won't start audio from the effect that follows
    playSelect();
    choose(id);
    if (!sound) setSound(true);
  }

  const shared = { now, zones, activities, isDemo, goTo };
  return (
    <>
      <Backdrop mix={mix} />
      <IntroTitle />
      <Sidebar pages={PAGES} page={page} onSelect={goTo} onHover={playHover} connected={strava.connected} />
      <div className="top-controls">
        <ModeToggle mode={choice} onSelect={pickMode} />
        <SoundToggle on={sound} onToggle={() => { if (!sound) unlockAudio(); setSound(!sound); }} />
      </div>
      <main className="page" key={page}>
        <ErrorBoundary>
        {page === "home" && <HomePage {...shared} thresholdSec={thresholdSec} body={body} mix={mix} pages={PAGES} nights={nights} demoNights={demoNights} />}
        {page === "calendar" && <CalendarPage {...shared} />}
        {page === "analyzer" && <AnalyzerPage {...shared} runId={runId} onPick={setRunId} />}
        {page === "year" && <YearPage {...shared} />}
        {page === "strength" && <StrengthPage />}
        {page === "fuel" && <FuelPage zones={zones} healthWeight={weightLbs} />}
        {page === "race" && <RacePage now={now} />}
        {page === "paces" && <PacesPage {...shared} effort={effort} onSetEffort={setEffort} />}
        {page === "connections" && <ConnectionsPage now={now} strava={strava} health={health} denied={denied} />}
        </ErrorBoundary>
        <footer className="footer">
          El Coyote · your training data is yours alone
          <div>Photos: Romain Guy (CC0), NPS / Emily Ogden. Cat model: J-Toastie (CC-BY 3.0, via Poly Pizza).</div>
        </footer>
      </main>
    </>
  );
}

// The name over the desert for a moment on the first visit of a session.
function IntroTitle() {
  const [show, setShow] = useState(() => {
    try {
      return !sessionStorage.getItem("orca.introSeen") && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (!show) return;
    try { sessionStorage.setItem("orca.introSeen", "1"); } catch { /* private mode */ }
    const done = () => setShow(false);
    const t = setTimeout(done, 2400);
    window.addEventListener("pointerdown", done);
    window.addEventListener("keydown", done);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerdown", done);
      window.removeEventListener("keydown", done);
    };
  }, [show]);
  if (!show) return null;
  return <div className="intro-title" aria-hidden="true"><span>El Coyote</span><small>Marathon Provisions Co.</small></div>;
}
