/* The 3D barbell on the home page. home.js decides what is on the bar and
   sends "bar:load" and "bar:lift"; this file only draws it. If WebGL is not
   available the flat barbell in the HTML is shown instead. */
import * as T from "../vendor/three.min.js";

const canvas = document.querySelector("#barbell");
const stage = document.querySelector(".arena");
const pin = document.querySelector(".pin");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
/* Moves a value toward a target at the same speed on any screen refresh rate. */
const damp = (a, b, speed, dt) => lerp(a, b, 1 - Math.exp(-speed * dt));

let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
} catch (e) {
  useFlatBar();
  throw e;
}
renderer.toneMapping = T.NeutralToneMapping;
renderer.toneMappingExposure = 1;
const scene = new T.Scene();
const light = new T.PMREMGenerator(renderer);
scene.environment = light.fromScene(new T.RoomEnvironment(), 0.03).texture;
scene.environmentIntensity = 0.6;
const sun = new T.DirectionalLight("#ffffff", 1.5);
sun.position.set(-2, 4, 3);
scene.add(sun);
const camera = new T.PerspectiveCamera(28, 1, 0.1, 30);
camera.position.z = 5;

const steel = new T.MeshStandardMaterial({ color: "#c9d0d6", metalness: 1, roughness: 0.24 });
const grip = new T.MeshStandardMaterial({ color: "#a9b1b8", metalness: 1, roughness: 0.42 });

const SHAFT = 0.56; /* half the length between the collars */
const SLEEVE = 0.46;
const bar = new T.Group();
scene.add(bar);

function rod(radius, length, x, material, parent = bar) {
  const m = new T.Mesh(new T.CylinderGeometry(radius, radius, length, 48), material);
  m.rotation.z = Math.PI / 2;
  m.position.x = x;
  parent.add(m);
  return m;
}
rod(0.016, SHAFT * 2, 0, grip);
rod(0.0165, 0.12, 0, steel);
for (const side of [-1, 1]) {
  rod(0.029, SLEEVE, side * (SHAFT + SLEEVE / 2), steel);
  rod(0.046, 0.034, side * SHAFT, steel);
  rod(0.031, 0.012, side * (SHAFT + SLEEVE), grip);
}

/* The lettering on a plate, drawn once per weight. */
function lettering(p) {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d");
  g.translate(512, 512);
  g.fillStyle = p.text;
  g.textAlign = "center";
  g.textBaseline = "middle";
  const around = (text, size, radius, mid, flip) => {
    g.font = `800 ${size}px "Sofia Sans Extra Condensed", sans-serif`;
    const widths = [...text].map(ch => g.measureText(ch).width + size * 0.05);
    let a = -widths.reduce((s, w) => s + w, 0) / 2 / radius;
    [...text].forEach((ch, i) => {
      a += widths[i] / 2 / radius;
      g.save();
      g.rotate(mid + (flip ? -a : a));
      g.translate(0, flip ? radius : -radius);
      g.fillText(ch, 0, 0);
      g.restore();
      a += widths[i] / 2 / radius;
    });
  };
  around("AJ Iron Gym", 98, 428, 0);
  around(`${p.kg} kg`, 112, 426, 0, true);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

const kinds = new Map();
function plateKind(p) {
  if (!kinds.has(p.kg)) {
    const r = 0.25 * p.d;
    const h = p.w * 0.43;
    const b = Math.min(0.012, h / 3);
    /* Half the outline of a plate, spun around the bar: hub, dish, raised rim. */
    const outline = [[0.03, -h / 2], [0.085, -h / 2], [0.095, -h / 2 + b * 0.7], [r * 0.6, -h / 2 + b * 0.7], [r * 0.64, -h / 2],
      [r - b, -h / 2], [r - b * 0.3, -h / 2 + b * 0.3], [r, -h / 2 + b], [r, h / 2 - b], [r - b * 0.3, h / 2 - b * 0.3], [r - b, h / 2],
      [r * 0.64, h / 2], [r * 0.6, h / 2 - b * 0.7], [0.095, h / 2 - b * 0.7], [0.085, h / 2], [0.03, h / 2]];
    const color = p.kg === 5 ? "#dfe4e8" : p.kg === 25 ? "#1d2024" : p.color;
    kinds.set(p.kg, {
      h, r,
      body: new T.LatheGeometry(outline.map(q => new T.Vector2(...q)), 96),
      rubber: new T.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0, envMapIntensity: 0.9 }),
      face: new T.RingGeometry(r * 0.64, r - b, 96),
      text: new T.MeshBasicMaterial({ map: lettering(p), transparent: true, polygonOffset: true, polygonOffsetFactor: -2 }),
      hub: new T.CylinderGeometry(0.055, 0.055, h + 0.004, 48),
    });
  }
  return kinds.get(p.kg);
}
function makePlate(p, side) {
  const k = plateKind(p);
  const g = new T.Group();
  const spin = new T.Group();
  const body = new T.Mesh(k.body, k.rubber);
  body.rotation.z = Math.PI / 2;
  const hub = new T.Mesh(k.hub, steel);
  hub.rotation.z = Math.PI / 2;
  const face = new T.Mesh(k.face, k.text);
  face.rotation.y = side * Math.PI / 2;
  face.position.x = side * (k.h / 2 + 0.0006);
  spin.add(body, hub, face);
  g.add(spin);
  g.userData = { spin, h: k.h, side };
  return g;
}

/* What is on the bar. Plates slide along the sleeve and roll into place. */
const pairs = [];
const leaving = [];
let bounce = 0;
let bounceSpeed = 0;
function load(list) {
  while (pairs.length > list.length || pairs.some((q, i) => q.kg !== list[i])) leaving.push(pairs.pop());
  for (const kg of list.slice(pairs.length)) {
    const p = PLATES.find(q => q.kg === kg);
    const plates = [-1, 1].map(side => makePlate(p, side));
    bar.add(...plates);
    pairs.push({ kg, plates, off: 1.7, landed: false });
  }
  let x = SHAFT + 0.019;
  for (const q of pairs) {
    const h = q.plates[0].userData.h;
    q.x = x + h / 2;
    x += h + 0.003;
  }
}
function place(q) {
  for (const plate of q.plates) {
    const { side, spin } = plate.userData;
    plate.position.x = side * (q.x + q.off);
    spin.rotation.x = q.off * 4;
  }
}

let lift = null;
addEventListener("bar:load", e => { load(e.detail); wake(); });
addEventListener("bar:lift", e => { lift = { t: 0, time: 1.5 + e.detail / 160, kg: e.detail }; wake(); });

/* Drag to turn the bar. It drifts back when released. */
let turn = 0;
let dragging = null;
canvas.addEventListener("pointerdown", e => { dragging = e.clientX; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener("pointermove", e => {
  if (dragging === null) return;
  turn += (e.clientX - dragging) * 0.007;
  dragging = e.clientX;
  wake();
});
for (const type of ["pointerup", "pointercancel"]) canvas.addEventListener(type, () => (dragging = null));
const pointer = { x: 0, y: 0 };
if (!still) addEventListener("pointermove", e => {
  pointer.x = e.clientX / innerWidth - 0.5;
  pointer.y = e.clientY / innerHeight - 0.5;
});

/* Two poses: across the screen, then turned so the plates face the visitor.
   On a phone the bar turns but keeps its size, so it never seems to zoom. */
let poses;
function resize() {
  const { clientWidth: w, clientHeight: h } = canvas;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  const wide = 2 * camera.position.z * Math.tan((camera.fov * Math.PI) / 360) * camera.aspect;
  poses = w > 760
    ? [{ x: 0, y: -0.4, turn: -0.14, tip: 0.08, size: Math.min(1.5, wide * 0.41) }, { x: wide * 0.2, y: -0.06, turn: -1.2, tip: 0.12, size: Math.min(2, wide * 0.5) }]
    : [{ x: 0.04, y: -0.06, turn: -0.66, tip: 0.14, size: 0.98 }, { x: 0.02, y: -0.38, turn: -1.08, tip: 0.14, size: 0.98 }];
  wake();
}

let at = 0;
let look = { x: 0, y: 0 };
let clock = 0;
function step(dt) {
  clock += dt;
  const room = stage.offsetHeight - pin.offsetHeight;
  const target = still || room < 50 ? 0 : Math.min(1, Math.max(0, -stage.getBoundingClientRect().top / room));
  at = damp(at, target, 9, dt);
  const p = ease(Math.min(1, at / 0.55));
  const [a, b] = poses;

  for (const q of pairs) {
    q.off = still ? 0 : damp(q.off, 0, 5.5, dt);
    if (!q.landed && q.off < 0.03) { q.landed = true; bounceSpeed -= 0.16 + q.kg * 0.012; }
    place(q);
  }
  for (const q of leaving) {
    q.off = still ? 9 : q.off + dt * (1.2 + q.off * 5);
    place(q);
  }
  while (leaving[0]?.off > 3) bar.remove(...leaving.shift().plates);

  bounceSpeed += (-bounce * 130 - bounceSpeed * 9) * dt;
  bounce += bounceSpeed * dt;

  let up = 0;
  let shake = 0;
  if (lift) {
    lift.t += dt / lift.time;
    const t = lift.t;
    if (t >= 1) { lift = null; bounceSpeed -= 0.5; }
    else {
      up = t < 0.42 ? ease(t / 0.42) : t < 0.6 ? 1 : 1 - ease((t - 0.6) / 0.4);
      if (lift.kg > 140) shake = Math.sin(clock * 42) * 0.006 * up * Math.min(2, lift.kg / 180);
    }
  }
  if (dragging === null) turn = damp(turn, 0, 1.8, dt);
  look.x = damp(look.x, pointer.x, 3, dt);
  look.y = damp(look.y, pointer.y, 3, dt);
  const float = still ? 0 : Math.sin(clock * 0.9) * 0.014;

  bar.scale.setScalar(lerp(a.size, b.size, p));
  bar.position.set(lerp(a.x, b.x, p), lerp(a.y, b.y, p) + float + bounce * 0.5 + up * 0.36, 0);
  bar.rotation.set(
    lerp(a.tip, b.tip, p) + look.y * 0.12,
    lerp(a.turn, b.turn, p) + turn + look.x * 0.22,
    bounce * 0.12 + shake + (still ? 0 : Math.sin(clock * 0.7) * 0.008));
  /* Plates roll as the page scrolls, as if the bar were rolling along with it. */
  for (const q of pairs) for (const plate of q.plates) plate.userData.spin.rotation.x += p * -Math.PI * 2;
}

let visible = true;
let last = 0;
let queued = false;
function frame(now) {
  queued = false;
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  step(dt);
  renderer.render(scene, camera);
  /* With reduced motion only the last change is drawn, then it rests. */
  if (visible && (!still || lift || dragging !== null || Math.abs(turn) > 0.002 || Math.abs(bounce) > 0.001)) wake();
}
function wake() {
  if (queued || !visible) return;
  queued = true;
  requestAnimationFrame(frame);
}
new IntersectionObserver(([e]) => { visible = e.isIntersecting; wake(); }).observe(canvas);
new ResizeObserver(resize).observe(canvas);

await document.fonts.load('800 100px "Sofia Sans Extra Condensed"').catch(() => {});
resize();
load(loaded);
canvas.classList.add("ready");
dispatchEvent(new Event("bar:ready"));
