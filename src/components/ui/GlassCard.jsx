// A glass card: uppercase label top left, optional status pill (or any node) top right.
export default function GlassCard({ title, pill, className = "", note, children, ...rest }) {
  return (
    <section className={`card ${className}`} {...rest}>
      {(title || pill) && (
        <div className="card-head">
          {title && <h2>{title}</h2>}
          {pill && (typeof pill === "string" ? <span className="pill">{pill}</span> : pill)}
        </div>
      )}
      {children}
      {note && <div className="card-note">{note}</div>}
    </section>
  );
}

// A large thin number with its unit.
export function Figure({ value, unit, sub }) {
  return (
    <>
      <div className="figure">{value}{unit && <small>{unit}</small>}</div>
      {sub && <div className="figure-sub">{sub}</div>}
    </>
  );
}

// Horizontal bars: [{ label, share (0–1), value, sub }]
export function Meters({ rows }) {
  return (
    <div className="meters">
      {rows.map((r) => (
        <div className="meter" key={r.label} title={r.sub}>
          <span>{r.label}</span>
          <i><b style={{ width: `${Math.max(0, Math.min(1, r.share)) * 100}%` }} /></i>
          <em>{r.value}</em>
        </div>
      ))}
    </div>
  );
}
