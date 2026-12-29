// Page behaviour: smooth scroll, scroll-driven motion, project index, project window, contact form.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { Project, Site } from "../data/site";

type Hero = { p: number; mx: number; my: number };
declare global { interface Window { HERO: Hero } }
let lenis: Lenis | undefined;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const HERO: Hero = (window.HERO = { p: 0, mx: 0, my: 0 });
const projects: Project[] = JSON.parse($("projects-data").textContent || "[]");
const sites: Site[] = JSON.parse($("bildeo-data").textContent || "[]");
// what the project window shows
type Img = { src: string; w: number; h: number };
type Item = { name: string; meta: string[]; desc: string; body?: string; stack: string[]; gallery: Img[]; url?: string; embed?: string; repo?: string; tall?: boolean };
const fromProject = (p: Project): Item => ({
  name: p.name, meta: [p.year ?? p.when ?? "", p.role ?? "", p.kind].filter(Boolean), desc: p.desc, body: p.body, stack: p.stack,
  gallery: p.gallery?.length ? p.gallery : p.img ? [p.img] : [], url: p.url, embed: p.embed, repo: p.repo });
const fromSite = (s: Site): Item => ({
  name: s.name, meta: ["Website", s.sector, s.style], desc: s.desc,
  body: `<p>A sample site I built for Bildeo to show how a ${esc(s.sector.toLowerCase())} business could look online, in a ${esc(s.style.toLowerCase())} style. It is live, so you can open it and try every part.</p>`,
  stack: ["Bildeo", "Astro", "Cloudflare Pages"], gallery: [{ src: `/img/bildeo/${s.id}-full.webp`, w: 1000, h: 3000 }], url: s.url, embed: s.url, tall: true });
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/* ---------- filters ---------- */
$("filters").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button");
  if (!b) return;
  const c = b.dataset.c!;
  $("filters").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  document.querySelectorAll<HTMLElement>("#idx .row").forEach((r) => (r.hidden = c !== "All" && r.dataset.cat !== c));
  ScrollTrigger.refresh();
});

/* ---------- cursor preview ---------- */
const peek = $("peek"), pimg = $<HTMLImageElement>("peekimg");
let px = innerWidth / 2, py = innerHeight / 2, tx = px, ty = py, peekOn = false;
$("idx").addEventListener("pointermove", (e) => {
  tx = e.clientX + 28; ty = e.clientY - 94;
  const r = (e.target as HTMLElement).closest<HTMLElement>(".row");
  const p = r ? projects[Number(r.dataset.i)] : undefined;
  if (p?.img) { if (pimg.dataset.k !== p.img.src) { pimg.dataset.k = p.img.src; pimg.src = p.img.src; } peek.classList.add("on"); peekOn = true; }
  else { peek.classList.remove("on"); peekOn = false; }
});
$("idx").addEventListener("pointerleave", () => { peek.classList.remove("on"); peekOn = false; });
const follow = () => {
  if (peekOn) { px += (tx - px) * 0.18; py += (ty - py) * 0.18; const rot = Math.max(-8, Math.min(8, (tx - px) * 0.06)); peek.style.transform = `translate(${Math.min(px, innerWidth - 330)}px,${py}px) rotate(${rot}deg)`; }
  requestAnimationFrame(follow);
};
follow();

/* ---------- project window ---------- */
const win = $("win"), stage = $("wstage"), thumbs = $("wthumbs");
let last: HTMLElement | null = null, current: Item | null = null, at = 0, mode: "shot" | "live" = "shot";
const showShot = () => {
  const p = current!, g = p.gallery;
  mode = "shot"; win.classList.remove("live");
  stage.classList.toggle("tall", !!p.tall);
  if (!g.length) { stage.innerHTML = `<div class="wempty">20+ symbols,<br>real-time ticks</div>`; }
  else {
    const im = g[at];
    stage.innerHTML = `<img src="${im.src}" width="${im.w}" height="${im.h}" alt="${esc(p.name)}, screen ${at + 1} of ${g.length}">`;
    stage.scrollTop = 0;
  }
  const many = g.length > 1;
  $("wprev").hidden = $("wnext").hidden = !many; $("wcount").hidden = !many; thumbs.hidden = !many;
  $("wcount").textContent = `${at + 1} / ${g.length}`;
  thumbs.querySelectorAll("button").forEach((b, i) => b.setAttribute("aria-current", String(i === at)));
};
const go = (d: number) => { const n = current!.gallery.length; if (n < 2) return; at = (at + d + n) % n; showShot(); };
const showLive = () => {
  mode = "live"; win.classList.add("live");
  $("wprev").hidden = $("wnext").hidden = $("wcount").hidden = thumbs.hidden = true;
  stage.classList.remove("tall");
  stage.innerHTML = `<iframe src="${current!.embed}" title="${esc(current!.name)} live" loading="lazy"></iframe>`;
};
const openWin = (item: Item) => {
  const p = (current = item); at = 0; last = document.activeElement as HTMLElement;
  $("wurl").textContent = p.url ? p.url.replace(/^https:\/\//, "").replace(/\/$/, "") : p.name;
  $("wtabs").hidden = !p.embed;
  $("wtabs").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.v === "shot")));
  thumbs.innerHTML = p.gallery.map((g, i) => `<button type="button" data-t="${i}" aria-label="Screen ${i + 1}"><img src="${g.src}" alt="" loading="lazy"></button>`).join("");
  showShot();
  const links = [
    p.url ? `<a class="wlink main" href="${p.url}" target="_blank" rel="noopener">Visit the site <span aria-hidden="true">↗</span></a>` : "",
    p.repo ? `<a class="wlink" href="${p.repo}" target="_blank" rel="noopener">View the code <span aria-hidden="true">↗</span></a>` : "",
  ].join("");
  $("winfo").innerHTML = `<ul class="wmeta">${p.meta.map((m) => `<li>${esc(m)}</li>`).join("")}</ul>
    <h3 id="wtitle">${esc(p.name)}</h3>
    <p class="lead">${esc(p.desc)}</p>
    ${p.body ? `<div class="wtext">${p.body}</div>` : ""}
    <div class="wstack"><h4>Built with</h4><ul class="chips">${p.stack.map((s) => `<li>${esc(s)}</li>`).join("")}</ul></div>
    ${links ? `<div class="wlinks">${links}</div>` : ""}`;
  $("winfo").scrollTop = 0;
  win.classList.add("on"); win.setAttribute("aria-hidden", "false"); lenis?.stop(); $("wclose").focus();
};
const closeWin = () => {
  win.classList.remove("on"); win.setAttribute("aria-hidden", "true"); lenis?.start();
  setTimeout(() => { stage.innerHTML = ""; thumbs.innerHTML = ""; }, 300); last?.focus();
};
$("idx").addEventListener("click", (e) => { const r = (e.target as HTMLElement).closest<HTMLElement>(".row"); if (r) openWin(fromProject(projects[Number(r.dataset.i)])); });
$("rail").addEventListener("click", (e) => { const c = (e.target as HTMLElement).closest<HTMLElement>("[data-b]"); if (c && (e.target as HTMLElement).closest(".sframe")) openWin(fromSite(sites[Number(c.dataset.b)])); });
$("wprev").addEventListener("click", () => go(-1));
$("wnext").addEventListener("click", () => go(1));
stage.addEventListener("click", (e) => { if (mode === "shot" && !current?.tall && (e.target as HTMLElement).tagName === "IMG") go(1); });
thumbs.addEventListener("click", (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>("[data-t]"); if (b) { at = Number(b.dataset.t); showShot(); } });
$("wtabs").addEventListener("click", (e) => {
  const b = (e.target as HTMLElement).closest("button"); if (!b) return;
  $("wtabs").querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  b.dataset.v === "live" ? showLive() : showShot();
});
$("wclose").addEventListener("click", closeWin);
win.addEventListener("click", (e) => { if (e.target === win) closeWin(); });
addEventListener("keydown", (e) => {
  if (!win.classList.contains("on")) return;
  if (e.key === "Escape") closeWin();
  if (mode === "shot" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) go(e.key === "ArrowRight" ? 1 : -1);
  if (e.key === "Tab") { // keep focus inside the window
    const f = [...win.querySelectorAll<HTMLElement>("button:not([hidden]),a:not([hidden]),iframe")].filter((x) => x.offsetParent !== null);
    const first = f[0], lastF = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); lastF.focus(); }
    else if (!e.shiftKey && document.activeElement === lastF) { e.preventDefault(); first.focus(); }
  }
});

/* ---------- hero clock: local time in Medellín ---------- */
const clock = document.getElementById("clock");
const tick = () => { if (clock) clock.textContent = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Bogota" }).format(new Date()); };
tick(); setInterval(tick, 20000);

/* ---------- contact ---------- */
const copy = $<HTMLButtonElement>("copy");
copy.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(copy.dataset.email!); copy.textContent = "Copied"; }
  catch { copy.textContent = copy.dataset.email!; }
  setTimeout(() => (copy.textContent = "Copy email"), 2200);
});
// No backend: the form opens the visitor's email app with everything filled in.
const form = $<HTMLFormElement>("form");
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  const d = new FormData(form);
  const subject = `${d.get("topic")} — ${d.get("name")}`;
  const body = `${d.get("message")}\n\n${d.get("name")}\n${d.get("email")}`;
  location.href = `mailto:${form.dataset.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  $("note").textContent = "Your email app should open with the message ready to send.";
});

/* ---------- 3D fallback and pointer ---------- */
setTimeout(() => { if (!document.querySelector("#stage canvas")) document.documentElement.classList.add("no3d"); }, 5000);
addEventListener("pointermove", (e) => { HERO.mx = (e.clientX / innerWidth) * 2 - 1; HERO.my = (e.clientY / innerHeight) * 2 - 1; }, { passive: true });

/* ---------- motion ---------- */
if (reduce) {
  document.documentElement.classList.add("no-pin");
  document.querySelectorAll(".state .w").forEach((w) => w.classList.add("on"));
  addEventListener("scroll", () => (HERO.p = Math.min(1, scrollY / innerHeight)), { passive: true });
} else {
  document.documentElement.classList.add("anim");
  gsap.registerPlugin(ScrollTrigger);

  const ln = (lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1.05 }));
  ln.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => ln.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) =>
    a.addEventListener("click", (e) => {
      const t = document.querySelector<HTMLElement>(a.getAttribute("href")!);
      if (t) { e.preventDefault(); ln.scrollTo(t, { offset: -20 }); }
    }),
  );

  // name lines rise on load (whole words, so the letter spacing never changes)
  gsap.from(".name .ln > span", { yPercent: 105, duration: 1.2, ease: "expo.out", stagger: 0.09, delay: 0.15 });
  gsap.from([".avail", ".hsub", ".hcta", ".nav", ".hfoot"], { opacity: 0, y: 18, duration: 1, ease: "expo.out", delay: 0.45, stagger: 0.08 });

  // hero: progress for the 3D scene, text drifts away
  ScrollTrigger.create({ trigger: ".hero", start: "top top", end: "bottom top", scrub: true, onUpdate: (s) => (HERO.p = s.progress) });
  gsap.to(".hcenter", { y: () => -innerHeight * 0.18, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true } });

  // statement words light up as you scroll
  const ws = [...document.querySelectorAll(".state .w")];
  ScrollTrigger.create({ trigger: ".state", start: "top 80%", end: "bottom 45%", scrub: true,
    onUpdate: (s) => { const n = Math.round(s.progress * ws.length); ws.forEach((w, i) => w.classList.toggle("on", i < n)); } });

  // reveals
  ScrollTrigger.batch("[data-r]", { start: "top 88%", onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, duration: 1, ease: "expo.out", stagger: 0.08, overwrite: true }) });
  document.querySelectorAll(".whead h2,.xp h2,.labhead h2,.big").forEach((h) =>
    gsap.from(h, { yPercent: 35, opacity: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: h, start: "top 88%" } }));
  ScrollTrigger.batch("#idx .row", { start: "top 92%", once: true, onEnter: (b) => gsap.from(b, { y: 50, opacity: 0, duration: 0.9, ease: "expo.out", stagger: 0.06 }) });

  // counters
  document.querySelectorAll<HTMLElement>("[data-n]").forEach((el) => {
    const raw = el.dataset.n!, m = raw.match(/[\d.]+/); if (!m) return;
    const end = parseFloat(m[0]), o = { v: 0 };
    gsap.to(o, { v: end, duration: 1.6, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" },
      onUpdate: () => (el.textContent = raw.replace(m[0], String(Math.round(o.v)))) });
  });

  // lab: pinned sideways scroll on wide screens, swipe on phones
  const mm = gsap.matchMedia();
  mm.add("(min-width: 821px)", () => {
    const rail = $("rail");
    gsap.to(rail, { x: () => -(rail.scrollWidth - innerWidth), ease: "none",
      scrollTrigger: { trigger: ".lab", start: "top top", end: () => "+=" + (rail.scrollWidth - innerWidth), pin: true, scrub: 0.6, invalidateOnRefresh: true } });
  });
  mm.add("(max-width: 820px)", () => { document.documentElement.classList.add("no-pin"); return () => document.documentElement.classList.remove("no-pin"); });

  // toolkit rows slide in opposite directions with the scroll
  gsap.fromTo("#mq1", { xPercent: 0 }, { xPercent: -33.333, ease: "none", scrollTrigger: { trigger: ".kit", start: "top bottom", end: "bottom top", scrub: 0.5 } });
  gsap.fromTo("#mq2", { xPercent: -33.333 }, { xPercent: 0, ease: "none", scrollTrigger: { trigger: ".kit", start: "top bottom", end: "bottom top", scrub: 0.5 } });
  addEventListener("load", () => ScrollTrigger.refresh());
}
