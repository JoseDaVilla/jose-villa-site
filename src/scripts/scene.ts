// Hero 3D: translucent glass discs around the centred name. Two stacks of large discs sit at the
// sides, cut off by the edge, and smaller ones fall towards the bottom centre.
// The glass is drawn with a light-weight shader (tinted, see-through faces, bright edges) so every disc
// shows through the ones in front of it and the page stays fast. Discs never pass through each other:
// stacked discs stay parallel, and any other pair that gets close is pushed apart in depth every frame.
// Loaded after first paint (see pages/index.astro). Reads window.HERO, which motion.ts keeps updated.
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

const host = document.getElementById("stage") as HTMLElement;
const H = window.HERO || { p: 0, mx: 0, my: 0 };

let renderer: THREE.WebGLRenderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" }); }
catch (e) { document.documentElement.classList.add("no3d"); throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setClearColor(0x000000, 0);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
host.appendChild(renderer.domElement);
document.documentElement.classList.remove("no3d");

/* ---------- reflections: a soft studio with blue and mint panels for the coloured edges ---------- */
const scene = new THREE.Scene();
const env = new RoomEnvironment();
const panel = (c: number, x: number, y: number, z: number, w: number, h: number, ry: number) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
  m.position.set(x, y, z); m.rotation.y = ry; env.add(m);
};
panel(0x3d6bff, -9, 2, 2, 5, 18, Math.PI / 2);
panel(0x46e0b0, 9, 1, -2, 5, 16, -Math.PI / 2);
panel(0xffffff, 0, 9, 7, 16, 3, Math.PI);
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, 0.02).texture;

const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
cam.position.set(0, 0, 16);
const key = new THREE.DirectionalLight(0xffffff, 1.6); key.position.set(-5, 8, 7);
const rim = new THREE.DirectionalLight(0xd8f4ff, 1.2); rim.position.set(6, -2, 5);
scene.add(key, rim, new THREE.AmbientLight(0xffffff, 0.25));

/* ---------- the disc: a thick glass coin, faces slightly dished, rounded edge ---------- */
const geo = (() => {
  const h = 0.105, e = 0.9, pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0, -h + 0.03), new THREE.Vector2(0.55, -h + 0.02), new THREE.Vector2(0.8, -h + 0.006));
  for (let i = 0; i <= 18; i++) { const a = -Math.PI / 2 + Math.PI * (i / 18); pts.push(new THREE.Vector2(e + Math.cos(a) * h, Math.sin(a) * h)); }
  pts.push(new THREE.Vector2(0.8, h - 0.006), new THREE.Vector2(0.55, h - 0.02), new THREE.Vector2(0, h - 0.03));
  return new THREE.LatheGeometry(pts, 128);
})();

// Glass: the face is tinted with a gradient from a deep to a light shade and lets most of the page through;
// edges and highlights get more opaque, like real thick glass. Back faces are drawn first, fainter.
function glass(deep: string, light: string, face: number, side: THREE.Side) {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0xffffff, roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03,
    iridescence: 0.45, iridescenceIOR: 1.3, iridescenceThicknessRange: [250, 800],
    envMapIntensity: 0.9, transparent: true, depthWrite: false, side, dithering: true,
  });
  const u = { uDeep: { value: new THREE.Color(deep) }, uLight: { value: new THREE.Color(light) }, uFace: { value: side === THREE.BackSide ? face * 0.55 : face } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLp;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLp = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vLp;\nuniform vec3 uDeep;\nuniform vec3 uLight;\nuniform float uFace;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float rad = length(vLp.xz);
        float grad = smoothstep(-0.95, 0.95, dot(vLp.xz, vec2(0.55, 0.835)));
        float ring = smoothstep(0.6, 0.9, rad);
        diffuseColor.rgb = mix(mix(uDeep, uLight, grad), uDeep, ring * 0.6);`)
      .replace("#include <opaque_fragment>", `
        float fres = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0);
        vec3 sp = totalSpecular;
        #ifdef USE_CLEARCOAT
          sp += clearcoatSpecularDirect + clearcoatSpecularIndirect;
        #endif
        // colour = the tint itself, a touch lighter towards the top, plus the reflections and highlights
        vec3 col = diffuseColor.rgb * (0.78 + 0.26 * normal.y) + sp * 1.1 + fres * 0.18;
        float a = uFace + (1.0 - grad) * 0.32 + ring * 0.22 + fres * 0.8 + dot(sp, vec3(0.3, 0.59, 0.11)) * 0.8;
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));`);
  };
  return m;
}
const COLORS = {
  b: ["#0f3fe0", "#7fa6ff", 0.6],  // blue
  s: ["#3a74ff", "#cfe0ff", 0.42],  // light sky
  m: ["#06a77a", "#9af0d2", 0.5],  // mint
} as const;
type C = keyof typeof COLORS;
const MATS = Object.fromEntries((Object.keys(COLORS) as C[]).map((c) => {
  const [d, l, f] = COLORS[c];
  return [c, { back: glass(d, l, f, THREE.BackSide), front: glass(d, l, f, THREE.FrontSide) }];
})) as unknown as Record<C, { back: THREE.Material; front: THREE.Material }>;
const SHADOW: Record<C, string> = { b: "#3d63ff", s: "#86a8ff", m: "#2fc79a" };

const blob = (() => {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d")!, g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.5, "rgba(255,255,255,.4)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();

/* ---------- layout ----------
   A rig is a stack of parallel discs (or a single disc). x, y are fractions of the visible half width and
   half height; r is a fraction of the half height. open = how much of the face shows (0 edge-on, 1 face-on);
   tz = roll. Member offsets are in the rig's own axes, in units of the first disc's radius:
   [along the face's long axis, along the face normal, along the face's short axis]. */
type Member = { r: number; c: C; off?: [number, number, number] };
type Slot = { x: number; y: number; z: number; open: number; tz: number; m: Member[] };
const WIDE: Slot[] = [
  { x: -0.93, y: 0.16, z: 0, open: 0.55, tz: 0.6, m: [{ r: 0.46, c: "b" }, { r: 0.5, c: "s", off: [0.1, 0.85, 0.25] }] },
  { x: -0.5, y: -0.47, z: 0.6, open: 0.42, tz: 0.85, m: [{ r: 0.22, c: "m" }] },
  { x: -0.2, y: -0.66, z: 0.2, open: 0.36, tz: 1.05, m: [{ r: 0.16, c: "b" }] },
  { x: 0.93, y: 0.06, z: 0, open: 0.55, tz: -0.6, m: [{ r: 0.46, c: "b" }, { r: 0.48, c: "m", off: [-0.05, 0.3, 1.15] }] },
  { x: 0.47, y: -0.44, z: 0.6, open: 0.42, tz: -0.85, m: [{ r: 0.22, c: "s" }] },
  { x: 0.21, y: -0.66, z: 0.2, open: 0.36, tz: -1.05, m: [{ r: 0.16, c: "m" }] },
];
const NARROW: Slot[] = [
  { x: -1.02, y: 0.52, z: 0, open: 0.55, tz: 0.6, m: [{ r: 0.23, c: "b" }, { r: 0.25, c: "s", off: [0.1, 0.85, 0.25] }] },
  { x: -0.55, y: -0.6, z: 0.6, open: 0.42, tz: 0.85, m: [{ r: 0.11, c: "m" }] },
  { x: -0.12, y: -0.74, z: 0.2, open: 0.36, tz: 1.05, m: [{ r: 0.075, c: "b" }] },
  { x: 1.02, y: -0.52, z: 0, open: 0.55, tz: -0.6, m: [{ r: 0.23, c: "b" }, { r: 0.24, c: "m", off: [-0.05, 0.3, 1.15] }] },
  { x: 0.6, y: 0.56, z: 0.6, open: 0.42, tz: -0.85, m: [{ r: 0.1, c: "s" }] },
  { x: 0.22, y: 0.7, z: 0.2, open: 0.36, tz: -1.05, m: [{ r: 0.07, c: "m" }] },
];

type Disc = { g: THREE.Group; back: THREE.Mesh; front: THREE.Mesh; r: number; off: THREE.Vector3; stacked: boolean; spin: number };
type Rig = { g: THREE.Group; i: number; discs: Disc[]; shadow: THREE.Mesh; home: THREE.Vector3; tx: number; tz: number; phase: number; out: number; up: number; turn: number; intro: number };
const rigs: Rig[] = WIDE.map((s, i) => {
  const g = new THREE.Group(); g.rotation.order = "ZXY";
  const discs = s.m.map((m, j) => {
    const d = new THREE.Group();
    const back = new THREE.Mesh(geo, MATS[m.c].back), front = new THREE.Mesh(geo, MATS[m.c].front);
    d.add(back, front); g.add(d);
    return { g: d, back, front, r: 1, off: new THREE.Vector3(), stacked: j > 0, spin: (i * 1.3 + j * 2.1) % 6.28 };
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({
    map: blob, color: SHADOW[s.m[0].c], transparent: true, opacity: 0.3, depthWrite: false }));
  shadow.renderOrder = -1;
  scene.add(shadow, g);
  return { g, i, discs, shadow, home: new THREE.Vector3(), tx: 0, tz: 0, phase: i * 1.9, intro: 0,
    out: 0.3 + (i % 3) * 0.12, up: 0.9 + (2 - (i % 3)) * 0.45, turn: (i < 3 ? 1 : -1) * (0.55 + (i % 3) * 0.2) };
});
let floorY = -3, hw = 6, hh = 4;

function layout() {
  const w = host.clientWidth, h = host.clientHeight, aspect = w / h;
  renderer.setSize(w, h, false); cam.aspect = aspect; cam.updateProjectionMatrix();
  hh = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z; hw = hh * aspect;
  const narrow = aspect < 0.8, slots = narrow ? NARROW : WIDE;
  const k = narrow ? 1 : Math.min(1, 0.5 + aspect * 0.28);   // shrink on tablets and square windows
  floorY = -hh * (narrow ? 0.95 : 0.86);
  rigs.forEach((rg) => {
    const s = slots[rg.i];
    rg.home.set(s.x * hw, s.y * hh, s.z); rg.tx = Math.asin(s.open); rg.tz = s.tz + Math.PI;   // rolled half a turn so the faces lean towards the centre and read open
    const r0 = s.m[0].r * hh * k;
    rg.discs.forEach((d, j) => {
      const m = s.m[j]; d.r = m.r * hh * k;
      const o = m.off || [0, 0, 0]; d.off.set(o[0] * r0, o[1] * r0, o[2] * r0);
    });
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
const va = new THREE.Vector3(), vb = new THREE.Vector3();

function frame(now: number) {
  requestAnimationFrame(frame);
  if (!visible || document.hidden) return;
  const t = (now - t0) / 1000;
  sp += (H.p - sp) * (still ? 1 : 0.1);                  // smoothed scroll progress
  rx += (H.my - rx) * 0.05; ry += (H.mx - ry) * 0.05;    // smoothed pointer

  for (const rg of rigs) {
    const intro = (rg.intro = still ? 1 : expo(clamp((t - 0.1 - rg.i * 0.07) / 1.4)));
    const float = still ? 0 : Math.sin(t * 0.7 + rg.phase);
    const depth = 0.7 + rg.home.z * 0.3;
    const side = Math.sign(rg.home.x) || 1;
    rg.g.position.set(
      rg.home.x * (1 + sp * rg.out) + ry * 0.3 * depth + side * (1 - intro) * hw * 0.45,
      rg.home.y + float * 0.12 + rx * -0.2 * depth + sp * rg.up * hh * 0.5 - (1 - intro) * hh * 0.5,
      rg.home.z + sp * 1.5,
    );
    rg.g.rotation.set(
      rg.tx + Math.sin(t * 0.45 + rg.phase) * 0.05 + sp * rg.turn * 0.8 + (1 - intro) * 1.2,
      0,
      rg.tz + Math.cos(t * 0.37 + rg.phase) * 0.04 + sp * rg.turn * 0.35,
    );
    rg.g.scale.setScalar(Math.max(0.0001, intro));
    for (const d of rg.discs) {
      d.g.position.copy(d.off);
      if (d.stacked) d.g.position.y += sp * d.r * 0.9;     // stacks fan out along their normal on scroll
      d.g.scale.setScalar(d.r);
      d.g.rotation.y = d.spin + (still ? 0 : t * 0.15);    // slow turn on its own axis keeps the light moving
    }
  }

  // keep discs from different rigs apart: if two get close, push them away from each other in depth
  for (let it = 0; it < 3; it++) {
    for (const rg of rigs) rg.g.updateMatrixWorld(true);
    for (let a = 0; a < rigs.length; a++) for (let b = a + 1; b < rigs.length; b++) {
      const A = rigs[a], B = rigs[b];
      const sa = A.g.scale.x, sb = B.g.scale.x;
      for (const da of A.discs) for (const db of B.discs) {
        da.g.getWorldPosition(va); db.g.getWorldPosition(vb);
        const need = (da.r * sa + db.r * sb) * 1.02, dist = va.distanceTo(vb);
        if (dist >= need) continue;
        const dz = vb.z - va.z, dir = dz >= 0 ? 1 : -1;
        const dxy = Math.hypot(vb.x - va.x, vb.y - va.y);
        const push = Math.sqrt(Math.max(0, need * need - dxy * dxy)) - Math.abs(dz) + 0.01;
        if (push <= 0) continue;
        A.g.position.z -= dir * push * 0.5; B.g.position.z += dir * push * 0.5;
        A.g.updateMatrixWorld(true); B.g.updateMatrixWorld(true);
      }
    }
  }

  // draw far discs first; for each disc, its back faces before its front faces
  const order = rigs.flatMap((rg) => rg.discs.map((d) => { d.g.getWorldPosition(va); return { d, z: va.z }; })).sort((p, q) => p.z - q.z);
  order.forEach(({ d }, n) => { d.back.renderOrder = n * 2; d.front.renderOrder = n * 2 + 1; });

  for (const rg of rigs) {
    const d0 = rg.discs[0];
    const lift = clamp((rg.g.position.y - floorY) / (hh * 1.9));
    rg.shadow.position.set(rg.g.position.x, floorY, rg.g.position.z - 1);
    const w = d0.r * rg.intro * 2.6 * (1 - lift * 0.45);
    rg.shadow.scale.set(Math.max(0.0001, w), Math.max(0.0001, w * 0.16), 1);
    (rg.shadow.material as THREE.MeshBasicMaterial).opacity = 0.3 * rg.intro * (1 - lift * 0.8) * (1 - sp);
  }
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
