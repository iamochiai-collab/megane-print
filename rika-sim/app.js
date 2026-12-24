"use strict";
/* 理科シミュレーター（立体版） */
const rad = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);
const SITE = "https://iamochiai-collab.github.io/megane-print/rika-sim/";
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
function rng(s) { return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648; }

/* ---------- 部品 ---------- */
function h(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (v != null) e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
}
const put = (el, ...k) => el.append(...k.filter(x => x != null && x !== false));
const group = (title, ...kids) => { const t = h("div", { class: "cg-t" }, title), g = h("div", { class: "cg" }, t, ...kids); g.head = t; return g; };
const btn = (label, on, cls) => h("button", { type: "button", class: "btn" + (cls ? " " + cls : ""), onclick: on }, label);
function chips(opts, val, on) {
  const w = h("div", { class: "chips" });
  opts.forEach(([v, l]) => w.append(h("button", { type: "button", class: "chip", "aria-pressed": String(v === val), onclick: () => { w.set(v); on(v); } }, l)));
  w.set = v => [...w.children].forEach((x, i) => x.setAttribute("aria-pressed", String(opts[i][0] === v)));
  return w;
}
const slider = (min, max, step, val, on, label) => { const i = h("input", { type: "range", min, max, step, value: val, "aria-label": label }); i.addEventListener("input", () => on(+i.value)); return i; };
function check(label, val, on) { const i = h("input", { type: "checkbox" }); i.checked = val; i.addEventListener("change", () => on(i.checked)); return h("label", { class: "chk" }, i, h("span", {}, label)); }
function player(onToggle) {
  const b = btn("▶ 動かす", () => { b.on = !b.on; b.sync(); onToggle(b.on); }, "primary");
  b.on = false; b.sync = () => { b.textContent = b.on ? "■ とめる" : "▶ 動かす"; }; b.off = () => { b.on = false; b.sync(); };
  return b;
}
function fmtClock(t) {
  t = Math.round((((t % 24) + 24) % 24) * 60) / 60; if (t >= 24) t -= 24;
  const H = Math.floor(t + 1e-6), m = Math.round((t - H) * 60);
  if (!m && H === 0) return "午前0時（真夜中）"; if (!m && H === 12) return "正午";
  return (H < 12 ? "午前" : "午後") + H % 12 + "時" + (m ? m + "分" : "");
}
const DIRS = ["北", "北東", "東", "南東", "南", "南西", "西", "北西"];
const dirOf = az => DIRS[Math.round((((az % 360) + 360) % 360) / 45) % 8];

/* ---------- 天体の計算（北緯35度） ---------- */
const LAT = 35 * rad;
function eqVec(raH, decD, lstH) { // [東, 北, 上]
  const H = (lstH - raH) * 15 * rad, d = decD * rad;
  return [-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.cos(LAT) - Math.cos(d) * Math.cos(H) * Math.sin(LAT), Math.sin(d) * Math.sin(LAT) + Math.cos(d) * Math.cos(H) * Math.cos(LAT)];
}
const hz = (ra, dec, lst) => { const v = eqVec(ra, dec, lst); return V(v[0], v[2], -v[1]); };      // x東 y上 z南
const azalt = (az, alt, r) => V(Math.sin(az * rad) * Math.cos(alt * rad), Math.sin(alt * rad), -Math.cos(az * rad) * Math.cos(alt * rad)).multiplyScalar(r || 1);
const eqP = (raH, dec, r) => { const a = raH * 15 * rad, d = dec * rad; return V(Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)).multiplyScalar(r || 1); };
const lstOf = (month, t) => 12 + (((month - 1) * 30.44 + 15) - 80) * 0.06571 + t;
const sunLon = month => (((month - 1) * 30.44 + 15) - 80) * .9856;
const STAR = {
  polaris: [2.53, 89.26, 2.0, "北極星"],
  dubhe: [11.06, 61.75, 1.8], merak: [11.03, 56.38, 2.3], phecda: [11.90, 53.69, 2.4], megrez: [12.26, 57.03, 3.3],
  alioth: [12.90, 55.96, 1.8], mizar: [13.40, 54.93, 2.2], alkaid: [13.79, 49.31, 1.9],
  caph: [0.15, 59.15, 2.3], schedar: [0.68, 56.54, 2.2], navi: [0.95, 60.72, 2.2], ruchbah: [1.43, 60.24, 2.7], segin: [1.91, 63.67, 3.4],
  betel: [5.92, 7.41, 0.5, "ベテルギウス"], bella: [5.42, 6.35, 1.6], alnitak: [5.68, -1.94, 1.8], alnilam: [5.60, -1.20, 1.7],
  mintaka: [5.53, -0.30, 2.2], saiph: [5.80, -9.67, 2.1], rigel: [5.24, -8.20, 0.1, "リゲル"],
  sirius: [6.75, -16.72, -1.4, "シリウス"], procyon: [7.66, 5.22, 0.4, "プロキオン"],
  vega: [18.62, 38.78, 0.0, "ベガ（おりひめ星）"], deneb: [20.69, 45.28, 1.3, "デネブ"], altair: [19.85, 8.87, 0.8, "アルタイル（ひこ星）"],
  antares: [16.49, -26.43, 1.0, "アンタレス"], acrab: [16.09, -19.81, 2.6], dschubba: [16.01, -22.62, 2.3], pisco: [15.98, -26.11, 2.9],
  tausco: [16.60, -28.22, 2.8], epssco: [16.84, -34.29, 2.3], musco: [16.86, -38.05, 3.0], zetsco: [16.90, -42.36, 3.6],
  etasco: [17.20, -43.24, 3.3], thesco: [17.62, -43.00, 1.9], iotsco: [17.79, -40.13, 3.0], kapsco: [17.71, -39.03, 2.4], shaula: [17.56, -37.10, 1.6],
  regulus: [10.14, 11.97, 1.4, "レグルス"], etaleo: [10.12, 16.76, 3.5], algieba: [10.33, 19.84, 2.0], adhafera: [10.28, 23.42, 3.4],
  rasalas: [9.88, 26.01, 3.9], epsleo: [9.76, 23.77, 3.0], zosma: [11.24, 20.52, 2.6], denebola: [11.82, 14.57, 2.1], chertan: [11.24, 15.43, 3.3],
  markab: [23.08, 15.21, 2.5], scheat: [23.06, 28.08, 2.4], algenib: [0.22, 15.18, 2.8], alpheratz: [0.14, 29.09, 2.1],
  arcturus: [14.26, 19.18, 0.0, "アークトゥルス"], spica: [13.42, -11.16, 1.0, "スピカ"],
  capella: [5.28, 46.00, 0.1, "カペラ"], aldebaran: [4.60, 16.51, 0.9, "アルデバラン"]
};
const CONS = [
  { name: "北斗七星", key: "dubhe", lines: [["dubhe", "merak"], ["merak", "phecda"], ["phecda", "megrez"], ["megrez", "dubhe"], ["megrez", "alioth"], ["alioth", "mizar"], ["mizar", "alkaid"]] },
  { name: "カシオペヤ座", key: "schedar", lines: [["caph", "schedar"], ["schedar", "navi"], ["navi", "ruchbah"], ["ruchbah", "segin"]] },
  { name: "オリオン座", key: "betel", lines: [["betel", "bella"], ["betel", "alnitak"], ["bella", "mintaka"], ["alnitak", "alnilam"], ["alnilam", "mintaka"], ["alnitak", "saiph"], ["mintaka", "rigel"]] },
  { name: "冬の大三角", key: "sirius", tri: true, lines: [["betel", "sirius"], ["sirius", "procyon"], ["procyon", "betel"]] },
  { name: "夏の大三角", key: "altair", tri: true, lines: [["vega", "deneb"], ["deneb", "altair"], ["altair", "vega"]] },
  { name: "さそり座", key: "antares", lines: [["acrab", "dschubba"], ["dschubba", "pisco"], ["dschubba", "antares"], ["antares", "tausco"], ["tausco", "epssco"], ["epssco", "musco"], ["musco", "zetsco"], ["zetsco", "etasco"], ["etasco", "thesco"], ["thesco", "iotsco"], ["iotsco", "kapsco"], ["kapsco", "shaula"]] },
  { name: "しし座", key: "regulus", lines: [["regulus", "etaleo"], ["etaleo", "algieba"], ["algieba", "adhafera"], ["adhafera", "rasalas"], ["rasalas", "epsleo"], ["algieba", "zosma"], ["zosma", "denebola"], ["denebola", "chertan"], ["chertan", "regulus"]] },
  { name: "ペガスス座", key: "markab", lines: [["markab", "scheat"], ["scheat", "alpheratz"], ["alpheratz", "algenib"], ["algenib", "markab"]] }
];


/* ---------- 画面（3D） ---------- */
let R = null, STAGE = null, SIM = null, dirty = true, lastT = 0, ENV = null;
const kick = () => { dirty = true; };
const TEX = {};
function tex(name, cb) {
  if (!TEX[name]) { TEX[name] = new THREE.TextureLoader().load("img/" + name + ".webp", () => { kick(); }); TEX[name].colorSpace = name === "milky2" ? THREE.NoColorSpace : THREE.SRGBColorSpace; TEX[name].anisotropy = 8; }
  return TEX[name];
}
function initR() {
  if (R) return;
  STAGE = $("stage3d");
  R = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: false });
  R.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.autoClear = false;
  STAGE.prepend(R.domElement);
  const pm = new THREE.PMREMGenerator(R); ENV = pm.fromScene(new THREE.RoomEnvironment(), .04).texture; pm.dispose();
  new ResizeObserver(resize).observe(STAGE);
  pointer(STAGE);
  requestAnimationFrame(loop);
}
let SW = 1, SH = 1;
function resize() { SW = Math.max(1, STAGE.clientWidth); SH = Math.max(1, STAGE.clientHeight); R.setSize(SW, SH, false); kick(); if (SIM && SIM.draw) SIM.draw(0); }
function loop(t) {
  requestAnimationFrame(loop);
  const dt = lastT ? Math.min(.1, (t - lastT) / 1000) : 0; lastT = t;
  if (!SIM || document.hidden) return;
  let go = dirty;
  if (SIM.tick && SIM.tick(dt)) go = true;
  SIM.views.forEach(v => { if (v.cam && v.cam.step && v.cam.step(dt)) go = true; });
  if (!go) return;
  dirty = false; render();
}
const TMP = new THREE.Vector3();
function render() {
  R.setScissorTest(false); R.setClearColor(0, 0); R.clear(); R.setScissorTest(true);
  SIM.views.forEach(v => {
    const [x, y, w, hh] = v.rect(SW, SH);
    if (v.cam.fit) v.cam.fit(w / hh);
    const c = v.camera; c.aspect = w / hh; c.updateProjectionMatrix(); c.updateMatrixWorld();
    R.setViewport(x, SH - y - hh, w, hh); R.setScissor(x, SH - y - hh, w, hh);
    if (v.before) v.before();
    R.clearDepth(); R.render(v.scene, c);
    v.labels.forEach(l => {
      let show = l.on !== false;
      if (show) {
        if (l.pos.isVector3) TMP.copy(l.pos); else l.pos(TMP);
        const up = l.up; TMP.project(c); const X = x + (TMP.x + 1) / 2 * w, Y = y + (1 - TMP.y) / 2 * hh;
        show = TMP.z < 1 && TMP.z > -1 && X > x - 4 && X < x + w + 4 && Y > y + 6 && Y < y + hh - 4;
        if (show) l.el.style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) translate(-50%,-50%)` + (l.dy ? ` translateY(${l.dy}px)` : "") + (l.dx ? ` translateX(${l.dx}px)` : "");
      }
      l.el.style.display = show ? "" : "none";
    });
  });
}
function view(o) {
  o.labels = []; o.rect = o.rect || ((w, hh) => [0, 0, w, hh]);
  o.label = (text, pos, cls, ex) => { const el = h("div", { class: "lb " + (cls || "") }, text); $("labels").append(el); const l = Object.assign({ el, pos }, ex); o.labels.push(l); return l; };
  o.unlabel = l => { l.el.remove(); o.labels.splice(o.labels.indexOf(l), 1); };
  return o;
}
/* まわりを回せるカメラ */
function orbit(camera, o) {
  const c = Object.assign({ th: 0, ph: 50, d: 10, min: 3, max: 30, phMin: 5, phMax: 89, tgt: V(0, 0, 0), need: 1.4 }, o); let g = null, asp = 1;
  c.apply = () => {
    const d = c.d * Math.max(1, c.need / asp), s = Math.cos(c.ph * rad);
    camera.position.set(c.tgt.x + d * s * Math.sin(c.th * rad), c.tgt.y + d * Math.sin(c.ph * rad), c.tgt.z + d * s * Math.cos(c.th * rad)); camera.lookAt(c.tgt); kick();
  };
  c.fit = a => { if (Math.abs(a - asp) > 1e-3) { asp = a; c.apply(); } };
  c.drag = (dx, dy) => { g = null; c.th -= dx * .35; c.ph = clamp(c.ph + dy * .35, c.phMin, c.phMax); c.apply(); };
  c.zoom = k => { g = null; c.d = clamp(c.d * k, c.min, c.max); c.apply(); };
  c.go = to => { g = Object.assign({ th: c.th, ph: c.ph, d: c.d }, to); g.th = c.th + (((g.th - c.th) % 360) + 540) % 360 - 180; };
  c.step = dt => {
    if (!g) return false; const k = 1 - Math.exp(-dt * 6); c.th = lerp(c.th, g.th, k); c.ph = lerp(c.ph, g.ph, k); c.d = lerp(c.d, g.d, k);
    if (Math.abs(c.th - g.th) + Math.abs(c.ph - g.ph) + Math.abs(c.d - g.d) < .02) g = null; c.apply(); return true;
  };
  c.apply(); return c;
}
/* 空を見まわすカメラ */
function lookAround(camera, o) {
  const c = Object.assign({ az: 180, alt: 28, fov: 62 }, o); let g = null, asp = 1;
  c.apply = () => { camera.fov = asp < 1.15 ? Math.min(98, 2 * Math.atan(Math.tan(c.fov / 2 * rad) * 1.15 / asp) / rad) : c.fov; camera.position.set(0, 0, 0); camera.up.set(0, 1, 0); camera.lookAt(azalt(c.az, c.alt)); kick(); if (c.on) c.on(); };
  c.fit = a => { if (Math.abs(a - asp) > 1e-3) { asp = a; c.apply(); } };
  c.drag = (dx, dy) => { g = null; const k = c.fov / SH; c.az = (c.az - dx * k + 360) % 360; c.alt = clamp(c.alt + dy * k, 2, 85); c.apply(); };
  c.zoom = k => { c.fov = clamp(c.fov * k, 22, 85); c.apply(); };
  c.go = to => { g = Object.assign({ az: c.az, alt: c.alt, fov: c.fov }, to); g.az = c.az + (((g.az - c.az) % 360) + 540) % 360 - 180; };
  c.step = dt => { if (!g) return false; const k = 1 - Math.exp(-dt * 6); ["az", "alt", "fov"].forEach(q => { c[q] = lerp(c[q], g[q], k); }); if (Math.abs(c.az - g.az) + Math.abs(c.alt - g.alt) < .05) g = null; c.apply(); return true; };
  c.apply(); return c;
}
const RC = new THREE.Raycaster();
function pick(v, p, objs) {
  const [x, y, w, hh] = v.rect(SW, SH); RC.setFromCamera(new THREE.Vector2((p.x - x) / w * 2 - 1, 1 - (p.y - y) / hh * 2), v.camera);
  return objs ? RC.intersectObjects(objs, true)[0] : RC.ray;
}
function pointer(el) {
  const P = new Map(); let cur = null, own = null, pinch = 0, moved = 0;
  const at = e => { const b = el.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const viewAt = p => SIM && [...SIM.views].reverse().find(v => { const [x, y, w, hh] = v.rect(SW, SH); return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + hh; });
  el.addEventListener("pointerdown", e => {
    if (e.target.closest("button,a,input,.hud-in") || !SIM) return;
    const p = at(e); P.set(e.pointerId, p); try { el.setPointerCapture(e.pointerId); } catch (er) {} moved = 0;
    if (P.size === 1) { cur = viewAt(p); own = SIM.down ? SIM.down(p, cur) : null; }
    else { own = null; const a = [...P.values()]; pinch = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); }
  });
  el.addEventListener("pointermove", e => {
    const o = P.get(e.pointerId); if (!o) return; const p = at(e), dx = p.x - o.x, dy = p.y - o.y; P.set(e.pointerId, p); moved += Math.abs(dx) + Math.abs(dy);
    if (P.size === 2 && cur) { const a = [...P.values()], q = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (pinch && cur.cam.zoom) cur.cam.zoom(pinch / q); pinch = q; }
    else if (own && own.move) own.move(p); else if (cur && cur.cam.drag) cur.cam.drag(dx, dy);
  });
  const up = e => { if (!P.has(e.pointerId)) return; const p = P.get(e.pointerId); P.delete(e.pointerId); if (e.type === "pointerup" && moved < 8 && SIM && SIM.tap && !P.size) SIM.tap(p, cur); if (!P.size) own = cur = null; };
  el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  el.addEventListener("wheel", e => { e.preventDefault(); const v = viewAt(at(e)); if (v && v.cam.zoom) v.cam.zoom(Math.exp(e.deltaY * .001)); }, { passive: false });
}
/* 絵の材料 */
const std = o => new THREE.MeshStandardMaterial(o);
const mesh = (g, m, p, sh) => { const o = new THREE.Mesh(g, m); if (p) o.position.set(...p); if (sh !== 0) { o.castShadow = true; o.receiveShadow = true; } return o; };
const cyl = (r1, r2, hh, seg) => new THREE.CylinderGeometry(r1, r2, hh, seg || 40);
const rbox = (a, b, c, r) => new THREE.RoundedBoxGeometry(a, b, c, 4, r || .05);
function ctex(w, hh, f, o) { const c = document.createElement("canvas"); c.width = w; c.height = hh; f(c.getContext("2d"), w, hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, o); }
function woodTex(a, b, seed) {
  return ctex(1024, 512, (x, w, hh) => {
    const r = rng(seed || 3); x.fillStyle = a; x.fillRect(0, 0, w, hh); x.strokeStyle = b;
    for (let y = -10; y < hh + 10; y += 2 + r() * 4) { x.globalAlpha = .05 + r() * .13; x.lineWidth = .5 + r() * 2; x.beginPath(); const p = r() * 6, m = 1 + r() * 4; for (let i = 0; i <= w; i += 32) { const q = y + m * Math.sin(i / w * 6.283 * 2 + p); i ? x.lineTo(i, q) : x.moveTo(i, q); } x.stroke(); }
    x.globalAlpha = .25; x.fillStyle = b; for (let i = 1; i < 4; i++) x.fillRect(0, hh * i / 4, w, 1.5);
  });
}
const glowTex = () => TEX.glow || (TEX.glow = ctex(128, 128, x => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(.25, "rgba(255,255,255,.45)"); g.addColorStop(.6, "rgba(255,255,255,.1)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }));
const glow = (col, s, op) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: col, transparent: true, opacity: op == null ? 1 : op, blending: THREE.AdditiveBlending, depthWrite: false })); q.scale.set(s, s, 1); return q; };
/* 太い線：pts は 2点ずつ */
function lines(pairs, color, width, o) {
  const g = new THREE.LineSegmentsGeometry(); g.setPositions(pairs.flatMap(p => [p.x, p.y, p.z]));
  const m = new THREE.LineMaterial(Object.assign({ color, linewidth: width, transparent: true }, o)); const l = new THREE.LineSegments2(g, m); l.frustumCulled = false; if (m.dashed) l.computeLineDistances(); return l;
}
const poly = (pts, color, w, o) => lines(pts.slice(1).flatMap((p, i) => [pts[i], p]), color, w, o);
const circlePts = (r, f, n) => Array.from({ length: (n || 128) + 1 }, (_, i) => { const a = i / (n || 128) * Math.PI * 2; return f ? f(a, r) : V(r * Math.cos(a), 0, -r * Math.sin(a)); });
function lab(scene, o) { // 理科室の 明かり
  scene.environment = ENV; scene.environmentIntensity = o && o.env || .55;
  const s = new THREE.DirectionalLight("#fff3df", 2.4); s.position.set(...(o && o.pos || [4, 9, 5])); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.radius = 5; s.shadow.bias = -.0004; s.shadow.normalBias = .02;
  const k = o && o.size || 8, c = s.shadow.camera; c.left = c.bottom = -k; c.right = c.top = k; c.near = .5; c.far = 40; scene.add(s, s.target); return s;
}
const bg = css => { STAGE.style.background = css; };
const LABBG = "radial-gradient(120% 90% at 40% 20%,#fffdf7 0%,#eee7d8 55%,#cfc4ae 100%)", SPACEBG = "radial-gradient(90% 90% at 50% 45%,#141d47 0%,#0a0f2b 55%,#04061a 100%)";
function starShell(scene, r, n, seed) {
  const q = rng(seed), p = [], c = []; for (let i = 0; i < n; i++) { const u = q() * 2 - 1, a = q() * 6.283, s = Math.sqrt(1 - u * u); p.push(r * s * Math.cos(a), r * u, r * s * Math.sin(a)); const b = .25 + Math.pow(q(), 4) * .75; c.push(b, b, b * 1.1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, toneMapped: false })); m.frustumCulled = false; scene.add(m);
}
function earthMesh(r) {
  const e = new THREE.Group(), m = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), std({ map: tex("earthmap"), roughness: .75 })); e.add(m);
  e.add(new THREE.Mesh(new THREE.SphereGeometry(r * 1.13, 48, 32), new THREE.ShaderMaterial({ transparent: true, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "varying vec3 n,v;void main(){float k=pow(clamp(-dot(n,v)*2.1,0.,1.),2.2);gl_FragColor=vec4(.3,.6,1.,1.)*k*.85;}" })));
  e.ball = m; return e;
}
const SIMS = {};
/* ================= 1. 太陽とかげ ================= */
SIMS.sun = {
  name: "太陽とかげの動き", grade: "小3・中3", g: ["小3", "中3"],
  lead: "時こくを動かして、ぼうのかげの 向きと長さを見よう。まわりを 指でぐるっと 回せます。",
  qs: [["かげは どちらがわにできる？", "太陽の反対がわにできます。"], ["朝から夕方まで、かげの向きは どう変わる？", "西 → 北 → 東 と動きます。太陽は 東 → 南 → 西 と動くからです。"], ["かげが いちばん短くなるのは いつ？", "正午ごろ、太陽が南にあって いちばん高いときです。"], ["夏と冬で、正午のかげの長さは どうちがう？", "夏は太陽が高いので 短く、冬は太陽が低いので 長くなります。"]],
  build(ctrl, hud) {
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, .1, 200), RR = 5;
    const cam = orbit(camera, { th: 208, ph: 34, d: 17.5, min: 6, max: 30, phMin: 6, tgt: V(0, 1.1, 0), need: 1.12 }), v = view({ scene, camera, cam });
    // 校庭
    const ground = ctex(2048, 2048, x => {
      const r = rng(5); x.fillStyle = "#dcc493"; x.fillRect(0, 0, 2048, 2048);
      for (let i = 0; i < 30; i++) { const a = r() * 2048, b = r() * 2048, q = 100 + r() * 300, g = x.createRadialGradient(a, b, 0, a, b, q); g.addColorStop(0, r() > .5 ? "rgba(255,240,205,.2)" : "rgba(170,130,70,.07)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 2048, 2048); }
      for (let i = 0; i < 26000; i++) { x.fillStyle = r() > .5 ? "rgba(110,80,40,.16)" : "rgba(255,250,235,.22)"; x.fillRect(r() * 2048, r() * 2048, 2, 2); }
      x.translate(1024, 1024); x.strokeStyle = "rgba(255,255,255,.92)"; x.lineWidth = 13; x.beginPath(); x.arc(0, 0, 840, 0, 7); x.stroke();
      for (let i = 0; i < 36; i++) { const a = i * 10 * rad, L = i % 9 ? 30 : 0; x.lineWidth = 5; if (L) { x.beginPath(); x.moveTo(840 * Math.sin(a), 840 * Math.cos(a)); x.lineTo((840 - L) * Math.sin(a), (840 - L) * Math.cos(a)); x.stroke(); } }
      for (let i = 0; i < 4; i++) { const a = i * 45 * rad; x.globalAlpha = i % 2 ? .3 : .85; x.lineWidth = 6; x.beginPath(); x.moveTo(-840 * Math.sin(a), 840 * Math.cos(a)); x.lineTo(840 * Math.sin(a), -840 * Math.cos(a)); x.stroke(); }
      x.globalAlpha = 1; x.font = "bold 120px 'BIZ UDPGothic',sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
      [["北", 0, -1], ["東", 1, 0], ["南", 0, 1], ["西", -1, 0]].forEach(([s, a, b]) => { x.fillStyle = s === "北" ? "#c4302a" : "#5a3a1c"; x.fillText(s, a * 930, b * 930); });
    });
    const top = mesh(new THREE.CircleGeometry(RR, 96), std({ map: ground, roughness: 1 }), [0, 0, 0]); top.rotation.x = -Math.PI / 2; top.castShadow = false; scene.add(top);
    scene.add(mesh(cyl(RR, RR * .97, .35, 96), std({ color: "#9a6b3d", roughness: 1 }), [0, -.182, 0], 0), mesh(cyl(RR * .97, RR * .55, 1.1, 48), std({ color: "#6f4a2a", roughness: 1, flatShading: true }), [0, -.9, 0], 0));
    const grass = mesh(new THREE.RingGeometry(RR - .06, RR + .5, 96), std({ color: "#7fb356", roughness: 1 }), [0, -.02, 0]); grass.rotation.x = -Math.PI / 2; scene.add(grass, mesh(cyl(RR + .5, RR + .1, .5, 96), std({ color: "#6b9a45", roughness: 1 }), [0, -.28, 0], 0));
    // 木・校舎・子ども
    const q = rng(12), leaf = ["#4f9447", "#68a84f", "#3f7f42"].map(c => std({ color: c, roughness: 1, flatShading: true })), bark = std({ color: "#7b5230", roughness: 1 });
    [24, 72, 92, 118, 134, 226, 244, 312, 336].forEach(a => { const p = azalt(a, 0, RR + .22), s = .5 + q() * .35, t = new THREE.Group(); t.add(mesh(cyl(.05, .07, .5, 8), bark, [0, .22, 0])); [[0, .68, .34], [.17, .5, .24], [-.16, .54, .25]].forEach(([x, y, r], i) => t.add(mesh(new THREE.IcosahedronGeometry(r, 1), leaf[(i + a) % 3], [x, y, .05 * i]))); t.scale.setScalar(s); t.position.copy(p); scene.add(t); });
    { const b = new THREE.Group(), w = std({ color: "#f6efe0", roughness: .9 }), win = std({ color: "#7fb4d6", roughness: .2, metalness: .1 }); b.add(mesh(rbox(1.7, .62, .42, .02), w, [0, .31, 0]), mesh(rbox(.42, .95, .44, .02), w, [0, .47, 0]), mesh(rbox(1.76, .06, .48, .02), std({ color: "#c0614a" }), [0, .64, 0]), mesh(cyl(.09, .09, .02, 24), std({ color: "#fff" }), [0, .8, .225])); b.children[3].rotation.x = Math.PI / 2; for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) b.add(mesh(new THREE.PlaneGeometry(.13, .14), win, [(i < 3 ? -.72 : .3) + (i % 3) * .2, .18 + j * .24, .212], 0)); b.position.copy(azalt(48, 0, RR + .02)); b.position.y = 0; b.rotation.y = -48 * rad; b.scale.setScalar(.9); scene.add(b); }
    const pole = new THREE.Group(); { const m = [std({ color: "#f8f8f4", roughness: .5 }), std({ color: "#d8402f", roughness: .5 })]; for (let i = 0; i < 5; i++) pole.add(mesh(cyl(.045, .045, .2, 24), m[(i + 1) % 2], [0, .1 + i * .2, 0])); pole.add(mesh(cyl(.13, .16, .05, 32), std({ color: "#777", metalness: .6, roughness: .4 }), [0, .025, 0])); } scene.add(pole);
    // 光
    const sun = new THREE.DirectionalLight("#fff", 3); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 2; sun.shadow.bias = -.0005; sun.shadow.normalBias = .015; { const c = sun.shadow.camera; c.left = c.bottom = -6; c.right = c.top = 6; c.near = 1; c.far = 40; } const hemi = new THREE.HemisphereLight("#bfe0ff", "#c9a877", 1.1); scene.add(sun, sun.target, hemi);
    // 天球と太陽
    const dome = new THREE.Group(); scene.add(dome);
    dome.add(new THREE.Mesh(new THREE.SphereGeometry(RR, 64, 32, 0, 6.2832, 0, Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: "varying vec3 n,v;void main(){n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}", fragmentShader: "varying vec3 n,v;void main(){float f=pow(1.-abs(dot(n,v)),3.);gl_FragColor=vec4(1.,1.,1.,.04+f*.45);}" })));
    dome.add(poly(circlePts(RR).slice(0, 65).map(p => V(p.x, -p.z, 0)), "#ffffff", 1.3, { opacity: .5 }), poly(circlePts(RR).slice(0, 65).map(p => V(0, -p.z, p.x)), "#ffffff", 1.3, { opacity: .5 }));
    const ball = new THREE.Group(); ball.add(new THREE.Mesh(new THREE.SphereGeometry(.24, 32, 24), new THREE.MeshBasicMaterial({ color: "#fff2b0", toneMapped: false })), glow("#ffc24a", 2.6, .85)); scene.add(ball);
    const ray = lines([V(0, 0, 0), V(0, 1, 0)], "#ffcf4a", 2.5, { dashed: true, dashSize: .16, gapSize: .12, opacity: .9 }); scene.add(ray);
    const paths = new THREE.Group(), marks = new THREE.Group(); scene.add(paths, marks); let pl = [], ml = [];
    v.label("ぼう 1m", V(0, 1.16, 0), "dk");
    let t = 9, season = 0, cmp = false, play = false, nums = true;
    const DEC = [0, 23.4, -23.4], COL = ["#ffffff", "#ff6f4d", "#4fa3ff"], NM = ["春・秋", "夏", "冬"];
    const pos = (x, s) => hz(12, DEC[s], 24 + x);
    const tip = p => V(-p.x / p.y, 0, -p.z / p.y);
    function draw0() {
      paths.clear(); pl.forEach(v.unlabel); pl = [];
      (cmp ? [0, 1, 2] : [season]).forEach(s => {
        const a = []; for (let x = 4; x <= 20; x += .1) { const p = pos(x, s); if (p.y > 0) a.push(p.multiplyScalar(RR)); }
        paths.add(poly(a, COL[s], s === season ? 3.5 : 2.2, { opacity: s === season ? .95 : .7 }));
        [6, 9, 12, 15, 18].forEach(x => { const p = pos(x, s); if (p.y < .02) return; paths.add(mesh(new THREE.SphereGeometry(.06, 16, 12), new THREE.MeshBasicMaterial({ color: COL[s], toneMapped: false }), p.clone().multiplyScalar(RR).toArray(), 0)); if (s === season) pl.push(v.label(x + "時", p.multiplyScalar(RR * 1.06), "sm")); });
        if (cmp) pl.push(v.label(NM[s], pos(13.4, s).multiplyScalar(RR * 1.07), "c" + s));
      });
    }
    function draw() {
      const p = pos(t, season), alt = Math.asin(p.y) / rad, d = smooth(-3, 22, alt), up = alt > 0;
      ball.position.copy(p).multiplyScalar(RR); ball.visible = alt > -1; sun.position.copy(p).multiplyScalar(18); sun.intensity = up ? 3.2 * smooth(0, 12, alt) + .4 : 0; sun.color.set("#ff9a4f").lerp(new THREE.Color("#fff6e6"), smooth(0, 28, alt));
      hemi.intensity = lerp(.7, 1.2, d); hemi.color.set("#5a6cc0").lerp(new THREE.Color("#cfe8ff"), d);
      const L = 1 / Math.max(p.y, .001) * Math.hypot(p.x, p.z), az = (Math.atan2(p.x, -p.z) / rad + 360) % 360;
      ray.visible = up; if (up) { const e = tip(p), k = Math.min(1, 4.9 / L); e.multiplyScalar(k); ray.geometry.setPositions([...ball.position.toArray(), e.x, .01, e.z]); ray.computeLineDistances(); }
      const c = (a, b) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), d).getHexString();
      bg(`linear-gradient(180deg,${c("#1b2558", "#4a9fe6")} 0%,${c("#5b5590", "#9fd3f6")} 55%,${c("#e58a5c", "#e8f6fd")} 100%)`);
      tv.textContent = fmtClock(t); sl.value = t;
      hud.innerHTML = ""; put(hud, h("b", {}, fmtClock(t)), up ? h("span", {}, `太陽：${dirOf(az)}`) : null, h("span", {}, up ? `かげ：${dirOf(az + 180)}` : "太陽が出ていません"), up && nums ? h("span", {}, `かげの長さ ${L > 9.9 ? "10m以上" : L.toFixed(1) + "m"}`) : null, up && nums ? h("span", {}, `太陽の高さ ${Math.round(alt)}°`) : null);
      kick();
    }
    function mark() { const p = pos(t, season); if (p.y < .08) return; const e = tip(p), L = e.length(); if (L > 4.6) e.multiplyScalar(4.6 / L); const f = new THREE.Group(); f.add(mesh(cyl(.012, .012, .42, 8), std({ color: "#444" }), [0, .21, 0])); const fl = mesh(new THREE.PlaneGeometry(.22, .14), std({ color: ["#e8b500", "#e0452f", "#2f7fe0"][season], side: 2 }), [.11, .35, 0]); f.add(fl); f.position.copy(e); marks.add(f); ml.push(v.label(fmtClock(t).replace("（真夜中）", ""), V(e.x, .62, e.z), "sm")); kick(); }
    const tv = h("span", { class: "cg-v" }), sl = slider(4.5, 19.5, .25, t, x => { stop(); t = x; draw(); }, "時こく"), pb = player(on => { play = on; if (on && t >= 19.4) t = 4.5; }), stop = () => { play = false; pb.off(); };
    const gt = group("時こく", sl, pb); gt.head.append(tv);
    ctrl.append(gt, group("きせつ", chips([[0, "春・秋"], [1, "夏"], [2, "冬"]], 0, x => { season = x; draw0(); draw(); }), check("3つの季節の 道すじを くらべる", false, x => { cmp = x; draw0(); kick(); })),
      group("かげの記録", h("div", { class: "row" }, btn("🚩 旗を立てる", mark), btn("旗をけす", () => { marks.clear(); ml.forEach(v.unlabel); ml = []; kick(); }))),
      group("見る場所", h("div", { class: "row" }, btn("ななめ", () => cam.go({ th: 208, ph: 34, d: 17.5 })), btn("真上", () => cam.go({ th: 0, ph: 89, d: 17 })), btn("南を向く", () => cam.go({ th: 180, ph: 9, d: 14 })))),
      group("見せる", check("とうめいな半球", true, x => { dome.visible = x; kick(); }), check("長さ・高さの数字", true, x => { nums = x; draw(); })), h("p", { class: "note" }, "北緯35度（近畿地方くらい）の計算です。"));
    draw0(); draw();
    return { views: [v], draw, tick(dt) { if (!play) return false; t += dt * 1.3; if (t >= 19.5) { t = 19.5; stop(); } draw(); return true; } };
  }
};

/* ================= 2. 月の満ち欠け ================= */
SIMS.moon = {
  name: "月の満ち欠け", grade: "小4・小6・中3", g: ["小4", "小6", "中3"],
  lead: "宇宙にうかぶ月を 指で動かすと、地球から見た月の形が いっしょに変わります。",
  qs: [["夕方、南の空に見える月は どんな形？", "右がわが光る半月（上弦の月）です。"], ["満月のとき、太陽・地球・月は どんなならび？", "太陽 ― 地球 ― 月 の順に、ほぼ一直線にならびます。月は太陽の反対がわにあります。"], ["月の光っているがわには、何がある？", "太陽があります。月は自分では光らず、太陽の光をはね返して光っています。"], ["新月が見えないのは なぜ？", "月が太陽と同じ方向にあり、光っている面が地球からほとんど見えないからです。"]],
  build(ctrl, hud) {
    const scene = new THREE.Scene(), RR = 5; bg(SPACEBG); starShell(scene, 90, 1500, 7);
    const c1 = new THREE.PerspectiveCamera(36, 1, .1, 300), c2 = new THREE.PerspectiveCamera(17, 1, .01, 300);
    const wide = () => SW > SH * 1.4, cut = () => wide() ? Math.round(SW * .58) : Math.round(SH * .5);
    const cam = orbit(c1, { th: 0, ph: 58, d: 17, min: 9, max: 34, need: 2.05, tgt: V(2.4, 0, 0), phMin: -5 });
    const v1 = view({ scene, camera: c1, cam, rect: (w, hh) => wide() ? [0, 0, cut(), hh] : [0, 0, w, cut()] });
    const v2 = view({ scene, camera: c2, cam: { fit: a => { c2.fov = a < 1 ? 2 * Math.atan(Math.tan(8.5 * rad) / a) / rad : 17; } }, rect: (w, hh) => wide() ? [cut() + 3, 0, w - cut() - 3, hh - 46] : [0, cut() + 3, w, hh - cut() - 3 - 46], before() { ring.visible = tag.visible = false; earth.visible = false; person.visible = false; } });
    v1.before = () => { ring.visible = tag.visible = true; earth.visible = true; person.visible = true; };
    const sun = new THREE.DirectionalLight("#fff4e0", 7.5); sun.position.set(50, 0, 0); scene.add(sun, sun.target, new THREE.AmbientLight("#7f95d8", .11));
    const sb = new THREE.Group(); sb.position.set(11.5, 0, 0); sb.add(new THREE.Mesh(new THREE.SphereGeometry(1.5, 48, 32), new THREE.MeshBasicMaterial({ color: "#fff0b4", toneMapped: false })), glow("#ffb23e", 9, .9), glow("#ff8a2a", 17, .35)); scene.add(sb);
    const earth = earthMesh(1); scene.add(earth);
    const mm = new THREE.ShaderMaterial({ toneMapped: false, uniforms: { t: { value: tex("moonmap") } }, vertexShader: "varying vec2 u;varying vec3 n;void main(){u=uv;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `uniform sampler2D t;varying vec2 u;varying vec3 n;void main(){vec3 N=normalize(n),E=normalize(cross(vec3(0.,1.,0.),N)),U=cross(N,E),c=texture2D(t,u).rgb;float d=1./1024.;float a=texture2D(t,u+vec2(d,0.)).g-texture2D(t,u-vec2(d,0.)).g,b=texture2D(t,u+vec2(0.,d*2.)).g-texture2D(t,u-vec2(0.,d*2.)).g;vec3 M=normalize(N-1.1*(a*E+b*U));float f=N.x,g=mix(M.x,f,smoothstep(.1,.7,f)*.6);float I=pow(max(g,0.),.42)*smoothstep(-.03,.06,f);gl_FragColor=vec4(c*I*vec3(1.75,1.68,1.5)+c*vec3(.022,.03,.05)+vec3(.0012,.0018,.005),1.);
#include <colorspace_fragment>
}` }), moon = new THREE.Mesh(new THREE.SphereGeometry(.62, 96, 64), mm); scene.add(moon);
    const ring = poly(circlePts(RR), "#8fa6ff", 2, { opacity: .55, dashed: true, dashSize: .25, gapSize: .18 }); scene.add(ring);
    const tag = new THREE.Group(); scene.add(tag);
    const arr = new THREE.Group(); for (let i = -2; i <= 2; i++) if (i) { const a = new THREE.ArrowHelper(V(-1, 0, 0), V(9.3, 0, i * 1.15), 1.5, "#ffd34d", .42, .26); arr.add(a); } scene.add(arr); tag.add(arr);
    let sight = lines([V(0, 0, 0), V(1, 0, 0)], "#ffffff", 1.6, { opacity: .55, dashed: true, dashSize: .14, gapSize: .12 }); tag.add(sight);
    const mv = poly(Array.from({ length: 16 }, (_, i) => { const a = (125 + i * 2.2) * rad; return V((RR + .8) * Math.cos(a), 0, -(RR + .8) * Math.sin(a)); }), "#8fa6ff", 3); tag.add(mv); { const a = 158 * rad, co = new THREE.Mesh(new THREE.ConeGeometry(.17, .42, 20), new THREE.MeshBasicMaterial({ color: "#8fa6ff" })); co.position.set((RR + .8) * Math.cos(a), 0, -(RR + .8) * Math.sin(a)); co.quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.sin(a), 0, -Math.cos(a))); tag.add(co); }
    // 見ている人（日本の 位置の 赤道よりに 立てる）
    const person = new THREE.Group(); { const g = new THREE.Group(); g.add(mesh(new THREE.CapsuleGeometry(.09, .16, 6, 16), new THREE.MeshBasicMaterial({ color: "#ff5a4a" }), [0, .17, 0], 0), mesh(new THREE.SphereGeometry(.09, 20, 16), new THREE.MeshBasicMaterial({ color: "#ffe0c0" }), [0, .42, 0], 0)); g.position.set(.82, .57, 0); g.quaternion.setFromUnitVectors(V(0, 1, 0), V(.82, .57, 0).normalize()); person.add(g); } scene.add(person);
    v1.label("太陽", V(11.5, 0, 0), "dk"); v1.label("月の動く向き", V((RR + 1.2) * Math.cos(140 * rad), 0, -(RR + 1.2) * Math.sin(140 * rad)), "sm", { dx: -46, dy: -12 });
    const ml = v1.label("月", o => o.copy(moon.position), "", { dy: -38 }); const pl = v1.label("見ている人", o => { const a = (T - 12) * 15 * rad; o.set(1.35 * Math.cos(a), .9, -1.35 * Math.sin(a)); }, "red", { dy: -8 });
    const h1 = h("div", { class: "cap" }, "宇宙から見た図"), h2 = h("div", { class: "cap" }, "地球から見た月（南の空）"), big = h("div", { class: "bigname" }); const sp = h("div", { class: "split" }); $("labels").append(h1, h2, big, sp);
    let e = 90, T = 18, hide = false, play = false;
    const nameOf = x => x < 10 || x > 350 ? "新月" : x < 65 ? "三日月のころ" : x < 80 ? "半月の少し前" : x < 100 ? "上弦の月（半月）" : x < 168 ? "満月の少し前" : x <= 192 ? "満月" : x < 260 ? "満月をすぎた月" : x < 280 ? "下弦の月（半月）" : "明け方の細い月";
    function draw() {
      const a = e * rad; moon.position.set(RR * Math.cos(a), 0, -RR * Math.sin(a)); moon.rotation.y = a + Math.PI;
      const u = moon.position.clone().normalize(); sight.geometry.setPositions([...u.clone().multiplyScalar(1.15).toArray(), ...u.clone().multiplyScalar(RR - .75).toArray()]); sight.computeLineDistances();
      const pa = (T - 12) * 15 * rad; person.rotation.y = pa; earth.ball.rotation.y = pa - 135 * rad;
      c2.position.copy(u).multiplyScalar(.2); c2.lookAt(moon.position);
      const x = cut(), w = wide(); h2.style.left = (w ? x + 3 : 0) + "px"; h2.style.top = (w ? 0 : x + 3) + "px"; big.style.left = (w ? x + (SW - x) / 2 : SW * .16) + "px"; big.classList.toggle("side", !w); sp.style.cssText = w ? `left:${x}px;top:0;bottom:0;width:3px` : `top:${x}px;left:0;right:0;height:3px`;
      big.textContent = hide ? "？" : nameOf(e);
      const tr = 12 + e / 15, ha = ((T - tr) % 24 + 36) % 24 - 12, no = e < 10 || e > 350, d = no ? "太陽と同じ方向で 見えない" : Math.abs(ha) > 6.1 ? "見えない（地平線の下）" : Math.abs(ha) < 1.5 ? "南の空" : ha < -4 ? "東の空" : ha < 0 ? "南東の空" : ha > 4 ? "西の空" : "南西の空";
      hud.innerHTML = ""; if (!hide) put(hud, h("b", {}, `新月から 約${Math.round(e / 360 * 29.5)}日`), h("span", {}, `${fmtClock(T)}：${d}`), no ? null : h("span", {}, `南中 ${fmtClock(tr)}ごろ`));
      sl.value = Math.round(e); kick();
    }
    const sl = slider(0, 359, 1, e, x => { stop(); e = x; draw(); }, "月の位置"), pb = player(on => { play = on; }), stop = () => { play = false; pb.off(); };
    ctrl.append(group("月の位置", sl, h("div", { class: "row" }, ...[["新月", 0], ["上弦", 90], ["満月", 180], ["下弦", 270]].map(([l, x]) => btn(l, () => { stop(); e = x; draw(); }))), h("div", { class: "row", style: "margin-top:8px" }, pb)),
      group("見ている人の 時こく", chips([[18, "夕方6時"], [24, "真夜中"], [30, "明け方6時"], [36, "正午"]], T, x => { T = x; draw(); })),
      group("予想するとき", check("名前と時こくを かくす", false, x => { hide = x; draw(); })),
      group("見る場所", h("div", { class: "row" }, btn("ななめ", () => cam.go({ th: 0, ph: 58, d: 17 })), btn("真上（北極の上）", () => cam.go({ th: 0, ph: 89, d: 17 })), btn("横から", () => cam.go({ th: 0, ph: 8, d: 17 })))),
      h("p", { class: "note" }, "赤い人が 見ている場所です。地球の回転で、夕方・真夜中・明け方の 場所にうつります。大きさや きょりは、本当とは ちがいます（本当の月は ずっと遠くにあります）。"));
    draw();
    return {
      views: [v1, v2], draw, tick(dt) { if (!play) return false; e = (e + dt * 22) % 360; draw(); return true; },
      down(p, vv) { if (vv !== v1) return null; const q = pick(v1, p, [moon]), scr = moon.position.clone().project(c1), [x, y, w, hh] = v1.rect(SW, SH), D = Math.hypot(x + (scr.x + 1) / 2 * w - p.x, y + (1 - scr.y) / 2 * hh - p.y); if (!q && D > 44) return null; stop(); const pl0 = new THREE.Plane(V(0, 1, 0), 0), o = V(0, 0, 0); return { move(p2) { if (pick(v1, p2).intersectPlane(pl0, o)) { e = (Math.atan2(-o.z, o.x) / rad + 360) % 360; const n = Math.round(e / 45) * 45; if (Math.abs(e - n) < 2.5) e = n % 360; draw(); } } }; }
    };
  }
};

/* ================= 星空（1日・1年で使う） ================= */
function makeSky(rect) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(60, 1, .1, 500), cam = lookAround(camera), v = view({ scene, camera, cam, rect });
  const U = { sun: { value: V(0, -1, 0) }, tw: { value: 0 }, span: { value: 0 }, px: { value: 1 }, mw: { value: tex("milky2") } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: U, toneMapped: false,
    vertexShader: "varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;uniform vec3 sun;uniform float tw;float hs(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}void main(){vec3 n=normalize(d);float h=clamp(n.y,0.,1.);vec3 a=mix(vec3(.012,.022,.075),vec3(.07,.13,.32),tw),b=mix(vec3(.05,.085,.2),vec3(.33,.38,.6),tw);vec3 c=mix(b,a,pow(h,.55));vec3 s=normalize(vec3(sun.x,0.,sun.z));float g=max(dot(normalize(vec3(n.x,n.y*2.2,n.z)),s),0.);c+=tw*(vec3(1.,.45,.16)*pow(g,5.)*exp(-h*4.5)*.95+vec3(.6,.2,.25)*pow(g,2.)*exp(-h*2.5)*.35);c+=(hs(gl_FragCoord.xy)-.5)/255.*1.5;gl_FragColor=vec4(c,1.);}` })); sky.renderOrder = -10; scene.add(sky);
  const G = new THREE.Group(); G.matrixAutoUpdate = false; scene.add(G);
  // 天の川
  const mw = new THREE.Mesh(new THREE.SphereGeometry(190, 96, 64), new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: U, toneMapped: false,
    vertexShader: "varying vec3 d;varying float up;void main(){d=position;up=normalize((modelMatrix*vec4(position,1.)).xyz).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 d;varying float up;uniform sampler2D mw;uniform float tw;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 q=normalize(d);vec2 uv=vec2(fract(atan(q.y,q.x)/6.28318+1.),asin(clamp(q.z,-1.,1.))/3.14159+.5);float m=pow(textureLod(mw,uv,0.).r,.9);float f=n(q*9.)*.5+n(q*22.)*.3+n(q*55.)*.2;m=m*(.35+1.25*f)+pow(m,2.)*.35*n(q*120.);gl_FragColor=vec4(mix(vec3(.55,.62,.95),vec3(1.,.86,.72),clamp(m*1.2,0.,1.)),1.)*m*.85*(1.-tw)*smoothstep(-.02,.35,up);}` })); mw.renderOrder = -9; mw.frustumCulled = false; G.add(mw);
  // 星
  const C = window.STARCAT || [], P = [], K = [], M = [], bv = b => b < 0 ? [.66, .78, 1] : b < .3 ? [.82, .88, 1] : b < .7 ? [1, .98, .93] : b < 1.2 ? [1, .86, .66] : [1, .7, .45];
  for (let i = 0; i < C.length; i += 4) { P.push(...eqP(C[i] / 150, C[i + 1] / 10, 180).toArray()); K.push(...bv(C[i + 3] / 10)); M.push(C[i + 2] / 10); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("col", new THREE.Float32BufferAttribute(K, 3)); g.setAttribute("mag", new THREE.Float32BufferAttribute(M, 1));
  const pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: U, toneMapped: false,
    vertexShader: "attribute vec3 col;attribute float mag;varying vec3 c;varying float a,b;uniform float px,tw;void main(){vec4 w=modelMatrix*vec4(position,1.);float up=normalize(w.xyz).y;a=clamp(up*4.+.35,0.,1.)*(1.-tw*(mag>2.5?.9:.3))*clamp(1.35-mag*.16,.25,1.);c=col;b=step(mag,2.6);gl_PointSize=px*(mag<2.6?(27.-mag*5.4):max(2.1,5.6-mag*.6));gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: "varying vec3 c;varying float a,b;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;float k=b>.5?exp(-r*r*38.)*1.5+exp(-r*4.)*.55*(1.-r):smoothstep(1.,.2,r);gl_FragColor=vec4(mix(c,vec3(1.),b*exp(-r*r*50.)*.7)*k*a,1.);}" })); pts.frustumCulled = false; pts.renderOrder = -8; G.add(pts);
  // 星の通り道
  const TP = [], TK = [], TC = [], N = 48;
  for (let i = 0; i < C.length; i += 4) { if (C[i + 2] > 34) continue; const c = bv(C[i + 3] / 10), f = clamp(1.1 - C[i + 2] / 45, .25, 1); for (let j = 0; j < N; j++) [j, j + 1].forEach(k => { TP.push(C[i] / 10 * rad, C[i + 1] / 10 * rad, 0); TK.push(k / N); TC.push(c[0] * f, c[1] * f, c[2] * f); }); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute("position", new THREE.Float32BufferAttribute(TP, 3)); tg.setAttribute("k", new THREE.Float32BufferAttribute(TK, 1)); tg.setAttribute("col", new THREE.Float32BufferAttribute(TC, 3));
  const trail = new THREE.LineSegments(tg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: U, toneMapped: false, vertexShader: "attribute float k;attribute vec3 col;varying vec3 c;uniform float span;void main(){float a=position.x+k*span,d=position.y;c=col*(1.-k*.45);gl_Position=projectionMatrix*modelViewMatrix*vec4(180.*vec3(cos(d)*cos(a),cos(d)*sin(a),sin(d)),1.);}", fragmentShader: "varying vec3 c;void main(){gl_FragColor=vec4(c*1.25,1.);}" })); trail.frustumCulled = false; trail.renderOrder = -7; trail.visible = false; G.add(trail);
  // 星座
  const conG = new THREE.Group(), ghost = new THREE.Group(); G.add(conG); scene.add(ghost);
  const conPairs = c => c.lines.flatMap(([a, b]) => [eqP(STAR[a][0], STAR[a][1], 175), eqP(STAR[b][0], STAR[b][1], 175)]);
  CONS.forEach(c => { const l = lines(conPairs(c), c.tri ? "#ffc861" : "#8fb4ff", c.tri ? 1.6 : 2, Object.assign({ opacity: .85, depthTest: false, depthWrite: false, toneMapped: false }, c.tri ? { dashed: true, dashSize: 3, gapSize: 2.5 } : {})); l.renderOrder = -6; conG.add(l); });
  const lb = [], up = p => p.y > .015;
  CONS.forEach(c => { const q = V(0, 0, 0), ks = [...new Set(c.lines.flat())]; ks.forEach(k => q.add(eqP(STAR[k][0], STAR[k][1]))); q.normalize(); lb.push(Object.assign(v.label(c.name, V(0, 0, 0), c.tri ? "tri" : "con", { dy: c.tri ? 0 : 30 }), { p0: q, kind: "con" })); });
  Object.values(STAR).forEach(s => { if (s[3]) lb.push(Object.assign(v.label(s[3], V(0, 0, 0), "st", { dy: -15 }), { p0: eqP(s[0], s[1]), kind: "st" })); });
  // 地面
  const strip = (f, col, r) => { const p = [], ix = []; for (let i = 0; i <= 720; i++) { const a = i / 2; p.push(...azalt(a, f(a), r).toArray(), ...azalt(a, -80, r).toArray()); if (i) { const k = i * 2; ix.push(k - 2, k - 1, k, k, k - 1, k + 1); } } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); const m = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: col, side: 2, depthTest: false, depthWrite: false, toneMapped: false })); m.frustumCulled = false; scene.add(m); return m; };
  const hA = a => { const z = a * rad; return 4.2 + 1.8 * Math.sin(z * 3 + 1) + 1.3 * Math.sin(z * 7 + .4) + .5 * Math.sin(z * 19) + .2 * Math.sin(z * 53); }, hB = a => { const z = a * rad; return 1.9 + .8 * Math.sin(z * 5 + 2.2) + .5 * Math.sin(z * 11) + .25 * Math.abs(Math.sin(z * 90)) + .2 * Math.abs(Math.sin(z * 151 + 1)); };
  const s1 = strip(hA, "#101a38", 150), s2 = strip(hB, "#0a1322", 140), s3 = strip(a => -.6 + .15 * Math.sin(a * rad * 9), "#060c12", 130); [s1, s2, s3].forEach((s, i) => { s.renderOrder = -5 + i; });
  { const r = rng(77), p = [], c = []; for (let a = 2; a < 360; a += 1.2 + r() * 5) { p.push(...azalt(a, .2 + r() * 1.1, 120).toArray()); const k = .5 + r() * .5; c.push(k, k * .78, k * .42); } const q = new THREE.BufferGeometry(); q.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); q.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Points(q, new THREE.PointsMaterial({ size: 3, sizeAttenuation: false, vertexColors: true, depthTest: false, toneMapped: false })); m.renderOrder = -1; m.frustumCulled = false; scene.add(m); }
  DIRS.forEach((d, i) => v.label(d, azalt(i * 45, -3.2, 100), i % 2 ? "dir2" : "dir"));
  const basis = (m, lst) => m.makeBasis(hz(0, 0, lst), hz(6, 0, lst), hz(0, 90, lst));
  const S = { v, cam, trail, conG, ghost, names: true, cons: true,
    set(month, t, span) {
      const lst = lstOf(month, t); basis(G.matrix, lst); G.matrixWorldNeedsUpdate = true; U.px.value = R.getPixelRatio();
      const L = sunLon(month) * rad, sp = hz(Math.atan2(Math.sin(L) * Math.cos(23.4 * rad), Math.cos(L)) / rad / 15, Math.asin(Math.sin(L) * Math.sin(23.4 * rad)) / rad, lst); U.sun.value.copy(sp); U.tw.value = clamp((Math.asin(sp.y) / rad + 16) / 16, 0, 1) * .85; U.span.value = (span || 0) * 15 * rad;
      s1.material.color.set("#101a38").lerp(new THREE.Color("#3a3f6e"), U.tw.value);
      lb.forEach(l => { l.pos.copy(l.p0).applyMatrix4(G.matrix); l.on = up(l.pos) && (l.kind === "st" ? S.names : S.cons); l.pos.multiplyScalar(100); }); conG.visible = S.cons; kick();
    },
    ghosts(c, list) { // list: [{lst, label}]
      ghost.clear(); (S.gl || []).forEach(v.unlabel); S.gl = []; if (!c) return;
      list.forEach(o => { const l = lines(conPairs(c), "#c3d4ff", 1.4, { opacity: .45, depthTest: false, depthWrite: false, toneMapped: false }); l.matrixAutoUpdate = false; basis(l.matrix, o.lst); l.renderOrder = -6; ghost.add(l); const s = STAR[c.key], p = hz(s[0], s[1], o.lst); if (up(p)) S.gl.push(v.label(o.label, p.multiplyScalar(100), "gh", { dy: 14 })); });
    },
    at(c, month, t) { const q = V(0, 0, 0); c.lines.flat().forEach(k => q.add(hz(STAR[k][0], STAR[k][1], lstOf(month, t)))); q.normalize(); return { az: (Math.atan2(q.x, -q.z) / rad + 360) % 360, alt: Math.asin(q.y) / rad }; }
  };
  return S;
}

/* ================= 3. 星の1日の動き ================= */
SIMS.star = {
  name: "星の1日の動き", grade: "小4・中3", g: ["小4", "中3"],
  lead: "空を 指でなぞると 見まわせます。時こくを進めて、星の動きを 見よう。",
  qs: [["東の空の星は、時間がたつと どう動く？", "右ななめ上（南の高いほう）へ のぼっていきます。"], ["南の空の星は？", "東から西へ、左から右へ 動きます。"], ["北の空の星は？", "北極星を中心に、時計のはりと反対まわりに 回ります。1時間に約15°です。"], ["時間がたつと、星のならび方は かわる？", "かわりません。ならび方はそのままで、位置だけが かわります。"]],
  build(ctrl, hud) {
    bg("#050818"); const S = makeSky(); let t = 19, month = 1, play = false, ghost = false, con = CONS.find(c => c.name === "オリオン座");
    S.cam.az = 125; S.cam.alt = 30; S.cam.apply();
    const M = { "オリオン座": 1, "北斗七星": 4, "カシオペヤ座": 10, "夏の大三角": 8, "さそり座": 7 };
    function draw() {
      S.set(month, t, t - 18); if (ghost) { const n = Math.floor(t - 18 + 1e-6), a = []; for (let i = 0; i <= n; i++) if (18 + i < t - .01) a.push({ lst: lstOf(month, 18 + i), label: fmtClock(18 + i).replace("（真夜中）", "") }); if (S.key !== month + con.name + n + (t % 1 < .01)) { S.key = month + con.name + n + (t % 1 < .01); S.ghosts(con, a); } } else if (S.key) { S.key = ""; S.ghosts(null); }
      tv.textContent = fmtClock(t); sl.value = t; head();
    }
    function head() { hud.innerHTML = ""; put(hud, h("b", {}, `${month}月15日 ${fmtClock(t)}`), h("span", {}, `${dirOf(S.cam.az)}の空`)); }
    S.cam.on = () => { if (S.last !== dirOf(S.cam.az)) { S.last = dirOf(S.cam.az); head(); } };
    const tv = h("span", { class: "cg-v" }), sl = slider(18, 30, 1 / 12, t, x => { stop(); t = x; draw(); }, "時こく"), pb = player(on => { play = on; if (on && t >= 29.95) t = 18; }), stop = () => { play = false; pb.off(); };
    const gt = group("時こく", sl, pb); gt.head.append(tv);
    const mc = chips([[1, "1月"], [4, "4月"], [7, "7月"], [8, "8月"], [10, "10月"]], month, x => { month = x; S.key = ""; draw(); });
    ctrl.append(gt, group("見る方角", h("div", { class: "row" }, ...[["東", 90, 25], ["南", 180, 26], ["西", 270, 25], ["北", 0, 30]].map(([l, az, alt]) => btn(l, () => S.cam.go({ az, alt, fov: 62 }))))),
      group("星座をえらんで 見る", h("div", { class: "row" }, ...Object.keys(M).map(n => btn(n, () => { con = CONS.find(c => c.name === n); month = M[n]; mc.set(month); S.key = ""; stop(); t = 21; draw(); const q = S.at(con, month, t); S.cam.go({ az: q.az, alt: clamp(q.alt, 15, 60), fov: 58 }); })))),
      group("動いたあとを のこす", check("星の通り道（長い時間とった写真）", false, x => { S.trail.visible = x; draw(); }), check("えらんだ星座の 1時間ごとの位置", false, x => { ghost = x; S.key = ""; draw(); if (!x) S.ghosts(null); })),
      group("月（きせつ）", mc), group("見せる", check("星座の線と名前", true, x => { S.cons = x; draw(); }), check("星の名前", true, x => { S.names = x; draw(); })),
      h("p", { class: "note" }, "北緯35度で見た空です。約2900この星を、本当の位置・明るさ・色で かいています。月と惑星は 出てきません。"));
    draw(); return { views: [S.v], draw: () => S.set(month, t, t - 18), tick(dt) { if (!play) return false; t += dt * .7; if (t >= 30) { t = 30; stop(); } draw(); return true; } };
  }
};

/* ================= 4. 季節と星座 ================= */
SIMS.year = {
  name: "季節と星座（1年の動き）", grade: "中3", g: ["中3"],
  lead: "地球を 指で動かして 公転させると、見える星座が 変わります。",
  qs: [["同じ時こくに見ると、星は 1か月で どれくらい動く？", "東から西へ 約30° 動きます（1年で1回り）。"], ["冬の真夜中に、南の空に見える星座は？", "オリオン座です。夏の真夜中は さそり座が見えます。"], ["季節によって見える星座が かわるのは なぜ？", "地球が太陽のまわりを1年で1回 公転していて、夜に向く方向が かわるからです。"]],
  build(ctrl, hud) {
    bg(SPACEBG); const wide = () => SW > SH * 1.4, cut = () => wide() ? Math.round(SW * .5) : Math.round(SH * .5);
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, 1, .1, 300), OR = 6.6, CR = 12.5, eps = 23.4 * rad; starShell(scene, 100, 1300, 21);
    const cam = orbit(camera, { th: 0, ph: 50, d: 35, min: 10, max: 50, need: 1.7, tgt: V(0, 0, 2.2), phMin: 3 }), v = view({ scene, camera, cam, rect: (w, hh) => wide() ? [0, 0, cut(), hh] : [0, 0, w, cut()] });
    const S = makeSky((w, hh) => wide() ? [cut() + 3, 0, w - cut() - 3, hh] : [0, cut() + 3, w, hh - cut() - 3]); S.cam.az = 180; S.cam.alt = 27; S.cam.fov = 86; S.names = false; S.cam.apply();
    const toE = p => V(p.x, -Math.sin(eps) * p.y + Math.cos(eps) * p.z, -(Math.cos(eps) * p.y + Math.sin(eps) * p.z)); // 赤道座標 → 公転面が 水平
    const L = new THREE.PointLight("#fff1d6", 130, 0, 1.6); scene.add(L, new THREE.AmbientLight("#7f95d8", .2));
    const sb = new THREE.Group(); sb.add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 48, 32), new THREE.MeshBasicMaterial({ color: "#ffeeb0", toneMapped: false })), glow("#ffb23e", 5, .9)); scene.add(sb);
    scene.add(poly(circlePts(OR), "#8fa6ff", 2, { opacity: .6 }));
    const E = new THREE.Group(), earth = earthMesh(.75); earth.quaternion.setFromUnitVectors(V(0, 1, 0), toE(V(0, 0, 1))); E.add(earth); scene.add(E); earth.add(lines([V(0, -1.25, 0), V(0, 1.25, 0)], "#ffffff", 2, { opacity: .7 }));
    const arr = new THREE.ArrowHelper(V(1, 0, 0), V(0, 0, 0), 3.4, "#ffd34d", .8, .5); E.add(arr);
    const show = { "オリオン座": "冬", "しし座": "春", "さそり座": "夏", "ペガスス座": "秋" }, rows = [];
    CONS.forEach(c => { const s = show[c.name]; if (!s) return; const g = new THREE.Group(), pr = c.lines.flatMap(([a, b]) => [toE(eqP(STAR[a][0], STAR[a][1], CR)), toE(eqP(STAR[b][0], STAR[b][1], CR))]), ln = lines(pr, "#8fb4ff", 2.2, { toneMapped: false }); g.add(ln); const m = V(0, 0, 0); pr.forEach(p => m.add(p)); m.divideScalar(pr.length);
      [...new Set(c.lines.flat())].forEach(k => { const q = glow("#ffffff", clamp(1.1 - STAR[k][2] * .14, .5, 1.1), 1); q.position.copy(toE(eqP(STAR[k][0], STAR[k][1], CR))); g.add(q); }); scene.add(g); rows.push({ ln, dir: m.clone().setY(0).normalize(), l: v.label(`${c.name}（${s}）`, m, "con", { dy: -30 }) }); });
    const ea = m => sunLon(m) + 180, ep = m => { const a = ea(m) * rad; return V(OR * Math.cos(a), 0, -OR * Math.sin(a)); };
    for (let m = 1; m <= 12; m++) { scene.add(mesh(new THREE.SphereGeometry(.06, 12, 8), new THREE.MeshBasicMaterial({ color: "#9fb3ff" }), ep(m).toArray(), 0)); if (m % 3 === 1) v.label(m + "月", ep(m).multiplyScalar(.8), "sm"); }
    v.label("地球", o => o.copy(E.position), "dk ea", { dy: 30 });
    const h1 = h("div", { class: "cap" }, "宇宙から見た図（矢印＝南）"), h2 = h("div", { class: "cap" }); const sp = h("div", { class: "split" }); $("labels").append(h1, h2, sp);
    let month = 1, T = 20, play = false, recs = [];
    function draw() {
      const m = ((month - 1) % 12 + 12) % 12 + 1; E.position.copy(ep(m)); const lst = lstOf(m, T), d = toE(eqP(lst, 0)).setY(0).normalize(); arr.setDirection(d); earth.ball.rotation.y = (lst * 15 - 135) * rad;
      rows.forEach(r => { const on = r.dir.dot(d) > .72; r.ln.material.color.set(on ? "#ffd34d" : "#7f9ce8"); r.l.el.className = "lb " + (on ? "tri" : "con"); });
      S.set(m, T, 0); const mm = Math.floor(m + 1e-6); const x = cut(), w = wide(); sp.style.cssText = w ? `left:${x}px;top:0;bottom:0;width:3px` : `top:${x}px;left:0;right:0;height:3px`; h2.style.left = (w ? x + 3 : 0) + "px"; h2.style.top = (w ? 0 : x + 3) + "px"; h2.textContent = `日本から見た ${dirOf(S.cam.az)}の空`;
      hud.innerHTML = ""; put(hud, h("b", {}, `${mm}月 ${T === 20 ? "午後8時" : "真夜中"}`)); mv.textContent = mm + "月"; sl.value = m; kick();
    }
    S.cam.on = () => { const s = `日本から見た ${dirOf(S.cam.az)}の空`; if (h2.textContent !== s) h2.textContent = s; };
    function rec() { S.ghosts(CONS.find(c => c.name === recCon), recs.map(m => ({ lst: lstOf(m, T), label: m + "月" }))); kick(); }
    let recCon = "オリオン座";
    const mv = h("span", { class: "cg-v" }), sl = slider(1, 12.99, .01, 1, x => { stop(); month = x; draw(); }, "月"), pb = player(on => { play = on; }), stop = () => { play = false; pb.off(); };
    const gm = group("地球の位置", sl, h("div", { class: "row" }, pb, btn("1か月 もどす", () => { stop(); month = Math.round(month) - 1; draw(); }), btn("1か月 進める", () => { stop(); month = Math.floor(month) + 1; draw(); }))); gm.head.append(mv);
    ctrl.append(gm, group("時こく", chips([[20, "午後8時"], [24, "真夜中"]], T, x => { T = x; rec(); draw(); })), group("季節へ とぶ", h("div", { class: "row" }, ...[["春", 4], ["夏", 7], ["秋", 10], ["冬", 1]].map(([l, m]) => btn(l, () => { stop(); month = m; draw(); })))),
      group("星座の位置を 記録", chips([["オリオン座", "オリオン座"], ["しし座", "しし座"], ["さそり座", "さそり座"]], recCon, x => { recCon = x; rec(); }), h("div", { class: "row", style: "margin-top:8px" }, btn("いまの月を のこす", () => { const m = Math.floor(((month - 1) % 12 + 12) % 12 + 1 + 1e-6); if (!recs.includes(m)) recs.push(m); rec(); }), btn("けす", () => { recs = []; rec(); }))),
      group("見る方角", h("div", { class: "row" }, ...[["東", 90], ["南", 180], ["西", 270]].map(([l, az]) => btn(l, () => S.cam.go({ az, alt: 27 }))))), h("p", { class: "note" }, "月を1つずつ進めながら「のこす」をおすと、星座が 東から西へ 動いていくのが わかります。大きさや きょりは 本当とは ちがいます。"));
    draw();
    return { views: [v, S.v], draw, tick(dt) { if (!play) return false; month += dt * .8; draw(); return true; },
      down(p, vv) { if (vv !== v) return null; const s = E.position.clone().project(camera), [x, y, w, hh] = v.rect(SW, SH); if (Math.hypot(x + (s.x + 1) / 2 * w - p.x, y + (1 - s.y) / 2 * hh - p.y) > 46) return null; stop(); const pl = new THREE.Plane(V(0, 1, 0), 0), o = V(0, 0, 0); return { move(q) { if (pick(v, q).intersectPlane(pl, o)) { const a = Math.atan2(-o.z, o.x) / rad; month = (((a - 180) / .9856 + 80 - 15) / 30.44 % 12 + 12) % 12 + 1; draw(); } } }; } };
  }
};
/* ================= 5. ふりこ ================= */
SIMS.furiko = {
  name: "ふりこのきまり", grade: "小5", g: ["小5"],
  lead: "長さ・重さ・ふれはばを 1つだけ変えて、10往復の時間を くらべよう。",
  qs: [["おもりを重くすると、1往復する時間は？", "かわりません。"], ["ふれはばを大きくすると？", "ほとんどかわりません。"], ["ふりこを長くすると？", "1往復する時間が 長くなります（ゆっくりふれる）。"], ["10往復をはかって 10でわるのは なぜ？", "1往復は短くて はかりにくいので、10往復をはかると ずれが小さくなるからです。"]],
  build(ctrl, hud) {
    bg(LABBG); const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .1, 100), cam = orbit(camera, { th: 14, ph: 9, d: 12.5, min: 6, max: 22, phMin: 1, phMax: 60, tgt: V(0, 2.55, 0), need: .85 }), v = view({ scene, camera, cam }); lab(scene, { pos: [4, 9, 7] });
    const PY = 4.75, wood = std({ map: woodTex("#c8945a", "#5b3413", 8), roughness: .55 }), st = std({ color: "#d9dee3", metalness: .95, roughness: .22 }), dark = std({ color: "#2f3a42", metalness: .4, roughness: .5 });
    scene.add(mesh(rbox(9, .3, 5, .06), wood, [0, -.15, 0]), mesh(rbox(3.2, .16, 1.5, .06), dark, [0, .08, -.75]), mesh(cyl(.07, .07, 5, 32), st, [0, 2.5, -1.05]), mesh(rbox(.34, .34, .34, .05), dark, [0, PY, -1.05]));
    const arm = mesh(cyl(.055, .055, 1.25, 24), st, [0, PY, -.45]); arm.rotation.x = Math.PI / 2; scene.add(arm, mesh(rbox(.2, .2, .2, .04), dark, [0, PY, .08]));
    // 分度器
    const pt = ctex(1024, 512, x => { x.translate(512, 0); x.beginPath(); x.arc(0, 0, 500, 0, Math.PI); x.closePath(); x.fillStyle = "rgba(255,255,255,.72)"; x.fill(); x.strokeStyle = "#2f6fa8"; x.fillStyle = "#205a8f"; x.lineWidth = 5; x.stroke(); x.font = "bold 40px sans-serif"; x.textAlign = "center"; for (let a = -80; a <= 80; a += 5) { const s = Math.sin(a * rad), c = Math.cos(a * rad); x.lineWidth = a % 10 ? 2.5 : 5; x.beginPath(); x.moveTo(500 * s, 500 * c); x.lineTo((a % 10 ? 472 : 450) * s, (a % 10 ? 472 : 450) * c); x.stroke(); if (a % 10 === 0) x.fillText(Math.abs(a), 410 * s, 410 * c + 14); } });
    const pr = mesh(new THREE.PlaneGeometry(2.8, 1.4), new THREE.MeshBasicMaterial({ map: pt, transparent: true, side: 2, toneMapped: false }), [0, PY - .7, -.12], 0); scene.add(pr);
    const piv = new THREE.Group(); piv.position.set(0, PY, .08); scene.add(piv);
    const str = mesh(cyl(.012, .012, 1, 8), std({ color: "#444" })), MT = { 10: std({ color: "#cfd6dc", metalness: .85, roughness: .3 }), 20: std({ color: "#8a929a", metalness: .95, roughness: .25 }), 30: std({ color: "#e0ac3e", metalness: 1, roughness: .2 }) }, bob = mesh(new THREE.SphereGeometry(.21, 48, 32), MT[10]); piv.add(str, bob, mesh(cyl(.035, .035, .1, 16), st, [0, -.02, 0]));
    const guide = new THREE.Group(); scene.add(guide); const ghosts = Array.from({ length: 5 }, (_, i) => { const m = new THREE.Mesh(bob.geometry, new THREE.MeshBasicMaterial({ color: "#d9a93a", transparent: true, opacity: .13 - i * .02, depthWrite: false })); m.visible = false; scene.add(m); return m; });
    const wl = v.label("10g", o => bob.getWorldPosition(o), "dk", { dy: 30 }), ll = v.label("", o => { const a = piv.rotation.z; o.set(Math.sin(a) * L * .02 + .02, PY - Math.cos(a) * L * .02, .1); }, "sm", { dx: 34 });
    let L = 50, W = 10, A = 20, t = 0, run = false, mode = "", slow = 1, recs = [], hist = [];
    const per = () => 2 * Math.PI * Math.sqrt(L / 100 / 9.8);
    const watch = h("div", { class: "watch hud-in" }, h("div", { class: "lcd" }, "0.00"), h("div", { class: "cnt" }, "0 往復")); $("labels").append(watch);
    function set() { const l = L * .04; str.scale.y = l; str.position.y = -l / 2; bob.position.y = -l; bob.material = MT[W]; wl.el.textContent = W + "g"; ll.el.textContent = L + "cm"; guide.clear(); const a = []; for (let i = -A; i <= A; i++) a.push(V(Math.sin(i * rad) * l, PY - Math.cos(i * rad) * l, -.1)); guide.add(poly(a, "#c9902a", 2.5, { dashed: true, dashSize: .09, gapSize: .07 }), lines([V(0, PY, -.1), V(0, PY - l - .4, -.1)], "#7a6a55", 1.5, { dashed: true, dashSize: .1, gapSize: .08, opacity: .7 })); }
    function draw() {
      const T0 = per(); piv.rotation.z = run || mode === "stop" ? A * rad * Math.cos(2 * Math.PI * t / T0) : A * rad; watch.children[0].textContent = (mode === "swing" ? 0 : t).toFixed(2); watch.children[1].textContent = mode === "swing" ? "" : Math.floor(t / T0 + 1e-6) + " 往復";
      hist.unshift(bob.getWorldPosition(V(0, 0, 0))); hist.length = Math.min(hist.length, 24); ghosts.forEach((g, i) => { const p = hist[(i + 1) * 3]; g.visible = run && !!p; if (p) g.position.copy(p); }); kick();
    }
    function halt() { run = false; mode = ""; t = 0; hist = []; self.textContent = "自分で はかる"; piv.updateMatrixWorld(); draw(); say(); }
    function say(m) { hud.innerHTML = ""; put(hud, h("b", {}, m || `長さ${L}cm・重さ${W}g・ふれはば${A}°`)); }
    function add(s, own) { recs.push([L, W, A, s, own]); tb.innerHTML = ""; recs.slice(-8).forEach(r => tb.append(h("tr", {}, h("td", {}, r[0] + "cm"), h("td", {}, r[1] + "g"), h("td", {}, r[2] + "°"), h("td", {}, r[3].toFixed(2)), h("td", {}, (r[3] / 10).toFixed(2))))); }
    const ch = f => x => { f(x); halt(); set(); draw(); }, lv = h("span", { class: "cg-v" }, "50cm"), tb = h("tbody"), gl = group("ふりこの長さ", slider(10, 100, 5, L, ch(x => { L = x; lv.textContent = x + "cm"; }), "ふりこの長さ")); gl.head.append(lv);
    const self = btn("自分で はかる", () => { if (mode === "self") { mode = "stop"; run = false; self.textContent = "自分で はかる"; const n = t / per(); if (Math.abs(n - 10) < .5) { add(t, 1); say(`10往復：${t.toFixed(2)}秒　記録しました`); } else say(`いまのは 約${n.toFixed(1)}往復です。10往復で とめよう`); draw(); } else { halt(); mode = "self"; run = true; self.textContent = "■ 10往復で おす"; say("10往復したら ボタンをおそう"); } });
    ctrl.append(gl, group("おもりの重さ", chips([[10, "10g"], [20, "20g"], [30, "30g"]], W, ch(x => { W = x; }))), group("ふれはば", chips([[10, "10°"], [20, "20°"], [30, "30°"]], A, ch(x => { A = x; }))),
      group("はかる", h("div", { class: "row" }, btn("▶ 10往復を はかる", () => { halt(); mode = "auto"; run = true; say("はかっています…"); }, "primary"), self, btn("ふらせる", () => { halt(); mode = "swing"; run = true; }), btn("とめる", halt)), h("div", { style: "margin-top:8px" }, chips([[1, "ふつう"], [.35, "ゆっくり"], [4, "はやおくり"]], 1, x => { slow = x; }))),
      group("記録（秒）", h("table", { class: "rec" }, h("thead", {}, h("tr", {}, ...["長さ", "重さ", "はば", "10往復", "1往復"].map(s => h("th", {}, s)))), tb), h("div", { class: "row", style: "margin-top:8px" }, btn("記録をけす", () => { recs = []; tb.innerHTML = ""; }))),
      h("p", { class: "note" }, "ふりこの長さは、糸のはじから おもりの中心までです。速さをかえても、時計は 本当の時間を 出します。空気の じゃまは ないことにしています。"));
    set(); halt();
    return { views: [v], tick(dt) { if (!run) return false; t += dt * slow; if (mode === "auto" && t >= 10 * per()) { t = 10 * per(); mode = "stop"; run = false; add(t); say(`10往復：${t.toFixed(2)}秒`); } draw(); return true; } };
  }
};

/* ================= 6. てこ ================= */
SIMS.teko = {
  name: "てこのきまり", grade: "小6", g: ["小6"],
  lead: "うでの数字のところを タップすると、おもり(10g)がつきます。つりあわせてみよう。",
  qs: [["左のうでの2に 30g。右のうでの3に 何gつけると つりあう？", "20g（2こ）です。30×2＝60、20×3＝60 で同じになります。"], ["支点からのきょりが 長いほど、かたむけるはたらきは？", "大きくなります。"], ["てこが つりあう きまりは？", "左の（重さ×支点からのきょり）＝ 右の（重さ×支点からのきょり）のとき つりあいます。"]],
  build(ctrl, hud) {
    bg(LABBG); const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .1, 100), cam = orbit(camera, { th: 0, ph: 13, d: 15.5, min: 8, max: 28, phMin: 1, phMax: 60, tgt: V(0, 2.1, 0), need: 1.05 }), v = view({ scene, camera, cam }); lab(scene, { pos: [3, 10, 7] });
    const wood = std({ map: woodTex("#c8945a", "#5b3413", 8), roughness: .55 }), beamM = std({ map: woodTex("#efc887", "#9a6a2a", 4), roughness: .45 }), st = std({ color: "#dfe4e8", metalness: .95, roughness: .2 }), brass = std({ color: "#dca53a", metalness: 1, roughness: .22 }), PY = 3.6, SP = .62;
    scene.add(mesh(rbox(16, .3, 6, .06), wood, [0, -.15, 0]), mesh(cyl(1.05, 1.15, .2, 64), st, [0, .1, 0]), mesh(cyl(.09, .13, PY - .1, 32), st, [0, PY / 2, 0]));
    const fr = mesh(new THREE.ConeGeometry(.24, .4, 32), brass, [0, PY - .28, 0]); scene.add(fr);
    const beam = new THREE.Group(); beam.position.y = PY; scene.add(beam); beam.add(mesh(rbox(8.2, .26, .2, .05), beamM));
    const pin = mesh(cyl(.13, .13, .36, 32), brass); pin.rotation.x = Math.PI / 2; beam.add(pin);
    const col = [], hangs = {}, hook = k => { const g = new THREE.Group(); g.add(mesh(new THREE.TorusGeometry(.065, .015, 10, 24), st, [0, -.05, 0])); return g; };
    const wtx = c => { const t = ctex(512, 128, x => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); x.fillStyle = g; x.fillRect(0, 0, 512, 128); x.fillStyle = "#fff"; x.font = "bold 74px 'BIZ UDPGothic',sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText("10g", 256, 68); }); return t; };
    const mk = c => { const s = std({ map: wtx(c), metalness: .25, roughness: .35 }), e = std({ color: c[0], metalness: .5, roughness: .3 }); return [s, e, e]; }, WM = { "-1": mk(["#4d8be0", "#255aa8"]), 1: mk(["#f0795a", "#b53f22"]) }, wg = cyl(.215, .215, .3, 40);
    for (let k = -6; k <= 6; k++) if (k) { const o = mesh(cyl(.05, .05, .22, 20), std({ color: "#4a2c08" }), [k * SP, 0, 0], 0); o.rotation.x = Math.PI / 2; beam.add(o); const b = new THREE.Mesh(new THREE.BoxGeometry(SP, 5, 1), new THREE.MeshBasicMaterial({ visible: false })); b.position.set(k * SP, 2.6, 0); b.k = k; scene.add(b); col.push(b); const g = new THREE.Group(); g.add(hook()); scene.add(g); hangs[k] = g; v.label(String(Math.abs(k)), o2 => beam.localToWorld(o2.set(k * SP, .36, .1)), "num"); }
    v.label("支点", V(0, PY - .85, .1), "dk");
    let wt = { "-2": 3 }, ang = 0, vel = 0, mode = "add", calc = true, quiz = false, sway = 0, msg = "";
    const mom = s => Object.entries(wt).reduce((a, [k, n]) => a + (Math.sign(k) === s ? n * 10 * Math.abs(k) : 0), 0), ex = s => [1, 2, 3, 4, 5, 6].filter(d => wt[s * d]).map(d => `${wt[s * d] * 10}g×${d}`).join(" ＋ ") || "0";
    function redo() { for (const k in hangs) { const g = hangs[k], n = wt[k] || 0; while (g.children.length > 1) g.remove(g.children[g.children.length - 1]); g.children[0].visible = n > 0; for (let i = 0; i < n; i++) { const o = mesh(wg, WM[Math.sign(k)], [0, -.29 - i * .315, 0]); o.rotation.y = Math.PI; g.add(o); } } say(); live = 3; }
    let live = 3;
    function say() {
      const a = mom(-1), b = mom(1); hud.innerHTML = "";
      put(hud, h("b", { class: a && a === b ? "ok" : "" }, msg || (!a && !b ? "数字のところを タップしよう" : a === b ? (quiz ? "せいかい！ つりあいました" : "つりあいました！") : b > a ? "右に かたむきます" : "左に かたむきます")), quiz && a !== b ? h("span", {}, "問題：右のうでに つけて つりあわせよう") : null, calc ? h("span", { class: "cl" }, `左 ${ex(-1)}${ex(-1) === "0" ? "" : " ＝ " + a}`) : null, calc ? h("span", { class: "cr" }, `右 ${ex(1)}${ex(1) === "0" ? "" : " ＝ " + b}`) : null); msg = ""; kick();
    }
    function place() { beam.rotation.z = ang; beam.updateMatrixWorld(); for (const k in hangs) { const p = beam.localToWorld(V(k * SP, -.12, 0)); hangs[k].position.copy(p); hangs[k].rotation.z = sway * .8; } }
    function quizNew() { for (;;) { const d = 1 + Math.floor(Math.random() * 6), n = 1 + Math.floor(Math.random() * 6); if ([1, 2, 3, 4, 5, 6].some(q => q !== d && n * d % q === 0 && n * d / q <= 6)) { wt = { [-d]: n }; quiz = true; redo(); return; } } }
    ctrl.append(group("タップしたとき", chips([["add", "おもりを つける"], ["del", "おもりを とる"]], mode, x => { mode = x; })), group("やってみる", h("div", { class: "row" }, btn("問題を出す", quizNew, "primary"), btn("ぜんぶ とる", () => { wt = {}; quiz = false; redo(); }))), group("見せる", check("重さ×きょり の計算", true, x => { calc = x; say(); })), h("p", { class: "note" }, "おもりは 1こ10gです。数字は 支点からの きょりです。予想するときは 計算を かくしましょう。"));
    redo(); ang = .2; place();
    return { views: [v],
      tick(dt) { const d = mom(-1) - mom(1), tg = d ? Math.sign(d) * .2 : 0; if (live <= 0) return false; const a = (tg - ang) * 38 - vel * 5; vel += a * dt; ang = clamp(ang + vel * dt, -.215, .215); sway = lerp(sway, -vel * .35, .2); if (Math.abs(vel) < .002 && Math.abs(tg - ang) < .001) { live -= dt * 6; } place(); return true; },
      tap(p) { const q = pick(v, p, col); if (!q) return; const k = q.object.k, n = wt[k] || 0; if (quiz && k < 0) { msg = "問題のときは 右のうでに つけよう"; say(); return; } if (mode === "add") { if (n >= 6) { msg = "1か所に 6こまでです"; say(); return; } wt[k] = n + 1; } else if (n) wt[k] = n - 1; redo(); } };
  }
};

/* ================= 7. 電池 ================= */
SIMS.denchi = {
  name: "電池のつなぎ方と電流", grade: "小4", g: ["小4"],
  lead: "つなぎ方や 電池の向きを変えて、モーター・豆電球・検流計を くらべよう。スイッチは タップで 動きます。",
  qs: [["電池の向きを はんたいにすると？", "電流の向きが はんたいになり、モーターは はんたいに回ります。"], ["電池2こを 直列つなぎにすると？", "電流が大きくなり、モーターは速く回ります（豆電球は明るくなります）。"], ["電池2こを へい列つなぎにすると？", "電流の大きさは 電池1このときと ほぼ同じです。そのかわり 長もちします。"], ["検流計で わかることは？", "電流の 向き と 大きさ です。"]],
  build(ctrl, hud) {
    bg(LABBG); const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(34, 1, .1, 100), cam = orbit(camera, { th: 0, ph: 48, d: 14, min: 6, max: 24, phMin: 12, phMax: 88, tgt: V(0, .2, 0), need: 1.2 }), v = view({ scene, camera, cam }), key = lab(scene, { pos: [-4, 10, 4], env: .5 }), hemi = scene.environmentIntensity;
    const wood = std({ map: woodTex("#d9b078", "#7a4d1f", 12), roughness: .5 }), st = std({ color: "#dfe4e8", metalness: .95, roughness: .22 }), brass = std({ color: "#dca53a", metalness: 1, roughness: .22 }), blk = std({ color: "#20282f", roughness: .45 }), wh = std({ color: "#f5f2ea", roughness: .5 }), X = 3.6, Z0 = -2, Z1 = 2, Y = .1;
    scene.add(mesh(rbox(13, .3, 8.4, .08), wood, [0, -.15, 0]));
    // 電池
    const btx = ctex(1024, 512, x => { x.fillStyle = "#1c2630"; x.fillRect(0, 0, 1024, 512); const g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, "#f3c65a"); g.addColorStop(1, "#c98d1f"); x.fillStyle = g; x.fillRect(0, 0, 1024, 170); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "middle"; [0, 1, 2, 3].forEach(i => { x.save(); x.translate(128 + i * 256, 0); x.fillStyle = "#3a2300"; x.font = "bold 150px sans-serif"; x.fillText("＋", 0, 88); x.fillStyle = "#fff"; x.translate(0, 425); x.rotate(Math.PI / 2); x.fillText("－", 0, 0); x.restore(); }); });
    const bm = std({ map: btx, metalness: .35, roughness: .32 });
    function battery(x, z, dir) { const g = new THREE.Group(); g.add(mesh(cyl(.36, .36, 1.55, 48), [bm, st, st]), mesh(cyl(.13, .13, .12, 24), st, [0, .83, 0])); g.rotation.z = -dir * Math.PI / 2; const o = new THREE.Group(); o.add(g, mesh(rbox(1.75, .14, .86, .04), blk, [0, -.33, 0]), mesh(rbox(.05, .5, .5, .02), st, [-.92, -.05, 0]), mesh(rbox(.05, .5, .5, .02), st, [.92, -.05, 0])); g.rotation.x = .0; o.position.set(x, .42, z); return o; }
    const dyn = new THREE.Group(); scene.add(dyn); const RED = std({ color: "#d1382c", roughness: .4 }), BLK = std({ color: "#28323a", roughness: .4 });
    const wire = (pts, m) => { const c = new THREE.CurvePath(), P = pts.map(p => V(...p)); let a = P[0]; for (let i = 1; i < P.length; i++) { if (i < P.length - 1) { const q = P[i], r = Math.min(.3, q.distanceTo(P[i - 1]) / 2, q.distanceTo(P[i + 1]) / 2), s = q.clone().add(P[i - 1].clone().sub(q).setLength(r)), e = q.clone().add(P[i + 1].clone().sub(q).setLength(r)); c.add(new THREE.LineCurve3(a, s)); c.add(new THREE.QuadraticBezierCurve3(s, q, e)); a = e; } else c.add(new THREE.LineCurve3(a, P[i])); } dyn.add(mesh(new THREE.TubeGeometry(c, P.length * 28, .055, 12), m)); };
    // スイッチ
    const swG = new THREE.Group(), lever = new THREE.Group(); swG.position.set(-X, 0, 0); swG.add(mesh(rbox(.75, .18, 1.7, .06), wh, [0, .09, 0]), mesh(cyl(.11, .11, .18, 24), brass, [0, .25, .6]), mesh(cyl(.11, .11, .18, 24), brass, [0, .25, -.6])); lever.position.set(0, .33, .6); lever.add(mesh(rbox(.13, .05, 1.35, .02), brass, [0, 0, -.62]), mesh(cyl(.09, .11, .3, 24), std({ color: "#d5362b", roughness: .3 }), [0, .15, -1.22])); swG.add(lever); scene.add(swG);
    // 検流計
    const mt = new THREE.Group(); mt.position.set(X, 0, 0); mt.add(mesh(rbox(1.9, .5, 1.5, .08), std({ color: "#2c7194", roughness: .4 }), [0, .25, 0])); const fc = new THREE.Group(); fc.position.set(0, .62, -.02); fc.rotation.x = -62 * rad; mt.add(fc); fc.add(mesh(rbox(1.8, 1.16, .16, .05), std({ color: "#2c7194", roughness: .4 }), [0, 0, -.09]), mesh(new THREE.PlaneGeometry(1.6, .96), new THREE.MeshBasicMaterial({ toneMapped: false, map: ctex(800, 480, x => { x.fillStyle = "#fcfdfd"; x.fillRect(0, 0, 800, 480); x.translate(400, 420); x.strokeStyle = "#222"; x.fillStyle = "#222"; x.textAlign = "center"; x.font = "bold 44px sans-serif"; x.lineWidth = 5; x.beginPath(); x.arc(0, 0, 310, -Math.PI / 2 - 62 * rad, -Math.PI / 2 + 62 * rad); x.stroke(); for (let i = -15; i <= 15; i++) { const a = i * 4 * rad, l = i % 5 ? 22 : 44; x.lineWidth = i % 5 ? 3 : 7; x.beginPath(); x.moveTo(310 * Math.sin(a), -310 * Math.cos(a)); x.lineTo((310 - l) * Math.sin(a), -(310 - l) * Math.cos(a)); x.stroke(); if (i % 5 === 0) x.fillText(Math.abs(i / 5), 352 * Math.sin(a), -340 * Math.cos(a)); } x.font = "bold 52px sans-serif"; x.fillText("A", 0, -110); }) }), [0, 0, .001], 0)); const nd = new THREE.Group(); nd.position.set(0, -.36, .03); nd.add(mesh(rbox(.022, .66, .012, .005), new THREE.MeshBasicMaterial({ color: "#d8261c" }), [0, .33, 0], 0), mesh(cyl(.06, .06, .04, 24), blk)); nd.children[1].rotation.x = Math.PI / 2; fc.add(nd); scene.add(mt);
    // モーター
    const mo = new THREE.Group(); mo.position.set(0, 0, Z0); const body = mesh(cyl(.5, .5, 1.1, 48), st, [0, .75, 0]); mo.add(mesh(rbox(1.5, .16, 1.1, .05), wh, [0, .08, 0]), body, mesh(cyl(.51, .51, .22, 48), std({ color: "#2c6fb5", roughness: .4 }), [0, .62, 0]), mesh(cyl(.16, .16, .12, 24), brass, [0, 1.35, 0]), mesh(cyl(.035, .035, .5, 16), st, [0, 1.55, 0])); const prop = new THREE.Group(); prop.position.y = 1.78; { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(-.32, .28, -.36, 1, -.06, 1.12); s.bezierCurveTo(.2, 1.14, .3, .6, 0, 0); const g = new THREE.ExtrudeGeometry(s, { depth: .03, bevelSize: .015, bevelThickness: .012, bevelSegments: 2 }); [["#ef5b3a", 0], ["#f7b32b", 120], ["#3f9be0", 240]].forEach(([c, a]) => { const p = new THREE.Group(), b = mesh(g, std({ color: c, roughness: .35 })); b.rotation.x = -Math.PI / 2 + .32; p.add(b); p.rotation.y = a * rad; prop.add(p); }); prop.add(mesh(new THREE.SphereGeometry(.12, 24, 16), brass)); } mo.add(prop); scene.add(mo);
    // 豆電球
    const bu = new THREE.Group(); bu.position.set(0, 0, Z0); const gm = new THREE.MeshPhysicalMaterial({ color: "#ffffff", transparent: true, opacity: .28, roughness: .03, metalness: 0, clearcoat: 1, depthWrite: false, emissive: "#ffc84a", emissiveIntensity: 0 }), prf = [[.0, .72], [.2, .74], [.24, .9], [.4, 1.12], [.5, 1.4], [.45, 1.66], [.28, 1.84], [.1, 1.9], [0, 1.905]].map(p => new THREE.Vector2(...p)), gl = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(prf.slice(1)).getPoints(40), 48), gm); const fm = std({ color: "#888", emissive: "#ff9a2a", emissiveIntensity: 0 }), fil = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-.12, .75, 0), V(-.17, 1.28, 0), V(-.08, 1.38, 0), V(-.04, 1.28, 0), V(0, 1.38, 0), V(.04, 1.28, 0), V(.08, 1.38, 0), V(.17, 1.28, 0), V(.12, .75, 0)]), 80, .014, 8), fm); bu.add(mesh(rbox(1.5, .16, 1.1, .05), wh, [0, .08, 0]), mesh(cyl(.3, .36, .3, 32), blk, [0, .3, 0]), mesh(cyl(.21, .21, .34, 32), brass, [0, .6, 0]), fil, gl); [.5, .6, .7].forEach(y => { const o = mesh(new THREE.TorusGeometry(.215, .02, 8, 32), brass, [0, y, 0]); o.rotation.x = Math.PI / 2; bu.add(o); }); const pt = new THREE.PointLight("#ffca5e", 0, 9, 1.6); pt.position.set(0, 1.45, .1); const gw = glow("#ffcf5a", 4, 0), gw2 = glow("#fff3c0", 1.6, 0); gw.position.y = gw2.position.y = 1.35; bu.add(pt, gw, gw2); scene.add(bu);
    const N = 34, el = Array.from({ length: N }, () => { const s = mesh(new THREE.SphereGeometry(.085, 16, 12), new THREE.MeshBasicMaterial({ color: "#ffd21f", toneMapped: false }), null, 0); scene.add(s); return s; });
    const al = new THREE.Group(); scene.add(al); const mkA = s => { const a = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: "#e23b2e", toneMapped: false }), c = mesh(new THREE.ConeGeometry(.17, .4, 24), m, [s * .55, 0, 0], 0), b = mesh(cyl(.06, .06, .8, 16), m, [0, 0, 0], 0); c.rotation.z = -s * Math.PI / 2; b.rotation.z = Math.PI / 2; a.add(c, b); a.position.set(-1.95, .55, Z0); return a; }; const aL = mkA(-1), aR = mkA(1); al.add(aL, aR);
    v.label("検流計", V(X, .1, .98), "dk"); v.label("スイッチ", V(-X, .1, 1.2), "dk"); const nl = v.label("", V(0, .1, Z0 + .85), "dk"), cl = v.label("", V(0, .1, Z1 + .8), "dk"), kl = v.label("電流の向き", V(-1.95, .85, Z0), "red");
    let lay = "one", what = "motor", rev = false, sw = true, nums = false, ph = 0, nA = 0, path = null, spd = 0, lv = -.75;
    const cur = () => sw ? (lay === "series" ? 2 : 1) * (rev ? -1 : 1) : 0;
    function build() {
      dyn.clear(); const d = rev ? -1 : 1, cR = rev ? BLK : RED, cL = rev ? RED : BLK; let hw;
      if (lay === "one") { dyn.add(battery(0, Z1, d)); hw = .95; } else if (lay === "series") { dyn.add(battery(-1.02, Z1, d), battery(1.02, Z1, d)); hw = 1.97; } else { hw = 1.55; [Z1 - .62, Z1 + .62].forEach(z => { dyn.add(battery(0, z, d)); wire([[-1.55, Y, Z1], [-1.55, Y, z], [-.95, Y + .15, z]], cL); wire([[1.55, Y, Z1], [1.55, Y, z], [.95, Y + .15, z]], cR); }); [-1.55, 1.55].forEach(x => dyn.add(mesh(new THREE.SphereGeometry(.11, 24, 16), brass, [x, Y, Z1]))); }
      const k = lay === "parallel" ? 0 : .15; wire([[hw, Y + k, Z1], [X, Y, Z1], [X, Y, .6]], cR); wire([[X, Y, -.6], [X, Y, Z0], [.7, Y + .08, Z0]], cR); wire([[-.7, Y + .08, Z0], [-X, Y, Z0], [-X, .25, -.62]], cL); wire([[-X, .25, .62], [-X, Y, Z1], [-hw, Y + k, Z1]], cL);
      path = [[hw, Z1], [X, Z1], [X, Z0], [-X, Z0], [-X, Z1], [-hw, Z1]]; mo.visible = what === "motor"; bu.visible = !mo.visible; nl.el.textContent = what === "motor" ? "モーター" : "豆電球"; cl.el.textContent = { one: "電池1こ", series: "直列つなぎ", parallel: "へい列つなぎ" }[lay]; cl.pos.z = Z1 + (lay === "parallel" ? 1.3 : .8);
      const I = cur(), b = Math.abs(I), on = what === "bulb" ? b : 0; gm.emissiveIntensity = on * .3; gm.opacity = .28 + on * .06; fm.emissiveIntensity = on * 4; pt.intensity = [0, 1.1, 4.5][on]; gw.material.opacity = [0, .16, .4][on]; gw.scale.setScalar([0.1, 2.6, 5][on]); gw2.material.opacity = [0, .12, .38][on]; key.intensity = 2.4 - on * .5; aL.visible = I > 0; aR.visible = I < 0; kl.on = !!I;
      hud.innerHTML = ""; put(hud, h("b", {}, !I ? "スイッチが切れて、電流は流れません" : what === "motor" ? `モーターが ${b > 1 ? "速く" : "ふつうの速さで"} ${I > 0 ? "" : "はんたい向きに "}回ります` : `豆電球が ${b > 1 ? "明るく" : "ふつうの明るさで"} つきます`), nums ? h("span", {}, `電流：電池1こ分の ${b}倍`) : null); kick();
    }
    const at = s => { let tot = 0; const seg = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])); seg.forEach(q => { tot += q; }); s *= tot; for (let i = 0; i < seg.length; i++) { if (s <= seg[i]) { const f = s / seg[i]; return [lerp(path[i][0], path[i + 1][0], f), lerp(path[i][1], path[i + 1][1], f)]; } s -= seg[i]; } return path[path.length - 1]; };
    const set = f => x => { f(x); build(); }, swC = chips([[true, "入れる"], [false, "切る"]], sw, set(x => { sw = x; }));
    ctrl.append(group("つなぎ方", chips([["one", "電池1こ"], ["series", "直列つなぎ"], ["parallel", "へい列つなぎ"]], lay, set(x => { lay = x; }))), group("電池の向き", chips([[false, "ふつう"], [true, "はんたい"]], rev, set(x => { rev = x; }))), group("つなぐもの", chips([["motor", "モーター"], ["bulb", "豆電球"]], what, set(x => { what = x; }))), group("スイッチ", swC), group("見せる", check("電流の大きさ（数字）", false, set(x => { nums = x; }))), h("p", { class: "note" }, "黄色いつぶは、電流の流れを わかりやすくしたものです。電流は 電池の＋から出て －に もどります。つぶの速さは、電流の大きさの めやすです。"));
    build();
    return { views: [v], tick(dt) {
      const I = cur(); ph = (ph + dt * I * .055 + 1) % 1; spd = lerp(spd, what === "motor" ? I : 0, 1 - Math.exp(-dt * 3)); prop.rotation.y -= spd * dt * 11; nA = lerp(nA, I * 20, 1 - Math.exp(-dt * 6)); nd.rotation.z = -nA * rad; const tl = sw ? 0 : .75; lv = lerp(lv < 0 ? tl : lv, tl, 1 - Math.exp(-dt * 12)); lever.rotation.x = lv;
      el.forEach((s, i) => { const [x, z] = at((i / N + ph) % 1); s.visible = !!I && !(Math.abs(x) < .7 && z === Z0) && !(x === X && Math.abs(z) < .8) && !(x === -X && Math.abs(z) < .85); s.position.set(x, Y + .06, z); }); return !!I || Math.abs(nA) > .05 || Math.abs(lv - tl) > .003 || Math.abs(spd) > .01; },
      tap(p) { if (pick(v, p, [swG])) { sw = !sw; swC.set(sw); build(); } } };
  }
};
/* ================= 画面の 出し入れ ================= */
const ORDER = ["sun", "denchi", "moon", "star", "furiko", "teko", "year"];
const UNITS = [["小3", "太陽とかげ", "sun", "15分"], ["小4", "電流のはたらき", "denchi", "15分"], ["小4", "月や星の動き（月の形と位置）", "moon", "15分"], ["小4", "月や星の動き（星の動きと ならび）", "star", "15分"], ["小5", "ふりこのきまり", "furiko", "20分"], ["小6", "てこのはたらき", "teko", "20分"], ["小6", "月と太陽", "moon", "15分"], ["中3", "天体の動き（星の日周運動）", "star", "20分"], ["中3", "天体の動き（年周運動・季節と星座）", "year", "20分"], ["中3", "太陽の1日の動き・季節による高さ", "sun", "15分"], ["中3", "月の満ち欠け", "moon", "15分"]];
let cur = null;
const urlSim = () => new URLSearchParams(location.search).get("sim");
function show(id) {
  if (!SIMS[id]) return home();
  document.body.classList.add("in-sim"); initR(); cur = id; const s = SIMS[id];
  if (SIM) SIM.views.forEach(v => v.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); }));
  SIM = null; $("labels").innerHTML = ""; $("ctrl").innerHTML = ""; $("hud").innerHTML = ""; $("ctrl").scrollTop = 0;
  $("s-name").textContent = s.name; $("s-grade").textContent = s.grade; tab("ctrl"); $("s-lead").textContent = s.lead; $("s-lead").hidden = false;
  SW = Math.max(1, STAGE.clientWidth); SH = Math.max(1, STAGE.clientHeight); R.setSize(SW, SH, false);
  SIM = s.build($("ctrl"), $("hud")); kick();
  const th = $("think"); th.innerHTML = ""; s.qs.forEach(([q, a], i) => th.append(h("div", { class: "q" }, h("p", {}, `${i + 1}. ${q}`), h("details", {}, h("summary", {}, "答えを見る"), h("p", {}, a)))));
  document.title = s.name + "｜理科シミュレーター｜メガネプリント"; const sel = $("share-sel"); sel.value = id; share();
}
function home() { document.body.classList.remove("in-sim"); if (SIM) { SIM = null; $("labels").innerHTML = ""; } cur = null; document.title = "理科シミュレーター｜メガネプリント"; }
function go(id) { try { history.pushState({ in: 1 }, "", id ? "?sim=" + id : location.pathname); } catch (e) {} id ? show(id) : home(); }
function tab(n) { document.querySelectorAll(".tabs button").forEach(b => b.setAttribute("aria-selected", String(b.dataset.t === n))); $("ctrl").hidden = n !== "ctrl"; $("think").hidden = n !== "think"; }
function share() {
  const id = $("share-sel").value, u = SITE + "?sim=" + id; $("share-url").value = u; $("share-text").value = `理科シミュレーター「${SIMS[id].name}」\n画面で 動かして たしかめられます（無料・登録なし）。\n${u}`;
  try { const q = qrcode(0, "M"); q.addData(u); q.make(); $("qr").innerHTML = q.createSvgTag({ cellSize: 4, margin: 2, scalable: true }); } catch (e) { $("qr").textContent = ""; }
}
(function init() {
  let ok = false; try { ok = !!document.createElement("canvas").getContext("webgl2"); } catch (e) {}
  if (!ok) { location.replace("mae.html" + location.search); return; }
  const cards = $("cards"); ORDER.forEach(id => { const s = SIMS[id]; cards.append(h("a", { class: "card", href: "?sim=" + id, "data-g": s.g.join(" "), onclick: e => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); go(id); } }, h("img", { src: `img/c_${id}.webp`, alt: "", width: 640, height: 400 }), h("span", { class: "card-t" }, h("b", {}, s.name), h("small", {}, s.grade)))); });
  $("grades").append(chips([["", "ぜんぶ"], ["小3", "小3"], ["小4", "小4"], ["小5", "小5"], ["小6", "小6"], ["中3", "中3"]], "", g => cards.querySelectorAll(".card").forEach(c => { c.hidden = !!g && !c.dataset.g.split(" ").includes(g); })));
  UNITS.forEach(([g, u, id, t]) => $("units").append(h("tr", {}, h("td", {}, g), h("td", {}, u), h("td", {}, h("a", { href: "?sim=" + id, onclick: e => { e.preventDefault(); go(id); } }, SIMS[id].name)), h("td", {}, t))));
  ORDER.forEach(id => $("share-sel").append(h("option", { value: id }, SIMS[id].name))); $("share-sel").addEventListener("change", share); share();
  document.querySelectorAll("[data-copy]").forEach(b => b.addEventListener("click", async () => { const e = $(b.dataset.copy); try { await navigator.clipboard.writeText(e.value); } catch (er) { e.select(); document.execCommand("copy"); } const o = b.textContent; b.textContent = "コピーしました"; setTimeout(() => { b.textContent = o; }, 1500); }));
  document.querySelectorAll(".tabs button").forEach(b => b.addEventListener("click", () => tab(b.dataset.t)));
  $("back").addEventListener("click", () => go("")); addEventListener("popstate", () => { const s = urlSim(); s ? show(s) : home(); });
  $("panel-x").addEventListener("click", () => { const c = document.body.classList.toggle("wide"); $("panel-x").textContent = c ? "ボタンを出す" : "ボタンをかくす"; });
  const f = $("full"); if (!document.documentElement.requestFullscreen) f.remove(); else { f.addEventListener("click", () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {})); document.addEventListener("fullscreenchange", () => { f.textContent = document.fullscreenElement ? "もとの大きさ" : "全画面"; }); }
  STAGE = $("stage3d"); STAGE.addEventListener("pointerdown", () => { $("s-lead").hidden = true; });
  let lt = 0; document.addEventListener("touchend", e => { const n = Date.now(); if (n - lt < 320 && !e.target.closest("input,textarea,select,button,a,summary,label")) e.preventDefault(); lt = n; }, { passive: false });
  document.addEventListener("gesturestart", e => e.preventDefault());
  const s = urlSim(); if (s && SIMS[s]) show(s);
})();
