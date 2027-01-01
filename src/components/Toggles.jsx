// Time of day — each changes the desert photo + recolours the UI and has its own soundtrack
// (src/game/tracks.js). Auto follows the real sun where you are, dusk and all.
const MODES = [
  { id: "day", label: "Day", title: "Day · golden hour · Desert Ride soundtrack" },
  { id: "night", label: "Night", title: "Night · moonlight · Coyote Moon soundtrack" },
  { id: "auto", label: "Auto", title: "Auto · follows the real sun where you are" },
];

const SunIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
    <circle cx="12" cy="12" r="4.5" fill="currentColor" />
    <path d="M12 2.5v2.5M12 19v2.5M2.5 12h2.5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" />
  </svg>
);
const MoonIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" fill="currentColor" /></svg>
);
// Auto: the sun half-set on the horizon.
const HorizonIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
    <path d="M6.5 16a5.5 5.5 0 0 1 11 0Z" fill="currentColor" />
    <path d="M2.5 19.5h19M12 4.5v2.5M4.6 8.6l1.8 1.8M19.4 8.6l-1.8 1.8" />
  </svg>
);
const MODE_ICON = { day: SunIcon, night: MoonIcon, auto: HorizonIcon };

export function ModeToggle({ mode, onSelect }) {
  return (
    <div className="mode-toggle" role="radiogroup" aria-label="Colour mode and soundtrack">
      {MODES.map((m) => {
        const Icon = MODE_ICON[m.id];
        return (
        <button
          key={m.id}
          role="radio"
          aria-checked={mode === m.id}
          className={`mode-btn mode-${m.id} ${mode === m.id ? "active" : ""}`}
          onClick={() => onSelect(m.id)}
          title={m.title}
        >
          <span className="mode-dot" aria-hidden="true"><Icon /></span>
          <span className="mode-label">{m.label}</span>
        </button>
        );
      })}
    </div>
  );
}

export function SoundToggle({ on, onToggle }) {
  return (
    <button className={`sound-toggle ${on ? "on" : ""}`} onClick={onToggle} title={on ? "Mute music" : "Play music"} aria-label="Music" aria-pressed={on}>
      <span className="eq" aria-hidden="true"><i /><i /><i /><i /></span>
      
    </button>
  );
}
