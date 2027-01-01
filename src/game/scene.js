// The player figure slowly turning on a sandstone rock ringed by a lasso, with the cat roaming
// round it. The canvas is see-through: the desert behind is a real photo (components/Backdrop.jsx),
// and two times of day — golden hour and moonlight — relight the scene to match it.
//
// The figure is a 3D scan of you if one exists at MODEL_URL (drop a .glb in public/models/),
// otherwise a procedurally built hologram stand-in (in a cowboy hat).
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createCat } from "./cat.js";
import { buildCowboyHat } from "./hat.js";

export const MODEL_URL = "/models/me.glb";

const FIGURE_HEIGHT = 1.8; // scans are rescaled to this height (meters) whatever units they export in
const PEDESTAL_TOP = 0.16;
const LOOK_AT = new THREE.Vector3(0, 0.84, 0);

// Per-mode palette. Every scenery material is tagged with one of these keys (userData.tone) and
// recoloured as the mode blends day (0) ↔ night (1); numbers are light levels.
const c = (hex) => new THREE.Color(hex);
const THEME = {
  day: {
    sandstone: c(0x6e3626), sandstoneTop: c(0x8d4f38), hemiSky: c(0xffd8ac), hemiGround: c(0x7a4a2a),
    key: c(0xffb070), fill: c(0xffe4c8), dust: c(0xffd9a0),
    // The hologram: cream thread by day (the sky behind it is orange), turquoise by night.
    holo: c(0xf0e1c4),
    hemiI: 0.75, keyI: 1.9, fillI: 0.7, exposure: 0.95, glow: 0.55,
  },
  night: {
    sandstone: c(0x4c3b44), sandstoneTop: c(0x5e4a52), hemiSky: c(0x5b6b9c), hemiGround: c(0x121020),
    key: c(0xa8b8ff), fill: c(0x7080b8), dust: c(0xa8b8e0),
    holo: c(0x4fc1b0),
    hemiI: 0.9, keyI: 1.5, fillI: 0.6, exposure: 1.1, glow: 0.42,
  },
};

// Seeded random, so the scenery is laid out the same on every visit.
function rng(seed) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function toned(mat, tone) {
  mat.userData.tone = tone;
  return mat;
}
const standard = (tone, opts = {}) => toned(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...opts }), tone);

function radialTexture(stops) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d");
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, col] of stops) grd.addColorStop(at, col);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function disposeObject(root) {
  root.traverse((n) => {
    n.geometry?.dispose();
    const mats = Array.isArray(n.material) ? n.material : n.material ? [n.material] : [];
    for (const m of mats) {
      for (const k in m) if (m[k]?.isTexture) m[k].dispose();
      m.dispose();
    }
  });
}

// Grain and banding for the sandstone, in greys so the day / night tint shows through.
function stoneTexture(seed) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const g = cv.getContext("2d"), r = rng(seed);
  g.fillStyle = "#d8d8d8";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 9000; i++) {
    const v = 130 + Math.floor(r() * 125);
    g.fillStyle = `rgba(${v},${v},${v},0.5)`;
    g.fillRect(r() * 256, r() * 256, 1 + r() * 3, 1 + r() * 1.5);
  }
  for (let y = 0; y < 256; y += 10 + r() * 22) {
    g.fillStyle = `rgba(60,60,60,${0.1 + r() * 0.16})`;
    g.fillRect(0, y, 256, 1 + r() * 4);
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// The figure's rock: a sandstone slab with an irregular edge, on a darker stratum.
function buildPedestal(scene) {
  const g = new THREE.Group();
  const slab = (rTop, rBot, h, y, tone, seed) => {
    const geo = new THREE.CylinderGeometry(rTop, rBot, h, 22, 1);
    const p = geo.attributes.position;
    const rr = rng(seed), wob = Array.from({ length: 23 }, () => 0.9 + rr() * 0.16);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      if (Math.hypot(x, z) < 1e-3) continue;
      const seg = Math.round(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 22) % 22;
      p.setX(i, x * wob[seg]);
      p.setZ(i, z * wob[seg]);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, standard(tone, { flatShading: true, map: stoneTexture(seed), roughness: 1, envMapIntensity: 0.4 }));
    m.position.y = y;
    g.add(m);
  };
  slab(1.12, 1.3, 0.12, 0.02, "sandstone", 5);
  slab(1.02, 1.1, 0.1, PEDESTAL_TOP - 0.05, "sandstoneTop", 9);

  // A wide soft shadow seats the rock on the photographed ground behind it.
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(2.5, 64),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0, "rgba(20,8,4,0.85)"], [0.5, "rgba(20,8,4,0.6)"], [1, "rgba(20,8,4,0)"]]), transparent: true, depthWrite: false })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.renderOrder = -1;
  g.add(ground);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.5, 48),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0, "rgba(0,0,0,0.6)"], [1, "rgba(0,0,0,0)"]]), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = PEDESTAL_TOP + 0.003;
  g.add(shadow);
  scene.add(g);
}

// The cap's orange rope, as a lasso lying on the sand around the rock, its tail trailing off.
function ropeTexture() {
  const cv = document.createElement("canvas");
  cv.width = 64;
  cv.height = 16;
  const g = cv.getContext("2d");
  g.fillStyle = "#e8913a";
  g.fillRect(0, 0, 64, 16);
  g.strokeStyle = "#a95a1c";
  g.lineWidth = 3;
  for (let x = -16; x < 80; x += 8) {
    g.beginPath();
    g.moveTo(x, 16);
    g.lineTo(x + 10, 0);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function buildLasso(scene) {
  const tex = ropeTexture();
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 });
  const R = 1.48, y = 0.024;
  const loop = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const rr = R + Math.sin(a * 3 + 0.5) * 0.05 + Math.sin(a * 7) * 0.02;
    loop.push(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr));
  }
  const loopCurve = new THREE.CatmullRomCurve3(loop, true);
  const loopTex = tex.clone();
  loopTex.repeat.set(140, 1);
  const loopMesh = new THREE.Mesh(new THREE.TubeGeometry(loopCurve, 240, 0.022, 8, true), mat.clone());
  loopMesh.material.map = loopTex;
  scene.add(loopMesh);

  // Honda knot where the tail leaves the loop, then the tail snaking off to the right.
  const a0 = 0.35, hx = Math.cos(a0) * (R + 0.06), hz = Math.sin(a0) * (R + 0.06);
  const honda = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 20), mat);
  honda.position.set(hx, y + 0.01, hz);
  honda.rotation.x = -Math.PI / 2;
  scene.add(honda);
  const tail = new THREE.CatmullRomCurve3([
    new THREE.Vector3(hx, y, hz), new THREE.Vector3(hx + 0.6, y, hz + 0.15),
    new THREE.Vector3(hx + 1.0, y, hz - 0.35), new THREE.Vector3(hx + 1.7, y, hz - 0.1), new THREE.Vector3(hx + 2.4, y, hz - 0.6),
  ]);
  const tailTex = tex.clone();
  tailTex.repeat.set(60, 1);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tail, 80, 0.022, 8, false), mat.clone());
  tailMesh.material.map = tailTex;
  scene.add(tailMesh);
}

// Dust drifting on the breeze (warm motes by day, cool specks at night).
function buildDust(scene) {
  const COUNT = 220, r = rng(77);
  const pos = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) pos.set([(r() - 0.5) * 16, r() * 4, -9 + r() * 12], i * 3);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(geo, new THREE.PointsMaterial({
    size: 0.022, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  scene.add(points);
  return points;
}

// ---- Hologram stand-in figure --------------------------------------------

// The hologram's look, plus two live effects driven from uniforms:
//   uGlitch  — occasional glitch: slices jolt sideways, bands drop out, colour flickers
//   uBody    — training body map (x: Achilles/lower calf watch, y: legs load, z: core) glowing
//              on those areas in figure space (feet at y = 0, metres; uFigureInv maps world → figure)
function hologramMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color() }, uTime: { value: 0 },
      uGlitch: { value: 0 }, uGlitchSeed: { value: 0 },
      uBody: { value: new THREE.Vector3() }, uFigureInv: { value: new THREE.Matrix4() },
    },
    vertexShader: /* glsl */ `
      uniform float uGlitch; uniform float uGlitchSeed; uniform mat4 uFigureInv;
      varying vec3 vN; varying vec3 vView; varying float vY; varying vec3 vFig;
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        // Glitch: some horizontal slices jolt sideways.
        float band = floor(wp.y * 14.0);
        float h = hash(band + uGlitchSeed * 17.0);
        wp.x += step(0.62, h) * (h - 0.8) * 0.35 * uGlitch;
        vY = wp.y;
        vFig = (uFigureInv * wp).xyz;
        vN = normalize(mat3(modelMatrix) * normal);
        vView = normalize(cameraPosition - wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uTime;
      uniform float uGlitch; uniform float uGlitchSeed; uniform vec3 uBody;
      varying vec3 vN; varying vec3 vView; varying float vY; varying vec3 vFig;
      float hash(float n) { return fract(sin(n) * 43758.5453); }
      // Soft mask around a point in figure space, mirrored across the body's midline (legs).
      float region(vec3 c, float r) {
        vec3 p = vec3(abs(vFig.x), vFig.y, vFig.z);
        return 1.0 - smoothstep(r * 0.45, r, distance(p, c));
      }
      void main() {
        // Clamp before pow(): rounding can push |dot| a hair over 1, and pow(negative) is NaN —
        // which bloom smears into flashing black blotches.
        float rim = pow(clamp(1.0 - abs(dot(normalize(vN), normalize(vView))), 0.0, 1.0), 2.2);
        float lines = 0.55 + 0.45 * step(0.5, fract(vY * 42.0 - uTime * 1.4));
        float sweepY = mod(uTime * 0.45, 2.4) - 0.2;
        float sweep = 1.0 - smoothstep(0.0, 0.07, abs(vY - sweepY)); // edge0 > edge1 is undefined in GLSL

        vec3 col = uColor;

        // Body map. Legs: thighs + shins brighten with recent mileage. Core: gold after strength.
        // Achilles / lower calf: slow amber pulse while on watch.
        float legs = region(vec3(0.1, 0.5, 0.0), 0.34) * uBody.y;
        float core = region(vec3(0.0, 1.12, 0.0), 0.24) * uBody.z;
        float achilles = region(vec3(0.1, 0.24, -0.02), 0.16) * uBody.x;
        col = mix(col, uColor * 1.9 + 0.08, legs * 0.65);      // legs: brighter in the hologram's colour
        col = mix(col, vec3(2.2, 1.25, 0.12), core * 0.85);     // core: saturated gold
        float amberPulse = 0.65 + 0.35 * sin(uTime * 3.2);
        col = mix(col, vec3(2.6, 0.95, 0.08), clamp(achilles * 1.5, 0.0, 1.0)); // achilles: amber

        float a = (0.16 + rim * 0.84) * lines + sweep * 0.5;
        a += achilles * 0.55 * amberPulse + legs * 0.12 + core * 0.15;

        // Glitch: whole bands drop out and the colour skews for a moment.
        float drop = step(0.78, hash(floor(vY * 30.0) + uGlitchSeed * 31.0)) * uGlitch;
        col = mix(col, col.bgr * 1.3, 0.5 * uGlitch * step(0.5, hash(floor(vY * 9.0) + uGlitchSeed)));
        a *= 1.0 - drop;

        gl_FragColor = vec4(col * (0.6 + rim * 2.0 + sweep * 2.0), clamp(a, 0.0, 1.0));
        #include <colorspace_fragment>
      }`,
    // Normal (not additive) blending, so the figure still reads against a bright sunset sky.
    transparent: true, depthWrite: false,
  });
}

// A simple standing runner built from capsules, feet at y = 0, ~1.8 m tall — in a cowboy hat.
function buildHologram(material) {
  const g = new THREE.Group();
  const part = (geo, [x, y, z], { scale, rot } = {}) => {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    if (scale) m.scale.set(...scale);
    if (rot) m.rotation.set(...rot);
    g.add(m);
  };
  const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 6, 16);

  part(new THREE.SphereGeometry(0.11, 24, 18), [0, 1.66, 0], { scale: [0.88, 1.1, 1] });
  part(cap(0.05, 0.06), [0, 1.52, 0]);
  part(cap(0.17, 0.3), [0, 1.27, 0], { scale: [1.18, 1, 0.62] });
  part(cap(0.15, 0.08), [0, 0.99, 0], { scale: [1.1, 1, 0.7] });
  for (const s of [-1, 1]) {
    part(cap(0.05, 0.24), [s * 0.255, 1.25, 0], { rot: [0, 0, s * 0.13] });
    part(cap(0.042, 0.22), [s * 0.29, 0.98, 0.01], { rot: [0, 0, s * 0.06] });
    part(new THREE.SphereGeometry(0.05, 16, 12), [s * 0.305, 0.81, 0.015]);
    part(cap(0.078, 0.34), [s * 0.1, 0.7, 0]);
    part(cap(0.056, 0.34), [s * 0.1, 0.3, 0]);
    part(cap(0.045, 0.13), [s * 0.1, 0.05, 0.05], { rot: [Math.PI / 2, 0, 0] });
  }
  const hat = buildCowboyHat({ brimR: 0.21, crownR: 0.092, crownH: 0.13, felt: material, band: material });
  hat.position.set(0, 1.735, 0);
  hat.rotation.x = -0.08; // tipped back a touch
  g.add(hat);
  return g;
}

// ---- Public API -----------------------------------------------------------

// Made once and kept: the canvas moves in and out of the page as Home opens and closes (attach /
// detach), because browsers allow only a few live WebGL canvases and are slow to free old ones.
export function createArena({ mix: startMix = 0 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.className = "arena-canvas";
  canvas.setAttribute("aria-hidden", "true");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.NeutralToneMapping; // keeps the sunset hues (ACES greys them)

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.25;

  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  scene.add(hemi);
  // Key from behind-right (toward the sun / moon side) rims everything; fill from the front.
  const key = new THREE.DirectionalLight(0xffffff, 1);
  key.position.set(5, 4, -6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xffffff, 1);
  fill.position.set(-3, 4, 6);
  scene.add(fill);

  buildPedestal(scene);
  buildLasso(scene);
  const dust = buildDust(scene);

  const turntable = new THREE.Group();
  turntable.position.y = PEDESTAL_TOP;
  scene.add(turntable);
  const holoMat = hologramMaterial();
  let glitchTimer = 3, glitchLeft = 0;
  const bodyTarget = new THREE.Vector3(); // achilles, legs, core (0–1), eased into the shader
  if (import.meta.env?.DEV) {
    // Dev-only handle for screenshots/tests: force a glitch or a body map.
    window.__holo = {
      glitch: (secs = 0.3) => { glitchLeft = secs; },
      body: (b) => bodyTarget.set(b.achilles ?? 0, b.legs ?? 0, b.core ?? 0),
      state: () => ({ target: bodyTarget.toArray(), uniform: holoMat.uniforms.uBody.value.toArray() }),
    };
  }
  let figure = buildHologram(holoMat);
  turntable.add(figure);

  const scanRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.004, 6, 96),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  scanRing.rotation.x = Math.PI / 2;
  scene.add(scanRing);

  // A soft glow behind the figure. (Bloom needs an opaque frame; this canvas is see-through so the
  // desert photo shows behind it.)
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: radialTexture([[0, "rgba(255,255,255,0.9)"], [0.4, "rgba(255,255,255,0.35)"], [1, "rgba(255,255,255,0)"]]),
    transparent: true, depthWrite: false, depthTest: false,
  }));
  glow.position.set(0, PEDESTAL_TOP + 0.95, -0.6);
  glow.scale.set(1.9, 2.7, 1);
  glow.renderOrder = -1;
  scene.add(glow);

  // ---- time of day: every toned material and light blends day (0) ↔ night (1)
  let mix = startMix, mixTarget = mix;
  const tmp = new THREE.Color();
  const blend = (k) => tmp.copy(THEME.day[k]).lerp(THEME.night[k], mix);
  const num = (k) => THREE.MathUtils.lerp(THEME.day[k], THEME.night[k], mix);
  function applyMode() {
    scene.traverse((o) => {
      const mats = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of mats) if (m.userData.tone) m.color.copy(blend(m.userData.tone));
    });
    hemi.color.copy(blend("hemiSky"));
    hemi.groundColor.copy(blend("hemiGround"));
    hemi.intensity = num("hemiI");
    key.color.copy(blend("key"));
    key.intensity = num("keyI");
    fill.color.copy(blend("fill"));
    fill.intensity = num("fillI");
    renderer.toneMappingExposure = num("exposure");
    dust.material.color.copy(blend("dust"));
    holoMat.uniforms.uColor.value.copy(blend("holo")).multiplyScalar(1.15);
    scanRing.material.color.copy(blend("holo")).multiplyScalar(1.4);
    glow.material.color.copy(blend("holo"));
    glow.material.opacity = num("glow");
  }
  applyMode();
  // Day (0) ↔ night (1), or anything between for dusk when following the real sun.
  function setMix(v) {
    mixTarget = Math.max(0, Math.min(1, v));
  }

  const cat = createCat(scene, { reduceMotion });

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 200);
  camera.position.set(0, 1.4, 6.4);
  camera.lookAt(LOOK_AT);
  const home = new THREE.Vector3();

  // ---- sizing: the canvas fills its parent
  let W = 1, H = 1;
  // Phones get a slightly lower render resolution.
  const maxPixelRatio = window.matchMedia("(pointer: coarse)").matches ? 1.5 : 1.75;
  let sizeKey = "";
  function resize() {
    if (!canvas.parentElement) return;
    const pr = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    const w = canvas.parentElement.clientWidth || 1, h = canvas.parentElement.clientHeight || 1;
    const key = `${w}x${h}@${pr}`;
    if (key === sizeKey) return; // mobile browsers fire resize for no-op changes while scrolling
    sizeKey = key;
    W = w;
    H = h;
    renderer.setPixelRatio(pr);
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // Close enough to fill the height, backing off when the stage is narrow so the rock fits.
    camera.zoom = Math.min(1.24, Math.max(0.7, camera.aspect * 1.25));
    camera.updateProjectionMatrix();
    // Resizing wipes the canvas; repaint now rather than leaving it blank until the next frame.
    renderer.render(scene, camera);
  }
  const sizer = new ResizeObserver(resize);

  // ---- interaction: drag to spin, gentle mouse parallax
  let dragging = false, lastX = 0, spinVel = 0;
  const baseSpin = reduceMotion ? 0.08 : 0.38;
  const mouse = { x: 0, y: 0 };
  const onDown = (e) => {
    dragging = true;
    lastX = e.clientX;
    canvas.setPointerCapture?.(e.pointerId);
    canvas.classList.add("grabbing");
  };
  const onMove = (e) => {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
    if (!dragging) return;
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    turntable.rotation.y += dx * 0.012;
    spinVel = dx * 0.7;
  };
  const onUp = () => {
    dragging = false;
    canvas.classList.remove("grabbing");
  };
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onUp); // a swipe that turned into scrolling the page

  // ---- swap in the real scan if one has been dropped into public/models/
  (async () => {
    try {
      const res = await fetch(MODEL_URL, { method: "HEAD" });
      const type = res.headers.get("content-type") || "";
      if (!res.ok || type.includes("text/html")) return; // dev server answers unknown paths with index.html
    } catch {
      return;
    }
    new GLTFLoader().load(
      MODEL_URL,
      (gltf) => {
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        model.scale.setScalar(FIGURE_HEIGHT / box.getSize(new THREE.Vector3()).y);
        box.setFromObject(model);
        const c = box.getCenter(new THREE.Vector3());
        model.position.set(-c.x, -box.min.y, -c.z);
        turntable.remove(figure);
        disposeObject(figure);
        figure = model;
        turntable.add(figure);
      },
      undefined,
      (err) => console.warn("Couldn't load your 3D scan from", MODEL_URL, err)
    );
  })();

  // ---- render loop (paused while the tab is hidden or Home is closed)
  let raf = 0, last = performance.now(), t = 0;
  const dustPos = dust.geometry.attributes.position;

  function frame(now) {
    raf = requestAnimationFrame(frame);
    // Clamp both ways: the first frame's timestamp can predate the scene setup (a negative step
    // that sent eased values backwards), and long stalls shouldn't jump the animation.
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000));
    last = now;
    t += dt;

    if (!dragging) {
      spinVel += (baseSpin - spinVel) * Math.min(1, dt * 1.5);
      turntable.rotation.y += spinVel * dt;
    }
    holoMat.uniforms.uTime.value = t;

    // Glitch every few seconds, for a fraction of a second.
    glitchTimer -= dt;
    if (glitchTimer <= 0 && !reduceMotion) {
      glitchLeft = 0.12 + Math.random() * 0.25;
      glitchTimer = 5 + Math.random() * 8;
    }
    if (glitchLeft > 0) {
      glitchLeft -= dt;
      holoMat.uniforms.uGlitch.value = Math.random() < 0.7 ? 1 : 0.3; // stutter
      holoMat.uniforms.uGlitchSeed.value = Math.floor(t * 20); // new slices every 50 ms
    } else {
      holoMat.uniforms.uGlitch.value = 0;
    }

    // Body map lives in figure space, which turns with the turntable.
    holoMat.uniforms.uFigureInv.value.copy(turntable.matrixWorld).invert();
    holoMat.uniforms.uBody.value.lerp(bodyTarget, Math.min(1, dt * 2));
    cat.update(dt, camera);
    if (mix !== mixTarget) {
      mix += (mixTarget - mix) * Math.min(1, dt * 1.6);
      if (Math.abs(mixTarget - mix) < 0.003) mix = mixTarget;
      applyMode();
    }

    const cycle = (t % 5) / 5;
    scanRing.position.y = PEDESTAL_TOP + 0.05 + cycle * 1.85;
    scanRing.material.opacity = Math.sin(cycle * Math.PI) * 0.7;

    if (!reduceMotion) {
      // Dust rides the breeze left to right, bobbing a little.
      for (let i = 0; i < dustPos.count; i++) {
        let x = dustPos.getX(i) + dt * 0.25;
        if (x > 8) x = -8;
        dustPos.setX(i, x);
        dustPos.setY(i, dustPos.getY(i) + Math.sin(t + i) * dt * 0.05);
      }
      dustPos.needsUpdate = true;
    }

    home.set(camera.position.x + (mouse.x * 0.25 - camera.position.x) * Math.min(1, dt * 2), 0, 6.4);
    home.y = camera.position.y + (1.4 - mouse.y * 0.08 - camera.position.y) * Math.min(1, dt * 2);
    camera.position.copy(home);
    camera.lookAt(LOOK_AT);
    renderer.render(scene, camera);
  }

  function play() {
    cancelAnimationFrame(raf);
    if (!canvas.parentElement || document.visibilityState !== "visible") return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }
  document.addEventListener("visibilitychange", play);

  return {
    attach(host) {
      host.appendChild(canvas);
      sizer.observe(host);
      resize();
      play();
    },
    detach() {
      sizer.disconnect();
      canvas.remove();
      onUp();
      play();
    },
    setMix,
    // Training body map levels, 0–1 each: { achilles, legs, core }.
    setBodyMap: ({ achilles = 0, legs = 0, core = 0 } = {}) => bodyTarget.set(achilles, legs, core),
    toggleCatDance: () => cat.toggleDance(),
  };
}
