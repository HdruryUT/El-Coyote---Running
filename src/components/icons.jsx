// Minimal line-icon set for primary navigation — replaces emoji so the tab bar and
// quick-nav read as one consistent system instead of mixed OS emoji glyphs.
// Shared spec: 24x24 viewBox, stroke = currentColor (inherits button text color),
// 1.8px stroke, round caps/joins, no fill (except the tiny gauge needle dot).

const base = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
};

function Svg({ size, children }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" {...base} style={{ display: "block" }}>
      {children}
    </svg>
  );
}

export function IconHome({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6 10v9h5v-5h2v5h5v-9" />
    </Svg>
  );
}

export function IconCalendar({ size = 18 }) {
  return (
    <Svg size={size}>
      <rect x="4" y="5" width="16" height="15" rx="2.5" />
      <path d="M4 9.5h16" />
      <path d="M8 3v4M16 3v4" />
      <path d="M9 13.5h2M13 13.5h2M9 16.5h2M13 16.5h2" />
    </Svg>
  );
}

export function IconEating({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M7 3v5a2 2 0 0 0 4 0V3" />
      <path d="M9 8v13" />
      <path d="M16 3c2.2 1 3.2 3 3.2 6s-1 5-3.2 6" />
      <path d="M16 3v18" />
    </Svg>
  );
}

export function IconFlag({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M6 3v18" />
      <path d="M6 4.5h12l-3 3.75 3 3.75H6" />
    </Svg>
  );
}

export function IconGauge({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M4.5 15a7.5 7.5 0 0 1 15 0" />
      <path d="M12 15l3.6-3.6" />
      <circle cx="12" cy="15" r="1.3" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function IconDumbbell({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M4 10v4M2.5 9.5v5M6.5 8v8" />
      <path d="M20 10v4M21.5 9.5v5M17.5 8v8" />
      <path d="M6.5 12h11" />
    </Svg>
  );
}

export function IconPulse({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M3 12.5h4l2.5-7 4.5 13 2.5-6H21" />
    </Svg>
  );
}

export function IconYear({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" />
      <path d="M8 5.5H4.5c0 3 1.3 4.7 3.8 5M16 5.5h3.5c0 3-1.3 4.7-3.8 5" />
      <path d="M12 13v4M8.5 20h7M10 20v-1.5a2 2 0 0 1 4 0V20" />
    </Svg>
  );
}

export function IconLink({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" />
    </Svg>
  );
}

export function IconMore({ size = 18 }) {
  return (
    <Svg size={size}>
      <path d="M5 7h14M5 12h14M5 17h14" />
    </Svg>
  );
}
