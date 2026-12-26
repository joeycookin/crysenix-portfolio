// One pile of studded bricks that rebuilds itself into each skill as you scroll.
import * as THREE from 'three';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const canvas = document.getElementById('bricks');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = v => { v = clamp(v); return v * v * (3 - 2 * v); };
const silk = v => { v = clamp(v); return v * v * v * (v * (v * 6 - 15) + 10); };   // starts and lands with no jolt
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);                                // same speed at 60 and 144 fps
const { sin, cos, PI, abs, hypot, floor, max, min } = Math;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const C = { stone: 0xdfeaff, stone2: 0xa8c4ff, red: 0x2f6bff, blue: 0x1b4be0, grass: 0x1f3f9e, grass2: 0x2a52c4, dirt: 0x182a66, dark: 0x1c2a5a, bar: 0x3457c0, white: 0xffffff, gold: 0x8fd0ff, skin: 0xc4d8ff, hair: 0x2348c8, pale: 0x20336e, cyan: 0x35c4ff, violet: 0x7f8cff, legs: 0x2b418f, eye: 0x0c1536, buy: 0x3f8cff };

// ---------- shapes: lists of bricks {x,y,z,c} plus optional part, scale, flat (stud faces you) ----------
function castle() {
  const b = [], add = (x, y, z, c, o) => b.push({ x, y, z, c, ...o });
  [[8.4, C.grass], [7.2, C.dirt], [5.2, C.dirt], [2.9, C.dirt]].forEach(([r, c], k) => {
    for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) {
      const d = hypot(x, z);
      if (d <= r && (k === 0 ? (d > 1.5) : d > r - 1.9)) add(x, -1 - k, z, k ? c : rnd() < .3 ? C.grass2 : c);
    }
  });
  const stone = () => rnd() < .25 ? C.stone2 : C.stone;
  for (let i = -4; i <= 4; i++) for (const [x, z] of [[i, -4], [i, 4], [-4, i], [4, i]]) {
    if ((abs(x) === 4 && abs(z) === 4) || (abs(i) === 4)) continue;
    for (let y = 0; y < 3; y++) if (!(z === 4 && abs(x) < 2 && y < 2)) add(x, y, z, stone());
    if (i % 2) add(x, 3, z, C.stone);
  }
  for (const sx of [-5, 5]) for (const sz of [-5, 5]) {
    for (let y = 0; y < 6; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if ((x || z) && !(y === 3 && z === 1 && !x)) add(sx + x, y, sz + z, stone());
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) add(sx + x, 6, sz + z, C.red);
    add(sx, 7, sz, C.red); add(sx, 8, sz, C.red);
  }
  for (let y = 0; y < 8; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++)
    if ((abs(x) === 2 || abs(z) === 2) && !(z === 2 && abs(x) === 1 && y === 5)) add(x, y, z, stone());
  [2, 1, 0].forEach((r, k) => { for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) add(x, 8 + k, z, C.blue); });
  add(0, 11, 0, C.stone); add(0, 12, 0, C.red); add(1, 12, 0, C.red);
  return b.map(p => ({ ...p, y: p.y - 3 }));
}

const flat = (b, x, y, z, c, o) => b.push({ x, y, z, c, flat: true, ...o });
function code() {
  const b = [], W = 21, H = 15;
  for (let x = 0; x < W; x++) for (let y = 0; y < H; y++) flat(b, x - 10, y - 7, 0, y === H - 1 ? C.bar : C.dark);
  [C.red, C.gold, C.grass2].forEach((c, i) => flat(b, i * 1.4 - 9, 7, 1, c));
  const L = [[0, [5, C.violet], [6, C.cyan], [2, C.white]], [2, [3, C.violet], [5, C.gold], [4, C.white]], [2, [2, C.violet], [7, C.white], [3, C.grass2]], [4, [6, C.cyan], [5, C.gold]], [4, [4, C.white], [2, C.red], [3, C.gold]], [2, [3, C.violet]], [0, [3, C.violet]]];
  let n = 0;
  L.forEach(([ind, ...toks], row) => { let x = ind; for (const [len, c] of toks) { for (let k = 0; k < len; k++) flat(b, x++ - 9, 5 - row * 1.75, 1, c, { type: n++ }); x++; } });
  b.typed = n;
  return b;
}
function shop() {
  const b = [];
  for (let x = -10; x <= 10; x++) for (let y = -7; y <= 7; y++) {
    if (abs(x) === 10 && abs(y) === 7) continue;
    flat(b, x, y, 0, abs(x) === 10 || y === -7 || y >= 5 ? C.blue : C.pale);
  }
  for (let x = -8; x <= -3; x++) flat(b, x, 6, 1, C.white);
  for (const [x, y] of [[8, 7], [9, 7], [10, 7], [8, 6], [9, 6], [10, 6], [8, 5], [9, 5], [10, 5]]) flat(b, x, y, 1.2, (x === 9) !== (y === 6) ? C.red : C.white);
  const icons = [['.###.', '#####', '#####', '.###.', C.gold], ['.#.#.', '#####', '.###.', '..#..', C.violet], ['..#..', '.###.', '#####', '..#..', C.cyan]];
  icons.forEach((ic, k) => {
    const cx = (k - 1) * 6;
    for (let r = 0; r < 4; r++) for (let q = 0; q < 5; q++) if (ic[r][q] === '#') flat(b, cx + q - 2, 3 - r, 1, ic[4], { icon: k + 1 });
    for (let q = -2; q <= 2; q++) for (const y of [-3, -4]) flat(b, cx + q, y, 1, C.buy, { btn: k + 1 });
  });
  return b;
}
const HOT = [0xf2faff, 0x9fdcff, 0x4aa8ff, 0x2f6bff, 0x4a45f0];
function portal(n) {
  return Array.from({ length: n }, (_, i) => {
    const ring = i % 5 < 2, u = rnd();
    return ring ? { x: 0, y: 0, z: 0, ring, a: rnd() * 2 * PI, r: 7.6 + (rnd() - .5) * 1.8, d: (rnd() - .5) * 1.8, k: .5 + rnd() * .55, c: HOT[1 + floor(rnd() * 3.99)] }
      : { x: 0, y: 0, z: 0, a: (i % 3) * 2 * PI / 3 + rnd() * .55, r: u, d: (rnd() - .5) * .8, k: .3 + rnd() * .5, c: HOT[floor(rnd() * 4.99)] };
  });
}
function person() {
  const b = [], box = (part, w, h, d, pick) => {
    for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) {
      if (x && y && z && x < w - 1 && y < h - 1 && z < d - 1) continue;
      b.push({ x: x - (w - 1) / 2, y: y + .5, z: z - (d - 1) / 2, c: pick(x, y, z), part });
    }
  };
  const face = ['.....', '.e.e.', '.....', '.sss.', '.....'];
  box('head', 5, 5, 5, (x, y, z) => z === 4 && 'es'.includes(face[4 - y][x]) ? C.eye : y === 4 || (y >= 2 && z === 0) || (y === 3 && x % 4 === 0 && z < 3) ? C.hair : C.skin);
  box('torso', 6, 6, 3, (x, y, z) => z === 2 && (y === 3 || y === 2) && x > 1 && x < 4 ? C.gold : C.blue);
  for (const s of ['armL', 'armR']) box(s, 3, 6, 3, (x, y) => y < 2 ? C.skin : C.blue);
  for (const s of ['legL', 'legR']) box(s, 3, 6, 3, (x, y) => y < 1 ? C.white : C.legs);
  for (let x = -3; x <= 3; x++) for (let z = -9; z <= 9; z++) b.push({ x, y: 0, z, c: (x + z) % 2 ? C.grass : C.dirt, part: 'path' });
  return b;
}

const castleB = castle();
const N = castleB.length;
const personB = person();
const shuffle = a => { const t = a.typed; a = a.map(v => [v.y + rnd() * 5, v]).sort((p, q) => p[0] - q[0]).map(v => v[1]); a.typed = t; return a; };
const SHAPES = {
  castle: { b: castleB, yaw: -.62, tilt: .42, sway: .22 },
  layers: { b: castleB, yaw: .7, tilt: .3, sway: .2, zoom: .7 },
  code: { b: shuffle(code()), yaw: -.42, tilt: .1, sway: .1, zoom: .92 },
  shop: { b: shuffle(shop()), yaw: .36, tilt: .12, sway: .1, zoom: .92 },
  portal: { b: portal(N), yaw: -.4, tilt: .16, sway: .12 },
  run: { b: personB, yaw: .95, tilt: .16, sway: .08, zoom: .87 },
  wave: { b: personB, yaw: -.3, tilt: .1, sway: .1, zoom: .82 },
};
for (const [k, s] of Object.entries(SHAPES)) if (s.b.length > N) throw Error(`${k} needs ${s.b.length} bricks, only ${N} exist`);

// ---------- where brick i of a shape is at time t ----------
const FACE = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), PI / 2);
const PIVOT = { head: [0, 5, 0], torso: [0, -1, 0], armL: [-4.6, 4.4, 0], armR: [4.6, 4.4, 0], legL: [-1.6, -1, 0], legR: [1.6, -1, 0] };
const V = THREE.Vector3, eul = new THREE.Euler();
function pose(name, i, t, p, q) {          // fills p and q, returns scale
  const s = SHAPES[name], b = s.b[i];
  q.identity();
  if (!b) { p.set(0, 0, 0); return 0; }
  if (name === 'castle') { p.set(b.x, b.y, b.z); return 1; }
  if (name === 'layers') { p.set(b.x, b.y * 1.75 - 2 + sin(t * 1.3 + b.y * .55) * .3, b.z); return 1; }
  if (b.flat) {
    q.copy(FACE); p.set(b.x, b.y, b.z);
    if (b.type !== undefined) return smooth((t * 13 % (s.b.typed * 1.7)) - b.type);
    if (b.btn) p.z += .45 - 1.1 * max(0, sin(t * 2.4 - b.btn * 1.6)) ** 8;
    if (b.icon) { p.z += .5; p.y += .3 * sin(t * 2.4 - b.icon * 1.6 - .5); }
    return 1;
  }
  if (name === 'portal') {
    let r, a, k = b.k;
    if (b.ring) { r = b.r + .25 * sin(t * 3 + b.a * 5); a = b.a + t * .55; }
    else { const u = (b.r - t * .16) % 1, v = u < 0 ? u + 1 : u; r = .4 + v * 7; a = b.a + (1 - v) * 3.4 + t * .9; k *= smooth(v * 5) * smooth((1 - v) * 7) * (.5 + v * .7); }
    p.set(cos(a) * r, sin(a) * r, b.d + (b.ring ? 0 : (r - 7) * .45));
    q.setFromEuler(eul.set(a * 2, t + b.a * 3, a));
    return k;
  }
  // the person
  const run = name === 'run', w = t * 8.2;
  if (b.part === 'path') {
    if (!run) { p.set(b.x, -9.6, b.z); return hypot(b.x, b.z) < 3.8 ? 1 : 0; }
    const z = ((b.z + 9.5 - t * 9.5) % 19 + 19) % 19 - 9.5;
    p.set(b.x, -9.6, z); return smooth((9.5 - abs(z)) / 1.6);
  }
  const [px, py, pz] = PIVOT[b.part], limb = b.part.length === 4 && b.part !== 'head';
  p.set(b.x, limb ? b.y - 6 : b.y, b.z);
  let rx = 0, rz = 0;
  if (run) {
    const side = b.part.endsWith('L') ? 1 : -1;
    if (b.part.startsWith('arm')) rx = -side * sin(w) * 1.05;
    if (b.part.startsWith('leg')) rx = side * sin(w) * .95;
    if (b.part === 'head') rx = .06 * sin(w * 2);
  } else {
    if (b.part === 'armL') rz = -2.55 + .38 * sin(t * 6.5);
    if (b.part === 'armR') rz = .08 + .04 * sin(t * 2);
    if (b.part === 'head') rz = .1 * sin(t * 2.2);
  }
  eul.set(rx, 0, rz); q.setFromEuler(eul); p.applyQuaternion(q);
  p.x += px; p.y += py - 1.5; p.z += pz;
  if (run) {
    eul.set(.16, 0, 0); tq.setFromEuler(eul); p.applyQuaternion(tq); q.premultiply(tq);
    p.y += abs(cos(w)) * .9;
  } else if (!b.part.startsWith('leg')) p.y += .12 * sin(t * 2.2);
  return 1;
}
const tq = new THREE.Quaternion();

// ---------- scene ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); }
catch { canvas.remove(); document.documentElement.classList.add('still'); }   // no 3D: the hero shows a picture
if (renderer) start();

function start() {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 400), rig = new THREE.Group();
  scene.add(rig);
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .62;
  const sun = new THREE.DirectionalLight(0xeaf1ff, 2.5);
  sun.position.set(-16, 26, 24); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = .04; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 5, far: 80 });
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x3f86ff, 5); rim.position.set(18, 10, -16); scene.add(rim);   // blue edge that lifts dark bricks off black

  const box = new RoundedBoxGeometry(.98, .98, .98, 1, .07), stud = new THREE.CylinderGeometry(.3, .3, .2, 14).translate(0, .58, 0);
  const parts = [box, stud].map(g => g.index ? g.toNonIndexed() : g), geo = new THREE.BufferGeometry();
  for (const [k, n] of [['position', 3], ['normal', 3]]) {
    const all = parts.map(g => g.attributes[k].array), out = new Float32Array(all[0].length + all[1].length);
    out.set(all[0]); out.set(all[1], all[0].length);
    geo.setAttribute(k, new THREE.BufferAttribute(out, n));
  }
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: .24 }), N);
  mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rig.add(mesh);

  // per brick: transition delay, flight direction, and a spring that takes hits
  const colors = Object.fromEntries(Object.entries(SHAPES).map(([k, s]) => [k, Array.from({ length: N }, (_, i) => new THREE.Color(s.b[i]?.c ?? 0xffffff))]));
  const delay = new Float32Array(N), dir = [], off = [], vel = [];
  for (let i = 0; i < N; i++) {
    delay[i] = rnd() * .5;
    dir.push(new V((rnd() - .5) * 5, 1.2 + rnd() * 2.4, 2.5 + rnd() * 4));      // lift towards the viewer, then settle
    off.push(new V()); vel.push(new V());
  }
  // Each shape fills in as a wave from its lower left to its upper right.
  const pv = new V(), qv = new THREE.Quaternion(), wave = {};
  for (const k in SHAPES) wave[k] = Float32Array.from(delay, (d, i) => pose(k, i, 0, pv, qv) ? clamp((pv.x * .8 + pv.y + 14) / 28) * .4 + d * .2 : d);
  let loose = false;

  const secs = [...document.querySelectorAll('[data-shape]')];
  const last = secs.length - 1;
  let W, H, tops = [], phone, dist, sharp = 2, slow = 0, seen = 0;
  function measure() {
    W = innerWidth; H = canvas.clientHeight; phone = W <= 820;
    renderer.setPixelRatio(min(devicePixelRatio, phone ? 1.5 : 1.75, sharp));
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const room = phone ? min(H * .5, W * .98) : min(H * .86, W * .5);   // pixels the build may fill
    dist = 23 * H / room / 2 / Math.tan(camera.fov * PI / 360);
    camera.position.set(0, 0, dist);
    camera.setViewOffset(W, H, phone ? 0 : -W * .22, phone ? H * .17 : 0, W, H);
    tops = secs.map(s => { const r = s.getBoundingClientRect(); return [r.top + scrollY, r.height]; });
    dirty = true;
  }

  // Scroll position as "from shape a to shape b, p of the way".
  function where() {
    const mid = scrollY + H / 2, c = tops.map(([y, h]) => y + h / 2);
    let k = 0;
    while (k < last - 1 && mid > c[k + 1]) k++;
    let p = clamp((mid - c[k]) / (c[k + 1] - c[k]));
    p = calm.matches ? +(p > .5) : clamp((p - .2) / .6);
    return k + p;
  }

  const pa = new V(), pb = new V(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qs = new THREE.Quaternion(), m = new THREE.Matrix4(), sc = new V(), col = new THREE.Color(), axis = new V();
  let dirty = true, prev = 0, clock = 0, mx = 0, my = 0, lx = 0, ly = 0, colorKey = '', pos = null, introT = 0, over = 0, near = 0, px = 0, py = 0;
  const inv = new THREE.Matrix4(), ro = new V(), rd = new V(), w = new V();

  function frame(now) {
    requestAnimationFrame(frame);
    const gap = (now - prev) / 1000, dt = min(gap, .04); prev = now;

    // The bricks fade out as the gallery arrives and fade back in for the contact section.
    const y = scrollY, end = tops[last - 1][0] + tops[last - 1][1] - y, back = tops[last][0] - y;
    const show = max(smooth((end / H - .5) / .45), smooth((.72 - back / H) / .5));
    canvas.style.opacity = show;
    canvas.style.visibility = show ? '' : 'hidden';
    if (!show) { pos = null; return; }
    if (calm.matches && !dirty) return;
    dirty = false;
    if (!calm.matches) clock += dt;

    // Weak graphics chips get a slightly softer picture instead of a choppy one.
    // ponytail: only steps down, and a 30 fps cap also triggers it. Measure GPU time if that ever matters.
    if (gap < .1 && introT > 2.8) { slow += gap; if (++seen === 90) { if (slow / seen > .024 && sharp > 1) { sharp = max(1, min(sharp, renderer.getPixelRatio()) - .25); measure(); } slow = seen = 0; } }

    introT = calm.matches || y > H ? 9 : introT + min(gap, .1);
    const intro = clamp(introT / 2.8), goal = where();
    pos = pos === null || calm.matches || abs(goal - pos) < 1e-3 ? goal : pos + (goal - pos) * ease(7, dt);
    const k = min(floor(pos), last - 1), p = pos - k, A = secs[k].dataset.shape, B = secs[k + 1].dataset.shape, sa = SHAPES[A], sb = SHAPES[B], e = smooth(p);
    const mix = (f, d = 0) => (sa[f] ?? d) + ((sb[f] ?? d) - (sa[f] ?? d)) * e;
    lx += (mx - lx) * ease(3.5, dt); ly += (my - ly) * ease(3.5, dt);
    rig.rotation.set(mix('tilt') + ly * .12, mix('yaw') + (calm.matches ? 0 : sin(clock * .45) * mix('sway')) + lx * .22, 0);
    rig.scale.setScalar(mix('zoom', 1));

    // Bricks part around the pointer. The pointer itself is eased, so the gap glides with it.
    px += (mx - px) * ease(9, dt); py += (my - py) * ease(9, dt); near += ((now < over ? 1 : 0) - near) * ease(4, dt);
    if (near > .002) {
      rig.updateMatrixWorld(); camera.updateMatrixWorld(); ray.setFromCamera({ x: px, y: -py }, camera); inv.copy(rig.matrixWorld).invert();
      ro.copy(ray.ray.origin).applyMatrix4(inv); rd.copy(ray.ray.direction).transformDirection(inv);
    }

    const key = A + (p === 0 ? 0 : p === 1 ? 1 : now), paint = key !== colorKey; colorKey = key;
    let energy = 0;
    for (let i = 0; i < N; i++) {
      const g = p <= 0 ? 0 : p >= 1 ? 1 : silk((p - wave[B][i]) / .4);
      let s;
      if (g <= 0) { s = pose(A, i, clock, pa, qa); }
      else if (g >= 1) { s = pose(B, i, clock, pa, qa); }
      else {
        const s0 = pose(A, i, clock, pa, qa), s1 = pose(B, i, clock, pb, qb), bow = sin(PI * g);
        if (!s0) pa.copy(pb); if (!s1) pb.copy(pa);      // bricks not in one shape grow or shrink in place
        pa.lerp(pb, g).addScaledVector(dir[i], bow * (B === 'layers' ? 0 : 1));
        qa.slerp(qb, g);
        if (B !== 'layers') qa.multiply(qs.setFromAxisAngle(axis.copy(dir[i]).normalize(), bow * 1.5));
        s = s0 + (s1 - s0) * g;
      }
      if (intro < 1) {                                      // built from the ground up on arrival
        const h = (castleB[i].y + 7) / 17, f = clamp((intro - h * .52 - delay[i] * .16) / .4), u = 1 - f;
        pa.y += u * u * u * 15; pa.x += dir[i].x * u * u; s *= smooth(f * 2.2);
        qa.multiply(qs.setFromAxisAngle(axis.copy(dir[i]).normalize(), u * u * 2));
      }
      if (loose) {
        const o = off[i], v = vel[i];
        v.addScaledVector(o, -13 * dt).multiplyScalar(Math.exp(-4.4 * dt)); o.addScaledVector(v, dt);
        const l = o.length(); energy = max(energy, l + v.length());
        pa.add(o); qa.multiply(qs.setFromAxisAngle(axis.copy(dir[i]).normalize(), l * .35));
      }
      if (near > .002) {
        w.copy(pa).sub(ro); w.addScaledVector(rd, -w.dot(rd));
        const d = w.length(), f = near * smooth(1 - d / 4.2);
        if (f > 0) { pa.addScaledVector(w, f * 1.1 / (d + .5)).addScaledVector(rd, -f * 1.5); qa.multiply(qs.setFromAxisAngle(axis.copy(dir[i]).normalize(), f * .55)); }
      }
      mesh.setMatrixAt(i, m.compose(pa, qa, sc.setScalar(max(s, .0001))));
      if (paint) mesh.setColorAt(i, col.copy(colors[A][i]).lerp(colors[B][i], g));
    }
    if (loose && energy < .02) { loose = false; off.forEach(o => o.set(0, 0, 0)); vel.forEach(v => v.set(0, 0, 0)); }
    mesh.instanceMatrix.needsUpdate = true;
    if (paint) mesh.instanceColor.needsUpdate = true;
    renderer.render(scene, camera);
  }

  // ---------- hitting it ----------
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new V(0, 0, 1), -4), hit = new V(), at = new V();
  function smash(nx, ny, power) {
    ray.setFromCamera({ x: nx, y: ny }, camera);
    if (!ray.ray.intersectPlane(plane, hit) || hit.length() > 14) return;
    rig.updateMatrixWorld(); rig.worldToLocal(hit);
    for (let i = 0; i < N; i++) {
      mesh.getMatrixAt(i, m); at.setFromMatrixPosition(m).sub(hit);
      const d = at.length() + .6;
      vel[i].addScaledVector(at, power / (d * (1 + d * .18))).addScaledVector(dir[i], power * .035);
    }
    loose = true;
  }
  if (!calm.matches) {
    const btn = document.getElementById('smash');
    btn.hidden = false;
    btn.onclick = () => { const p = new V(1, -1, 5).project(camera); smash(p.x, p.y, 62); };
    addEventListener('click', e => {
      if (e.target.closest('a,button,dialog,.work,header') || canvas.style.visibility) return;
      smash(e.clientX / W * 2 - 1, 1 - (e.clientY - canvas.getBoundingClientRect().top) / H * 2, 50);
    });
    addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; if (near < .01) { px = mx; py = my; } over = performance.now() + 1100; } }, { passive: true });   // the gap closes once the pointer rests
    document.documentElement.addEventListener('pointerleave', () => { over = 0; });
  }

  addEventListener('scroll', () => { dirty = true; }, { passive: true });
  calm.addEventListener('change', () => location.reload());
  new ResizeObserver(measure).observe(document.body);
  addEventListener('resize', measure);
  measure();
  renderer.compileAsync(scene, camera).then(() => requestAnimationFrame(frame));   // build starts once the graphics are ready
}
