import { useState } from "react";

// The real desert behind every page: Monument Valley at golden hour by day, the Milky Way over
// Chesler Park in Canyonlands by night (credits in public/backdrops/CREDITS.txt). `mix` blends
// night over day, so Auto passes through dusk. To use your own photos, replace the files in
// public/backdrops/ (each has a tall "-phone" crop).
function Photo({ name, opacity }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <picture>
      <source media="(max-width: 760px) and (orientation: portrait)" srcSet={`/backdrops/${name}-phone.webp`} />
      <img
        src={`/backdrops/${name}.webp`} alt="" style={{ opacity: loaded ? opacity : 0 }}
        ref={(el) => el?.complete && el.naturalWidth && !loaded && setLoaded(true)}
        onLoad={() => setLoaded(true)}
      />
    </picture>
  );
}

export default function Backdrop({ mix }) {
  // Each photo is only fetched once it's needed, then kept so switching back fades smoothly.
  const [used, setUsed] = useState({ day: mix < 1, night: mix > 0 });
  if ((mix < 1 && !used.day) || (mix > 0 && !used.night)) {
    setUsed({ day: used.day || mix < 1, night: used.night || mix > 0 });
  }
  return (
    <div className="backdrop" aria-hidden="true">
      {used.day && <Photo name="day" opacity={1} />}
      {used.night && <Photo name="night" opacity={mix} />}
    </div>
  );
}
