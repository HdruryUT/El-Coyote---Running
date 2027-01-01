// The top of every page: a small context line, one headline sentence, and a few key facts.
// `lead` is the first half of the sentence, `rest` the quieter second half.
export default function PageHeader({ context, lead, rest, facts = [], children }) {
  return (
    <header className="page-head">
      <div>
        <div className="page-context">{context}</div>
        <h1>{lead} {rest && <span>{rest}</span>}</h1>
        {facts.filter(Boolean).length > 0 && (
          <ul className="page-facts">{facts.filter(Boolean).map((f) => <li key={f}>{f}</li>)}</ul>
        )}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </header>
  );
}

// A row of pill-shaped choices: options = [{ id, label }]
export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={o.id === value} className={o.id === value ? "active" : ""} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
