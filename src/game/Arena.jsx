import { useEffect, useRef } from "react";
import { createArena } from "./scene.js";

let arena = null; // one for the life of the app; see createArena

// The hologram on its rock, with the cat wandering round it, on a see-through WebGL canvas that
// fills its parent: the desert photo (components/Backdrop.jsx) shows behind.
// `mix` is how far toward night it's lit (0 day → 1 night; between = dusk).
export default function Arena({ mix = 0, danceSignal = 0, bodyMap = null }) {
  const host = useRef(null);

  useEffect(() => {
    try {
      arena ??= createArena({ mix });
      arena.attach(host.current);
    } catch (err) {
      console.warn("3D arena unavailable (no WebGL?):", err);
      return;
    }
    return () => arena.detach();
  }, []);

  useEffect(() => {
    arena?.setMix(mix);
  }, [mix]);

  useEffect(() => {
    if (bodyMap) arena?.setBodyMap(bodyMap);
  }, [bodyMap]);

  // Each bump of danceSignal toggles the cat's dance (the secret tap on the player name).
  useEffect(() => {
    if (danceSignal) arena?.toggleCatDance();
  }, [danceSignal]);

  return <div ref={host} className="arena-host" />;
}
