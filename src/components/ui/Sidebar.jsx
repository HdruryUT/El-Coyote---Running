import { useEffect, useRef, useState } from "react";
import CoyoteLogo from "../CoyoteLogo.jsx";
import { IconMore } from "../icons.jsx";

// Icon rail on the left; on phones a bar along the bottom with the first few pages and a "More"
// sheet for the rest. `pages` = [{ id, label, Icon }]
const ON_BAR = 4;

export default function Sidebar({ pages, page, onSelect, onHover, connected }) {
  const [open, setOpen] = useState(false);
  const refs = useRef([]);
  const inMore = pages.findIndex((p) => p.id === page) >= ON_BAR;

  useEffect(() => {
    if (!open) return;
    const close = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  function pick(id) {
    setOpen(false);
    onSelect(id);
  }

  function onKey(e) {
    const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const at = refs.current.indexOf(document.activeElement);
    refs.current[(at + step + pages.length) % pages.length]?.focus();
  }

  return (
    <>
      {open && <div className="sheet-shade" onClick={() => setOpen(false)} />}
      <nav className={`sidebar ${open ? "open" : ""}`} aria-label="Pages" onKeyDown={onKey}>
        <button className="sidebar-brand" onClick={() => pick("home")} aria-label="El Coyote, home">
          <CoyoteLogo size={34} />
        </button>
        {pages.map((p, i) => (
          <button
            key={p.id}
            ref={(el) => (refs.current[i] = el)}
            className={`nav-item ${page === p.id ? "active" : ""} ${i >= ON_BAR ? "in-more" : ""}`}
            aria-current={page === p.id ? "page" : undefined}
            onClick={() => pick(p.id)}
            onMouseEnter={() => page !== p.id && onHover?.()}
          >
            <p.Icon size={21} />
            <span>{p.label}</span>
          </button>
        ))}
        <button className={`nav-item nav-more ${inMore ? "active" : ""}`} aria-expanded={open} onClick={() => setOpen(!open)}>
          <IconMore size={21} />
          <span>More</span>
        </button>
        <i className={`sidebar-status ${connected ? "on" : ""}`} role="img" aria-label={connected ? "Strava connected" : "Strava not connected"} title={connected ? "Strava connected" : "Strava not connected"} />
      </nav>
    </>
  );
}
