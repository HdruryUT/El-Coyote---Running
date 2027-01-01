import { useEffect, useRef, useState } from "react";

// Small SVG charts, drawn at the card's real pixel width so text and strokes never stretch.
// Cream marks on glass; the accent marks "now". Every plotted value is reachable by hover,
// touch or keyboard focus.

export function useWidth(initial = 320) {
  const ref = useRef(null);
  const [w, setW] = useState(initial);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(120, Math.round(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// Smooth path through points, with the control points held between neighbours so the curve never
// overshoots the data.
export function smoothPath(points) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)], p1 = points[i], p2 = points[i + 1], p3 = points[Math.min(points.length - 1, i + 2)];
    const clamp = (y) => Math.min(Math.max(y, Math.min(p1.y, p2.y)), Math.max(p1.y, p2.y));
    d += ` C ${p1.x + (p2.x - p0.x) / 6} ${clamp(p1.y + (p2.y - p0.y) / 6)}, ${p2.x - (p3.x - p1.x) / 6} ${clamp(p2.y - (p3.y - p1.y) / 6)}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function Tip({ x, y, width, children }) {
  // Flip to the other side near the right edge.
  const right = x > width * 0.6;
  return (
    <div className="tip" style={{ left: x, top: y, transform: `translate(${right ? "calc(-100% - 10px)" : "10px"}, -50%)` }}>
      {children}
    </div>
  );
}

// Progress ring with something in the middle.
export function Ring({ share, size = 170, label, children }) {
  const r = size / 2 - 9, c = 2 * Math.PI * r;
  const s = Math.max(0, Math.min(1, share || 0));
  return (
    <div className="ring" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" />
        {s > 0 && (
          <circle
            cx={size / 2} cy={size / 2} r={r} className="ring-fill"
            strokeDasharray={`${c * s} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        )}
      </svg>
      <div className="ring-mid">{children}</div>
    </div>
  );
}

// Vertical bars. data = [{ label, value, ghost?, active?, tip }] — ghost is an outlined target
// behind the bar (planned vs done).
export function Bars({ data, height = 130, label, every = 1 }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const max = Math.max(1, ...data.map((d) => Math.max(d.value || 0, d.ghost || 0)));
  const plot = height - 20, slot = w / data.length, bar = Math.min(34, Math.max(3, slot * 0.68));
  const r = Math.min(7, bar / 3);
  const at = hover != null ? data[hover] : null;
  const box = (v) => ({ height: Math.max(v ? 3 : 0, (v / max) * (plot - 4)) });
  return (
    <div className="chart" ref={ref} onMouseLeave={() => setHover(null)}>
      <svg width={w} height={height} role="group" aria-label={label}>
        {data.map((d, i) => {
          const x = i * slot + (slot - bar) / 2, v = box(d.value || 0).height, g = box(d.ghost || 0).height;
          return (
            <g
              key={i} tabIndex={0} role="img" aria-label={d.tip}
              onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(null)} onClick={() => setHover(i)}
            >
              <rect x={i * slot} y={0} width={slot} height={height} fill="transparent" />
              {d.ghost > 0 && <rect x={x + 0.5} y={plot - g} width={bar - 1} height={g} rx={r} className="bar-ghost" />}
              {d.value > 0
                ? <rect x={x} y={plot - v} width={bar} height={v} rx={Math.min(r, v / 2)} className={`bar ${d.active ? "active" : ""}`} />
                : !d.ghost && <rect x={x} y={plot - 3} width={bar} height={3} rx={1.5} className="bar-none" />}
              {i % every === 0 && <text x={i * slot + slot / 2} y={height - 3} textAnchor="middle" className={d.active ? "axis now" : "axis"}>{d.label}</text>}
            </g>
          );
        })}
      </svg>
      {at && <Tip x={hover * slot + slot / 2} y={plot / 2} width={w}>{at.tip}</Tip>}
    </div>
  );
}

// Lines over a shared x. series = [{ key, className, area? }], data = array of objects.
export function Lines({ data, series, height = 120, label, tip, min, max, ends }) {
  const [ref, w] = useWidth();
  const [hover, setHover] = useState(null);
  const vals = data.flatMap((d) => series.map((s) => d[s.key])).filter((v) => v != null);
  if (data.length < 2 || !vals.length) return null;
  const lo = min ?? Math.min(...vals), hi = max ?? Math.max(...vals), span = hi - lo || 1;
  const plot = height - (ends ? 20 : 4);
  const X = (i) => 5 + (i / (data.length - 1)) * (w - 10);
  const Y = (v) => 5 + (1 - (v - lo) / span) * (plot - 10);
  const pick = (clientX) => {
    const b = ref.current.getBoundingClientRect();
    setHover(Math.max(0, Math.min(data.length - 1, Math.round(((clientX - b.left - 5) / (w - 10)) * (data.length - 1)))));
  };
  const onKey = (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setHover((h) => Math.max(0, Math.min(data.length - 1, (h ?? data.length - 1) + step)));
  };
  return (
    <div className="chart" ref={ref} tabIndex={0} role="group" aria-label={`${label}. Arrow keys read values.`} onKeyDown={onKey} onBlur={() => setHover(null)}
      onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setHover(null)}>
      <svg width={w} height={height} aria-hidden="true">
        {series.map((s) => {
          const pts = data.map((d, i) => d[s.key] != null && { x: X(i), y: Y(d[s.key]) }).filter(Boolean);
          const path = smoothPath(pts), last = pts[pts.length - 1];
          return (
            <g key={s.key} className={s.className}>
              {s.area && <path d={`${path} L ${last.x} ${plot} L ${pts[0].x} ${plot} Z`} className="area" />}
              <path d={path} className="line" />
              <circle cx={last.x} cy={last.y} r={4} className="end" />
            </g>
          );
        })}
        {hover != null && <line x1={X(hover)} x2={X(hover)} y1={0} y2={plot} className="cross" />}
        {ends && <><text x={5} y={height - 3} className="axis">{ends[0]}</text><text x={w - 5} y={height - 3} textAnchor="end" className="axis">{ends[1]}</text></>}
      </svg>
      {hover != null && <Tip x={X(hover)} y={plot / 2} width={w}><span aria-live="polite">{tip(data[hover])}</span></Tip>}
    </div>
  );
}

// A year of days, one column per week (Mon–Sun). days: Map "YYYY-MM-DD" → { minutes }.
const STEPS = [0, 30, 60, 90]; // minutes: more than each → the next shade
export function Heatmap({ year, days, keyOf, tip }) {
  const [hover, setHover] = useState(null);
  const box = useRef(null);
  const first = new Date(year, 0, 1, 12), lead = (first.getDay() + 6) % 7;
  const count = new Date(year, 1, 29).getMonth() === 1 ? 366 : 365;
  const cells = Array.from({ length: count }, (_, i) => new Date(year, 0, 1 + i, 12));
  const weeks = Math.ceil((lead + count) / 7);
  const today = keyOf(new Date());
  // On phones the grid scrolls; open it on the current part of the year.
  useEffect(() => {
    const el = box.current?.querySelector(".now") ;
    if (el && box.current.scrollWidth > box.current.clientWidth) box.current.scrollLeft = el.offsetLeft - box.current.clientWidth + 40;
  }, [year]);
  return (
    <div className="heat-wrap">
      <div className="heat-scroll" ref={box} onMouseLeave={() => setHover(null)} tabIndex={0} role="group" aria-label={`Minutes trained each day of ${year}`}>
        <div className="heat" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(10px, 1fr))` }}>
          {Array.from({ length: 12 }, (_, m) => {
            const d = Math.round((Date.UTC(year, m, 1) - Date.UTC(year, 0, 1)) / 86400000);
            return <span key={m} className="heat-month" style={{ gridColumn: `${Math.floor((lead + d) / 7) + 1} / span 4` }}>{new Date(year, m, 1).toLocaleDateString(undefined, { month: "short" })}</span>;
          })}
          {cells.map((d, i) => {
            const key = keyOf(d), min = days.get(key)?.minutes || 0;
            const level = STEPS.filter((s) => min > s).length;
            return (
              <i
                key={key} className={`l${level} ${key === today ? "now" : ""} ${key > today ? "future" : ""}`}
                style={{ gridColumn: Math.floor((lead + i) / 7) + 1, gridRow: ((lead + i) % 7) + 2 }}
                onMouseEnter={() => setHover(d)} onClick={() => setHover(d)}
              />
            );
          })}
        </div>
      </div>
      <div className="heat-foot">
        <span aria-live="polite">{hover ? tip(hover) : "Hover or tap a day"}</span>
        <span className="heat-key">Less <i className="l0" /><i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" /> More</span>
      </div>
    </div>
  );
}

// A run's route, drawn from its GPS line on its own (no map tiles, so nothing leaves the browser).
export function Route({ points, height = 150 }) {
  const [ref, w] = useWidth();
  if (!points?.length) return null;
  const k = Math.cos((points[0][0] * Math.PI) / 180);
  const xs = points.map((p) => p[1] * k), ys = points.map((p) => -p[0]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), dx = Math.max(...xs) - x0 || 1e-6, dy = Math.max(...ys) - y0 || 1e-6;
  const s = Math.min((w - 32) / dx, (height - 32) / dy);
  const at = (i) => [(w - dx * s) / 2 + (xs[i] - x0) * s, (height - dy * s) / 2 + (ys[i] - y0) * s];
  const start = at(0);
  return (
    <div className="route" ref={ref}>
      <svg width={w} height={height} role="img" aria-label="Route of the run">
        <polyline points={xs.map((_, i) => at(i).join(",")).join(" ")} />
        <circle cx={start[0]} cy={start[1]} r={4.5} />
      </svg>
    </div>
  );
}
