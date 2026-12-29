// Hero 3D: thick glass discs around the centred name, big and cut off at the sides,
// smaller towards the bottom centre, with soft coloured shadows on the floor.
// They fly in on load, float a little, follow the pointer, and fan out and turn as you scroll.
// Loaded after first paint (see pages/index.astro). Reads window.HERO, which motion.ts keeps updated.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const host = document.getElementById("stage") as HTMLElement;
const H = window.HERO || { p: 0, mx: 0, my: 0 };

let renderer: THREE.WebGLRenderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
catch (e) { document.documentElement.classList.add("no3d"); throw e; }
const small = innerWidth < 760;
renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 2 : 1.6));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.transmissionResolutionScale = small ? 0.6 : 0.75;
host.appendChild(renderer.domElement);
document.documentElement.classList.remove("no3d");

/* ---------- light, reflections and the backdrop the glass refracts ---------- */
const scene = new THREE.Scene();
const env = new RoomEnvironment();
const panel = (c: number, x: number, y: number, z: number, w: number, h: number, ry: number) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; env.add(m);
};
panel(0x5f86ff, -9, 3, 2, 4, 18, Math.PI / 2);
panel(0x7fe3c0, 9, 1, -3, 4, 14, -Math.PI / 2);
panel(0xffffff, 0, 9, 6, 14, 3, Math.PI);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.03).texture;
scene.environmentIntensity = 1.15;

function backdrop() {
  const c = document.createElement("canvas"); c.width = 1600; c.height = 1000;
  const x = c.getContext("2d")!;
  x.fillStyle = getComputedStyle(document.body).backgroundColor || "#eeeef1"; x.fillRect(0, 0, 1600, 1000);
  const glow = (cx: number, cy: number, r: number, col: string, a: number) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, col); g.addColorStop(1, "rgba(255,255,255,0)");
    x.globalAlpha = a; x.fillStyle = g; x.fillRect(0, 0, 1600, 1000);
  };
  glow(180, 420, 520, "#6d90ff", 0.55);
  glow(1420, 380, 520, "#62dcb0", 0.5);
  glow(800, 880, 600, "#9db8ff", 0.35);
  glow(800, 120, 420, "#ffffff", 0.6);
  x.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
scene.background = backdrop();

const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
cam.position.set(0, 0, 16);
const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(-4, 8, 6);
const rim = new THREE.DirectionalLight(0xbfe9ff, 1.4); rim.position.set(6, -3, 4);
scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.35));

/* ---------- the disc: a thick puck with a raised rim, like a glass petri dish ---------- */
function discGeometry() {
  const T = 0.34, rimW = 0.15, dip = 0.11, pts: THREE.Vector2[] = [];
  const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 10) => {
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * (i / n); pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r)); }
  };
  pts.push(new THREE.Vector2(0, -T / 2));
  arc(1 - 0.09, -T / 2 + 0.09, 0.09, -Math.PI / 2, 0);          // bottom outer corner
  arc(1 - 0.07, T / 2 - 0.07, 0.07, 0, Math.PI / 2);             // top outer corner
  arc(1 - rimW + 0.05, T / 2 - 0.05, 0.05, Math.PI / 2, Math.PI); // top inner corner of the rim
  pts.push(new THREE.Vector2(1 - rimW - 0.03, T / 2 - dip));       // down into the face
  pts.push(new THREE.Vector2(0, T / 2 - dip));
  const g = new THREE.LatheGeometry(pts, small ? 72 : 112);
  g.computeVertexNormals();
  return g;
}
const geo = discGeometry();

const glass = (color: string, att: string, dist: number) => new THREE.MeshPhysicalMaterial({
  color, transmission: 1, thickness: 1.4, roughness: 0.06, ior: 1.52, dispersion: 3.5,
  iridescence: 0.75, iridescenceIOR: 1.35, iridescenceThicknessRange: [160, 720],
  clearcoat: 1, clearcoatRoughness: 0.05, specularIntensity: 1, envMapIntensity: 1.2,
  attenuationColor: new THREE.Color(att), attenuationDistance: dist,
});
const MAT = {
  b: glass("#7d98ff", "#2f4bff", 0.5),   // deep blue
  s: glass("#e6efff", "#8fb0ff", 1.3),   // pale sky
  m: glass("#d4fbec", "#22c993", 0.7),   // mint
};
const SHADOW = { b: "#4f6bff", s: "#8fb0ff", m: "#35c99a" } as const;

// soft coloured shadow: a blurred ellipse lying under the disc
const blob = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.45, "rgba(255,255,255,.45)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();

/* ---------- layout: positions as fractions of the visible half width / half height ---------- */
type Slot = { x: number; y: number; z: number; r: number; tx: number; tz: number; c: keyof typeof MAT };
const WIDE: Slot[] = [
  { x: -1.0, y: 0.5, z: 0.6, r: 0.62, tx: 1.05, tz: 0.55, c: "b" },
  { x: -0.82, y: -0.06, z: 1.4, r: 0.64, tx: 1.18, tz: 0.62, c: "s" },
  { x: -0.5, y: -0.45, z: 0.4, r: 0.29, tx: 1.0, tz: 0.85, c: "m" },
  { x: -0.22, y: -0.68, z: -0.2, r: 0.2, tx: 0.92, tz: 1.1, c: "b" },
  { x: 1.0, y: 0.52, z: 0.6, r: 0.6, tx: 1.05, tz: -0.6, c: "m" },
  { x: 0.82, y: -0.04, z: 1.4, r: 0.63, tx: 1.18, tz: -0.55, c: "b" },
  { x: 0.5, y: -0.43, z: 0.4, r: 0.29, tx: 1.0, tz: -0.82, c: "s" },
  { x: 0.23, y: -0.68, z: -0.2, r: 0.2, tx: 0.95, tz: -1.1, c: "m" },
];
const NARROW: Slot[] = [
  { x: -1.08, y: 0.74, z: 0.6, r: 0.25, tx: 1.05, tz: 0.55, c: "b" },
  { x: -1.02, y: -0.5, z: 1.2, r: 0.27, tx: 1.15, tz: 0.6, c: "s" },
  { x: -0.42, y: -0.8, z: 0.4, r: 0.12, tx: 1.0, tz: 0.85, c: "m" },
  { x: -0.1, y: 0.95, z: -0.4, r: 0.09, tx: 0.9, tz: 1.1, c: "b" },
  { x: 1.08, y: 0.7, z: 0.6, r: 0.24, tx: 1.05, tz: -0.6, c: "m" },
  { x: 1.02, y: -0.46, z: 1.2, r: 0.27, tx: 1.15, tz: -0.55, c: "b" },
  { x: 0.46, y: -0.82, z: 0.4, r: 0.12, tx: 1.0, tz: -0.82, c: "s" },
  { x: 0.55, y: 0.93, z: -0.4, r: 0.08, tx: 0.95, tz: -1.1, c: "m" },
];

type Disc = { mesh: THREE.Mesh; shadow: THREE.Mesh; i: number; phase: number;
  home: THREE.Vector3; r: number; tx: number; tz: number; out: number; up: number; turn: number };
const discs: Disc[] = WIDE.map((s, i) => {
  const mesh = new THREE.Mesh(geo, MAT[s.c]);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: blob, color: SHADOW[s.c], transparent: true, opacity: 0.32, depthWrite: false }));
  scene.add(shadow, mesh);
  return { mesh, shadow, i, phase: i * 1.7, home: new THREE.Vector3(), r: 1, tx: s.tx, tz: s.tz,
    out: 0.45 + (i % 4) * 0.12, up: 1.2 + (3 - (i % 4)) * 0.55, turn: (i % 2 ? -1 : 1) * (0.9 + (i % 3) * 0.35) };
});
let floorY = -3, hw = 6, hh = 4;

function layout() {
  const w = host.clientWidth, h = host.clientHeight, aspect = w / h;
  renderer.setSize(w, h, false); cam.aspect = aspect; cam.updateProjectionMatrix();
  hh = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z; hw = hh * aspect;
  const narrow = aspect < 0.8, slots = narrow ? NARROW : WIDE;
  const rScale = narrow ? 1 : Math.min(1, 0.55 + aspect * 0.28);
  floorY = -hh * (narrow ? 0.98 : 0.9);
  discs.forEach((d) => {
    const s = slots[d.i];
    d.home.set(s.x * hw, s.y * hh, s.z); d.r = s.r * hh * rScale; d.tx = s.tx; d.tz = s.tz;
  });
}
new ResizeObserver(layout).observe(host); layout();

/* ---------- motion ---------- */
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let visible = true, rx = 0, ry = 0, sp = 0;
const t0 = performance.now();
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);
const expo = (k: number) => (k >= 1 ? 1 : 1 - Math.pow(2, -10 * k));
const clamp = (v: number) => Math.min(1, Math.max(0, v));

function frame(now: number) {
  requestAnimationFrame(frame);
  if (!visible || document.hidden) return;
  const t = (now - t0) / 1000;
  sp += (H.p - sp) * (still ? 1 : 0.09);                 // smoothed scroll progress
  rx += (H.my - rx) * 0.05; ry += (H.mx - ry) * 0.05;   // smoothed pointer

  for (const d of discs) {
    const intro = still ? 1 : expo(clamp((t - 0.15 - d.i * 0.06) / 1.5));
    const float = still ? 0 : Math.sin(t * 0.7 + d.phase);
    const depth = 0.6 + d.home.z * 0.35;
    const side = Math.sign(d.home.x) || 1;
    // where it sits: home, nudged by the pointer, pushed out and up by the scroll
    const x = d.home.x * (1 + sp * d.out) + ry * 0.35 * depth + side * (1 - intro) * hw * 0.5;
    const y = d.home.y + float * 0.1 * d.r + rx * -0.22 * depth + sp * d.up * hh * 0.45 - (1 - intro) * hh * 0.6;
    d.mesh.position.set(x, y, d.home.z + sp * 2);
    d.mesh.scale.setScalar(Math.max(0.0001, d.r * intro));
    d.mesh.rotation.set(
      d.tx + Math.sin(t * 0.45 + d.phase) * 0.05 + sp * d.turn * 0.9 + (1 - intro) * 1.4,
      t * 0.12 + d.phase,
      d.tz + Math.cos(t * 0.38 + d.phase) * 0.04 + sp * d.turn * 0.5,
    );
    // shadow: under the disc on the floor, smaller and fainter when the disc is higher up
    const lift = clamp((y - floorY) / (hh * 1.9));
    d.shadow.position.set(x, floorY, d.home.z - 0.5);
    d.shadow.scale.set(d.r * 2.4 * (1 - lift * 0.45), d.r * 0.42 * (1 - lift * 0.45), 1);
    (d.shadow.material as THREE.MeshBasicMaterial).opacity = 0.34 * intro * (1 - lift * 0.8) * (1 - sp);
  }
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
