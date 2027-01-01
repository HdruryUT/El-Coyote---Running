import { useEffect, useRef } from "react";
import { createArena } from "./scene.js";

// The hologram on its rock, with the cat wandering round it, on a see-through WebGL canvas that
// fills its parent: the desert photo (components/Backdrop.jsx) shows behind.
// `mix` is how far toward night it's lit (0 day → 1 night; between = dusk).
export default function Arena({ onModel, mix = 0, danceSignal = 0, bodyMap = null }) {
  const canvasRef = useRef(null);
  const arenaRef = useRef(null);
  const latest = useRef({});
  latest.current = { mix, bodyMap, onModel };

  useEffect(() => {
    let arena;
    try {
      arena = createArena(canvasRef.current, { onModel: (v) => latest.current.onModel?.(v), mix: latest.current.mix });
    } catch (err) {
      console.warn("3D arena unavailable (no WebGL?):", err);
      return;
    }
    arenaRef.current = arena;
    if (latest.current.bodyMap) arena.setBodyMap(latest.current.bodyMap);
    return () => {
      arenaRef.current = null;
      arena.dispose();
    };
  }, []);

  useEffect(() => {
    arenaRef.current?.setMix(mix);
  }, [mix]);

  useEffect(() => {
    if (bodyMap) arenaRef.current?.setBodyMap(bodyMap);
  }, [bodyMap]);

  // Each bump of danceSignal toggles the cat's dance (the secret tap on the player name).
  useEffect(() => {
    if (danceSignal) arenaRef.current?.toggleCatDance();
  }, [danceSignal]);

  return <canvas ref={canvasRef} className="arena-canvas" aria-hidden="true" />;
}
