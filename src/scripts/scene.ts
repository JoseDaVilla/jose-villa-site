// Hero 3D: one glass object that changes every few seconds:
// AI sparkle -> database -> analytics chart -> glass laptop.
// Two small pieces orbit around it. Loaded after first paint (see pages/index.astro).
// Reads window.HERO (scroll progress and pointer), which motion.ts keeps updated.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const host = document.getElementById("stage") as HTMLElement;
const H = window.HERO || { p: 0, mx: 0, my: 0 };

let renderer: THREE.WebGLRenderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
catch (e) { document.documentElement.classList.add("no3d"); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
host.appendChild(renderer.domElement);
document.documentElement.classList.remove("no3d");

/* ---------- light and reflections ---------- */
const scene = new THREE.Scene();
const env = new RoomEnvironment();
const panel = (c: number, x: number, y: number, z: number, w: number, h: number, ry: number) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; env.add(m);
};
panel(0x6f95ff, -9, 3, 2, 3, 18, Math.PI / 2);
panel(0xff8fc4, 9, 1, -3, 3, 14, -Math.PI / 2);
panel(0x8de8c4, 2, 8, 9, 10, 2, Math.PI);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.02).texture;

// Backdrop: the page colour with soft streaks of coloured light. Glass refracts it, which is what makes it read as glass.
function backdrop() {
  const c = document.createElement("canvas"); c.width = 1600; c.height = 1000;
  const x = c.getContext("2d")!;
  x.fillStyle = getComputedStyle(document.body).backgroundColor || "#eeeef1"; x.fillRect(0, 0, 1600, 1000);
  x.filter = "blur(70px)";
  const streak = (y: number, h: number, col: string, a: number) => {
    x.save(); x.translate(800, y); x.rotate(-0.24);
    const g = x.createLinearGradient(-900, 0, 900, 0);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, col); g.addColorStop(1, "rgba(255,255,255,0)");
    x.globalAlpha = a; x.fillStyle = g; x.fillRect(-900, -h / 2, 1800, h); x.restore();
  };
  streak(330, 150, "#7fa6ff", 0.75);
  streak(520, 120, "#ff9fcd", 0.6);
  streak(690, 110, "#8fe6c6", 0.55);
  x.filter = "none";
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
scene.background = backdrop();

const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
cam.position.set(0, 0.4, 13);
const key = new THREE.DirectionalLight(0xffffff, 1.7);
key.position.set(-3, 9, 5); key.castShadow = true;
key.shadow.mapSize.setScalar(innerWidth < 820 ? 1024 : 2048); key.shadow.radius = 8;
Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7 });
scene.add(key, new THREE.AmbientLight(0xffffff, 0.25));
const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.06 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -2.7; floor.receiveShadow = true; scene.add(floor);

/* ---------- materials ---------- */
const css = getComputedStyle(document.documentElement);
const col = (v: string, fb: string) => new THREE.Color(css.getPropertyValue(v).trim() || fb);
// every form is glass: clear, or lightly tinted with one of the page colours
const glassOf = (tint?: THREE.Color, o: Partial<THREE.MeshPhysicalMaterialParameters> = {}) => new THREE.MeshPhysicalMaterial({
  color: 0xffffff, transmission: 1, thickness: 1.2, roughness: 0.04, ior: 1.5, dispersion: 4,
  iridescence: 0.5, iridescenceIOR: 1.3, clearcoat: 1, clearcoatRoughness: 0.04, specularIntensity: 1,
  attenuationColor: tint ?? new THREE.Color(0xffffff), attenuationDistance: tint ? 1.6 : Infinity, ...o,
});
const clear = glassOf(undefined, { iridescence: 0.9, dispersion: 6 });
const gloss = (c: THREE.Color) => glassOf(c);
const blue = col("--a2", "#2f4bff");

const shadowed = (o: THREE.Object3D) => { o.traverse((m) => { if ((m as THREE.Mesh).isMesh) (m as THREE.Mesh).castShadow = true; }); return o; };

/* ---------- 1. AI sparkle: a four-point star with a small one beside it ---------- */
function sparkleShape(r: number, k = 0.2) {
  const s = new THREE.Shape();
  const pts = [[0, r], [r, 0], [0, -r], [-r, 0]];
  s.moveTo(0, r);
  for (let i = 0; i < 4; i++) {
    const [x2, y2] = pts[(i + 1) % 4];
    s.quadraticCurveTo(0 + (pts[i][0] + x2) * k, 0 + (pts[i][1] + y2) * k, x2, y2);
  }
  return s;
}
function makeSparkle() {
  const g = new THREE.Group();
  const ex = { depth: 0.42, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.045, bevelSegments: 6, curveSegments: 64 };
  const big = new THREE.Mesh(new THREE.ExtrudeGeometry(sparkleShape(1.9), ex), clear);
  big.geometry.center();
  const small = new THREE.Mesh(new THREE.ExtrudeGeometry(sparkleShape(0.7), ex), gloss(blue));
  small.geometry.center(); small.position.set(1.75, 1.45, 0.3);
  g.add(big, small);
  return shadowed(g);
}

/* ---------- 2. database: three stacked rounded discs ---------- */
function disc() {
  // a lathe profile: flat top and bottom with rounded edges
  const r = 1.55, h = 0.62, e = 0.18, p: THREE.Vector2[] = [];
  p.push(new THREE.Vector2(0, -h / 2));
  for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + (i / 8) * (Math.PI / 2); p.push(new THREE.Vector2(r - e + Math.cos(a) * e, -h / 2 + e + Math.sin(a) * e)); }
  for (let i = 0; i <= 8; i++) { const a = (i / 8) * (Math.PI / 2); p.push(new THREE.Vector2(r - e + Math.cos(a) * e, h / 2 - e + Math.sin(a) * e)); }
  p.push(new THREE.Vector2(0, h / 2));
  return new THREE.LatheGeometry(p, 96);
}
function makeDB() {
  const g = new THREE.Group(), geo = disc();
  const mats = [gloss(blue), clear, gloss(col("--a1", "#b9d4ff"))];
  [-0.82, 0, 0.82].forEach((y, i) => {
    const m = new THREE.Mesh(geo, mats[i]); m.position.y = y; g.add(m);
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 24, 24), new THREE.MeshBasicMaterial({ color: 0x3ddc84 }));
    dot.position.set(1.12, y, 0.95); g.add(dot); // status lights
  });
  g.rotation.x = 0.28;
  return shadowed(g);
}

/* ---------- 3. analytics: rising bars on a glass base with a glass ball ---------- */
function makeChart() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(4.2, 0.18, 1.6, 4, 0.08), clear);
  base.position.y = -1.3; g.add(base);
  const hs = [1.1, 1.9, 1.45, 2.7], cs = [col("--a1", "#b9d4ff"), col("--a3", "#ffc2dd"), col("--a4", "#bff0dd"), blue];
  hs.forEach((h, i) => {
    const b = new THREE.Mesh(new RoundedBoxGeometry(0.72, h, 0.72, 4, 0.14), gloss(cs[i]));
    b.position.set(-1.5 + i * 1, -1.2 + h / 2, 0); b.userData.h = h; g.add(b);
  });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.32, 48, 48), clear);
  ball.position.set(1.5, 1.85, 0); g.add(ball);
  g.rotation.set(0.15, -0.35, 0);
  return shadowed(g);
}

/* ---------- 4. a laptop made of glass, with a soft glowing screen ---------- */
const glass = glassOf(new THREE.Color(0xd6e4ff), { thickness: 0.9 });
const frosted = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, thickness: 0.3, roughness: 0.45, ior: 1.4 });
function glowTexture() {
  const c = document.createElement("canvas"); c.width = 512; c.height = 320;
  const x = c.getContext("2d")!;
  const g = x.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, "#9fbcff"); g.addColorStop(0.5, "#f3c4e4"); g.addColorStop(1, "#b5f0dc");
  x.fillStyle = g; x.fillRect(0, 0, 512, 320);
  const r = x.createRadialGradient(256, 140, 10, 256, 160, 300);
  r.addColorStop(0, "rgba(255,255,255,.55)"); r.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = r; x.fillRect(0, 0, 512, 320);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeLaptop() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new RoundedBoxGeometry(4.3, 0.18, 2.9, 4, 0.08), glass);
  base.position.y = -1.05; g.add(base);
  const keys = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.03, 1.15, 2, 0.015), frosted);
  keys.position.set(0, -0.95, -0.4); g.add(keys);
  const pad = new THREE.Mesh(new RoundedBoxGeometry(1.3, 0.03, 0.8, 2, 0.015), frosted);
  pad.position.set(0, -0.95, 0.85); g.add(pad);
  const hinge = new THREE.Group(); hinge.position.set(0, -0.98, -1.42); g.add(hinge);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(4.3, 2.8, 0.12, 4, 0.06), glass);
  lid.position.y = 1.4; hinge.add(lid);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.42), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, opacity: 0.85, toneMapped: false }));
  screen.position.set(0, 1.42, 0.065); hinge.add(screen);
  hinge.rotation.x = -0.22;
  g.rotation.set(0.32, -0.42, 0);
  return shadowed(g);
}

/* ---------- assemble ---------- */
const group = new THREE.Group(); scene.add(group);
const forms = [makeSparkle(), makeDB(), makeChart(), makeLaptop()];
forms.forEach((f, i) => { f.scale.setScalar(i === 0 ? 1 : 0.0001); f.visible = i === 0; group.add(f); });

/* ---------- switching between forms ---------- */
const HOLD = 3600, SWAP = 1300;
let cur = 0, next = -1, swapAt = 0, lastSwitch = performance.now();
// one smooth curve for both forms: no overshoot, no pop
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const SPIN = 1.4; // radians a form turns while it leaves or arrives
const spin = forms.map(() => 0);
function go(i: number, now = performance.now()) {
  if (i === cur || next !== -1) return;
  next = i; swapAt = now; lastSwitch = now;
  forms[next].visible = true;
  dispatchEvent(new CustomEvent("hero:shape", { detail: next }));
}
addEventListener("hero:goto", (e) => go((e as CustomEvent<number>).detail));

function size() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false); cam.aspect = w / h;
  cam.position.z = w / h < 0.8 ? 21 : w / h < 1.2 ? 16.5 : 13;
  cam.updateProjectionMatrix();
}
new ResizeObserver(size).observe(host); size();

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
let rx = 0, ry = 0, visible = true; const t0 = performance.now();
new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);

function frame(now: number) {
  requestAnimationFrame(frame);
  if (!visible || document.hidden || H.p >= 0.999) return;
  const t = still ? 0 : (now - t0) / 1000, p = H.p;

  if (!still && next === -1 && now - lastSwitch > HOLD) go((cur + 1) % forms.length, now);
  if (next !== -1) {
    const k = ease(Math.min(1, (now - swapAt) / SWAP));
    // both forms move at the same time: one shrinks and turns away while the other grows and turns in
    forms[cur].scale.setScalar(Math.max(0.0001, 1 - k)); spin[cur] = k * SPIN;
    forms[next].scale.setScalar(Math.max(0.0001, k)); spin[next] = (k - 1) * SPIN;
    if (k >= 1) { forms[cur].visible = false; spin[cur] = 0; cur = next; next = -1; }
  }

  // every visible form keeps its own motion running, so nothing jumps when a swap ends
  const bob = Math.sin(t * 0.8) * 0.12;
  forms.forEach((f, i) => {
    if (!f.visible) return;
    f.position.y = bob;
    if (i === 0) f.rotation.set(Math.sin(t * 0.6) * 0.15, t * 0.5 + spin[i], Math.sin(t * 0.4) * 0.08);
    if (i === 1) f.rotation.y = t * 0.35 + spin[i];
    if (i === 2) { f.rotation.y = -0.35 + Math.sin(t * 0.4) * 0.15 + spin[i]; f.children.forEach((b) => { const h = b.userData.h as number | undefined; if (h) b.scale.y = 0.92 + Math.sin(t * 1.6 + h * 3) * 0.08; }); }
    if (i === 3) f.rotation.set(0.32, -0.42 + Math.sin(t * 0.35) * 0.12 + spin[i], 0);
  });

  rx += ((H.my * 0.2) - rx) * 0.06; ry += ((H.mx * 0.35) - ry) * 0.06;
  group.rotation.set(rx, ry, 0);
  group.position.y = 0.25 + p * 4;
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
