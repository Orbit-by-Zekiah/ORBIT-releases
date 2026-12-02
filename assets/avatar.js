// A copy of ORBIT's avatar (app/src/overlay/avatar.js) for the website, with a scale option.
// ORBIT's avatar: a plexus planet (dots joined by lines, uneven like a star cluster but still a clear circle) with a
// plexus moon on the same tilted 3D orbit as the old pixel avatar. The moon (tidally locked), the planet and the orbit
// dots all turn clockwise. Purple and orchid, magenta accents.
// Modes: idle (slow orbit), thinking (the orbit tumbles on all axes, tighter and smaller, the moon leaves a trail),
// talking (the planet pulses and ripples with ORBIT's real voice level). open()/close() play the launch and fold-away
// animations: the dots fly in from the centre and scatter back into it.
const CW = 216, CH = 192, CX = 108, CY = 96;           // CSS size of the canvas and the planet's centre in it
const U = 33;                                          // planet radius in px (the old avatar's 11 cells x 3)
const RA = 1.9, MOON = 0.39, TX = -0.3, F = 90 / 11;   // orbit radius, moon size, orbit tilt, perspective (planet radii)
const TAU = 2 * Math.PI, REST_Z = -Math.PI / 6;
const BASE = [150, 95, 240], LIGHT = [235, 200, 255], ACC = [255, 95, 162];
const GLOW_LAYER = { pal: { base: BASE, light: LIGHT, acc: ACC }, a: 1, s: 1, add: true };
const INK_LAYER = { pal: { base: [88, 44, 170], light: [150, 100, 235], acc: ACC }, a: 0.55, s: 1.15, add: false };
const col = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
// Drawing is batched: lines and dots are sorted into a few brightness levels and each level is drawn in one go
// (one path per level instead of one per line), which keeps the avatar cheap.
const LEVELS = 10;
function batch() { return Array.from({ length: LEVELS + 1 }, () => []); }
function strokeBatches(g, b, color, width) {
  g.lineWidth = width;
  for (let i = 1; i <= LEVELS; i++) {
    const L = b[i]; if (!L.length) continue;
    g.strokeStyle = col(color, i / LEVELS); g.beginPath();
    for (let k = 0; k < L.length; k += 4) { g.moveTo(L[k], L[k + 1]); g.lineTo(L[k + 2], L[k + 3]); }
    g.stroke();
  }
}
function fillBatches(g, b, color) {
  for (let i = 1; i <= LEVELS; i++) {
    const L = b[i]; if (!L.length) continue;
    g.fillStyle = col(color, i / LEVELS); g.beginPath();
    for (let k = 0; k < L.length; k += 3) { g.moveTo(L[k] + L[k + 2], L[k + 1]); g.arc(L[k], L[k + 1], L[k + 2], 0, TAU); }
    g.fill();
  }
}
const lvl = (a) => Math.max(1, Math.min(LEVELS, Math.round(a * LEVELS)));
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const easeIn = (x) => x * x * x;
const back = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
const FULL = { es: 1, rf: 1, ms: 1, mo: 1, dot: 0 };
const openP = (p) => ({ es: p < 0.08 ? 0 : back(clamp((p - 0.08) / 0.42)), rf: ease(clamp((p - 0.35) / 0.4)), ms: p < 0.72 ? 0 : back(clamp((p - 0.72) / 0.28)), mo: 1, dot: p < 0.15 ? 1 : 0 });
const closeP = (q) => {
  const es = q < 0.5 ? 1 : q < 0.58 ? 1 + (0.08 * (q - 0.5)) / 0.08 : 1.08 * (1 - easeIn(clamp((q - 0.58) / 0.3)));
  return { es, rf: 1 - ease(clamp((q - 0.15) / 0.4)), ms: 1 - clamp((q - 0.25) / 0.25), mo: 1 - 0.9 * easeIn(clamp(q / 0.5)), dot: q > 0.88 && q < 0.97 ? 1 : 0 };
};

// a fixed random sequence, so the planet looks the same every launch
function rnd(s) { return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
// uneven points: most on the surface, a few inside, so it reads as a circle but looks like a star cluster
function cloud(n, seed) {
  const r = rnd(seed), p = [];
  for (let i = 0; i < n; i++) {
    const u = r() * 2 - 1, t = r() * TAU, rr = Math.sqrt(1 - u * u), d = r() < 0.82 ? 0.96 + r() * 0.07 : 0.55 + r() * 0.38;
    p.push([Math.cos(t) * rr * d, u * d, Math.sin(t) * rr * d]);
  }
  return p;
}
// each point joined to its k nearest neighbours
function links(p, k) {
  const out = new Set();
  p.forEach((a, i) => {
    const d = p.map((b, j) => [j, (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2]).sort((x, y) => x[1] - y[1]);
    for (let q = 1; q <= k; q++) { const j = d[q][0]; out.add(i < j ? `${i}-${j}` : `${j}-${i}`); }
  });
  return [...out].map((s) => s.split('-').map(Number));
}
const r0 = rnd(99);
const PLANET = cloud(348, 10), PLINKS = links(PLANET, 3), MOONPTS = cloud(96, 34), MLINKS = links(MOONPTS, 3);
const SPARK = PLANET.map(() => r0() < 0.1), TWINKLE = PLANET.map(() => r0() * TAU);
// the orbit: unevenly spaced dots slightly off the path, a few strays, some magenta "stars"
const RING = (() => {
  const r = rnd(58), o = [];
  for (let i = 0; i < 58; i++) o.push({ t: (i / 58) * TAU + (r() - 0.5) * 0.09, dr: (r() - 0.5) * 0.09, dy: (r() - 0.5) * 0.05, big: r() < 0.12 });
  for (let i = 0; i < 18; i++) o.push({ t: r() * TAU, dr: (r() - 0.5) * 0.22, dy: (r() - 0.5) * 0.12, stray: true });
  return o.sort((a, b) => a.t - b.t);
})();

export class Avatar {
  constructor(canvas, { level = () => 0, scale = 1 } = {}) {
    this.scale = scale; canvas.style.width = CW * scale + 'px'; canvas.style.height = CH * scale + 'px';
    this.cv = canvas; this.g = canvas.getContext('2d'); this.levelOf = level;
    this.mode = 'idle'; this.phase = 'closed'; this.t = 0; this.time = 0;
    this.speed = TAU / 14; this.ang = 0.6; this.rot = 0; this.ax = 0; this.ay = 0; this.az = REST_Z; this.dash = 0; this.lvl = 0; this.th = 0; this.ra = RA;
    this.last = performance.now();
    this.onClosed = null;
    requestAnimationFrame((n) => this.#frame(n));
  }
  setMode(m) { this.mode = m; }
  open() { if (this.phase === 'closed' || this.phase === 'closing') { this.phase = 'opening'; this.t = 0; } }
  close() { if (this.phase === 'avatar' || this.phase === 'opening') { this.phase = 'closing'; this.t = 0; } }

  // the orbit's tilt (same math as the old avatar), applied to any vector in the orbit's plane; z > 0 is in front
  #tilt(x, y, z) {
    let c = Math.cos(TX + this.ax), s = Math.sin(TX + this.ax), y1 = y * c - z * s, z1 = y * s + z * c; y = y1; z = z1;
    c = Math.cos(this.ay); s = Math.sin(this.ay); let x1 = x * c + z * s; z1 = -x * s + z * c; x = x1; z = z1;
    c = Math.cos(this.az); s = Math.sin(this.az); x1 = x * c - y * s; y1 = x * s + y * c;
    return [x1, y1, z];
  }
  #orbitPt(a, rad, dy = 0) { return this.#tilt(rad * Math.cos(a), dy, rad * Math.sin(a)); }
  #px(x, y, z) { const k = F / (F - z); return [CX + x * k * U, CY + y * k * U, z, k]; }

  // Everything's position for this frame, worked out once and drawn twice (ink layer, then glow layer).
  #scene(P) {
    const RP = RING.map((q) => {
      const a = q.t + this.dash, rel = ((((a - this.ang) % TAU) + TAU) % TAU) / TAU;
      const p = this.#orbitPt(a, this.ra + q.dr, q.dy);
      return { q, p: this.#px(p[0], p[1], p[2]), on: rel <= P.rf };
    });
    // the moon is tidally locked: it turns once per orbit, so the same face always points at the planet
    const ma = this.ang, mc = this.#orbitPt(ma, this.ra * P.mo), ms = MOON * (1 - 0.2 * this.th) * P.ms;
    const ca = Math.cos(ma), sa = Math.sin(ma);
    const M = ms < 0.02 ? [] : MOONPTS.map(([x, y, z]) => {
      const v = this.#tilt((x * ca - z * sa) * ms, y * ms, (x * sa + z * ca) * ms);
      return this.#px(mc[0] + v[0], mc[1] + v[1], mc[2] + v[2]);
    });
    const trail = [];
    if (this.speed > TAU / 6 && P.ms > 0.5) for (let k = 1; k <= 9; k++) { const tp = this.#orbitPt(this.ang - (k * 0.1 * RA) / this.ra, this.ra); trail.push(this.#px(tp[0], tp[1], tp[2])); }
    // the planet turns clockwise, the same way the moon goes round
    const er = (1 - 0.2 * this.th) * (1 + 0.2 * this.lvl) * P.es, c = Math.cos(-this.rot), s = Math.sin(-this.rot);
    const Pt = er < 0.02 ? [] : PLANET.map(([x, y, z]) => {
      const x1 = x * c + z * s, z1 = -x * s + z * c, j = er * (1 + 0.05 * this.lvl * Math.sin(this.time * 14 + x * 9));
      return this.#px(x1 * j, y * j, z1 * j);
    });
    return { RP, main: RP.filter((x) => !x.q.stray), M, mz: mc[2], trail, Pt, er };
  }

  // One layer: the ink layer is a faint, slightly wider deep-violet copy drawn normally (it gives the avatar body on
  // light backgrounds and vanishes into the glow on dark ones); the glow layer adds light on top.
  #layer(S, L) {
    const { g } = this, thinking = this.mode === 'thinking' && this.phase === 'avatar';
    g.globalCompositeOperation = L.add ? 'lighter' : 'source-over';
    const A = (a) => lvl(Math.min(1, a * L.a));
    const ring = (front) => {
      const lines = batch(), dots = { light: batch(), acc: batch() };
      for (let i = 0; i < S.main.length; i++) {
        const a = S.main[i], b = S.main[(i + 1) % S.main.length];
        if (!a.on || !b.on || (a.p[2] > 0) !== front) continue;
        const d = (a.p[2] / this.ra + 1) / 2;
        lines[A((thinking ? 0.1 : 0.07) + 0.2 * d)].push(a.p[0], a.p[1], b.p[0], b.p[1]);
      }
      for (const { q, p, on } of S.RP) {
        if (!on || (p[2] > 0) !== front) continue;
        const d = (p[2] / this.ra + 1) / 2;
        dots[q.big ? 'acc' : 'light'][A((q.stray ? 0.16 : 0.26) + 0.55 * d)].push(p[0], p[1], (q.big ? 2.2 : q.stray ? 0.92 : 1.32) * p[3] * L.s);
      }
      strokeBatches(g, lines, L.pal.light, 0.8 * L.s); fillBatches(g, dots.light, L.pal.light); fillBatches(g, dots.acc, L.pal.acc);
    };
    const moon = () => {
      if (!S.M.length) return;
      const tr = batch(); S.trail.forEach((q, k) => tr[A(0.34 - k * 0.034)].push(q[0], q[1], (2.8 - k * 0.22) * L.s));
      fillBatches(g, tr, L.pal.light);
      g.lineWidth = 0.6 * L.s; g.strokeStyle = col(L.pal.light, Math.min(1, 0.26 * L.a)); g.beginPath();
      for (const [i, j] of MLINKS) { g.moveTo(S.M[i][0], S.M[i][1]); g.lineTo(S.M[j][0], S.M[j][1]); }
      g.stroke();
      for (const [color, accent] of [[L.pal.light, false], [L.pal.acc, true]]) {
        g.fillStyle = col(color, Math.min(1, 0.85 * L.a)); g.beginPath();
        S.M.forEach((a, i) => { if ((i % 9 === 0) !== accent) return; const r = 1.1 * a[3] * L.s; g.moveTo(a[0] + r, a[1]); g.arc(a[0], a[1], r, 0, TAU); });
        g.fill();
      }
    };
    const planet = () => {
      if (!S.Pt.length) return;
      const { Pt, er } = S, lines = batch();
      for (const [i, j] of PLINKS) { const a = Pt[i], b = Pt[j], d = ((a[2] + b[2]) / (2 * er) + 1) / 2; lines[A(0.04 + 0.3 * d)].push(a[0], a[1], b[0], b[1]); }
      strokeBatches(g, lines, L.pal.base, 0.7 * L.s);
      const dots = { base: batch(), light: batch(), acc: batch() }, glows = { base: [], light: [], acc: [] };
      Pt.forEach((a, i) => {
        const d = (a[2] / er + 1) / 2, tw = 0.75 + 0.25 * Math.sin(this.time * 2 + TWINKLE[i]);
        const key = SPARK[i] ? 'acc' : d > 0.55 ? 'light' : 'base', rad = (SPARK[i] ? 1.9 : 1.3) * (0.6 + d) * a[3] * Math.min(1, er) * L.s;
        dots[key][A((0.25 + 0.75 * d) * tw)].push(a[0], a[1], rad);
        if (L.add && d > 0.8 && i % 5 === 0) glows[key].push(a[0], a[1], rad * 4);
      });
      fillBatches(g, dots.base, L.pal.base); fillBatches(g, dots.light, L.pal.light); fillBatches(g, dots.acc, L.pal.acc);
      for (const key of ['light', 'acc', 'base']) {
        const G = glows[key]; if (!G.length) continue;
        g.fillStyle = col(L.pal[key], 0.08); g.beginPath();
        for (let k = 0; k < G.length; k += 3) { g.moveTo(G[k] + G[k + 2], G[k + 1]); g.arc(G[k], G[k + 1], G[k + 2], 0, TAU); }
        g.fill();
      }
    };
    ring(false); if (S.mz <= 0) moon();
    planet();
    ring(true); if (S.mz > 0) moon();
    g.globalCompositeOperation = 'source-over';
  }

  #draw(P) {
    const { g } = this, dpr = (window.devicePixelRatio || 1) * this.scale;
    if (this.cv.width !== Math.round(CW * dpr)) { this.cv.width = Math.round(CW * dpr); this.cv.height = Math.round(CH * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); // (scaled for the website: the scene is drawn at CSS size x scale)
    g.clearRect(0, 0, CW, CH);
    if (this.phase === 'closed') return;
    const S = this.#scene(P);
    this.#layer(S, INK_LAYER);
    this.#layer(S, GLOW_LAYER);
    if (P.dot) { g.fillStyle = col(LIGHT, 0.95); g.beginPath(); g.arc(CX, CY, 2.2, 0, TAU); g.fill(); }
  }

  #frame(now) {
    // hidden: nothing to draw once cleared; idle (just slowly turning): about 30 frames a second, it looks the same
    const calm = this.phase === 'avatar' && this.mode !== 'thinking' && this.mode !== 'talking' && this.th < 0.01 && this.lvl < 0.01;
    if ((this.phase === 'closed' && this.cleared) || (calm && (this.skip = !this.skip))) { requestAnimationFrame((n) => this.#frame(n)); return; }
    const t0 = performance.now();
    try { this.#step(now); this.cleared = this.phase === 'closed'; } finally { const Pf = (window.__perf ??= {}); Pf.avatarMs = (Pf.avatarMs ?? 0) + performance.now() - t0; Pf.avatarFrames = (Pf.avatarFrames ?? 0) + 1; }
    requestAnimationFrame((n) => this.#frame(n));
  }
  #step(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.t += dt; this.time += dt;
    const thinking = this.mode === 'thinking' && this.phase === 'avatar', talking = this.mode === 'talking' && this.phase === 'avatar';
    const home = (v, rest) => v + (rest + Math.round((v - rest) / TAU) * TAU - v) * Math.min(1, dt * 2);
    this.th += ((thinking ? 1 : 0) - this.th) * Math.min(1, dt * 3); this.ra = RA * (1 - 0.4 * this.th);
    this.speed += ((thinking ? TAU / 1.75 : TAU / 14) - this.speed) * Math.min(1, dt * 3);
    this.ang += this.speed * dt; this.rot += dt * (thinking ? 0.9 : 0.25);
    if (thinking) { this.ax += dt * 1.54; this.ay += dt * 1.05; this.az += dt * 0.7; this.dash += dt * 1.25; }
    else { this.ax = home(this.ax, 0); this.ay = home(this.ay, 0); this.az = home(this.az, REST_Z); this.dash += dt * 0.09; }
    const raw = talking ? clamp(this.levelOf()) : 0;
    this.lvl += (raw - this.lvl) * Math.min(1, dt * (raw > this.lvl ? 22 : 9));

    if (this.phase === 'avatar') this.#draw(FULL);
    else if (this.phase === 'opening') { const p = this.t / 1.4; this.#draw(openP(Math.min(1, p))); if (p >= 1) this.phase = 'avatar'; }
    else if (this.phase === 'closing') {
      const q = this.t / 0.9; this.ang += dt * 10 * Math.min(1, q); this.#draw(closeP(Math.min(1, q)));
      if (q >= 1) { this.phase = 'closed'; this.onClosed?.(); }
    } else this.#draw(FULL);
  }
}
