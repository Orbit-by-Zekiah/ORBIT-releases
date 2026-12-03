// ORBIT's icon, alive: the "Ring O", a plexus ring of points and threads with a pink orb travelling around it.
// Lit from the top left (bright lilac), fading to deep violet at the bottom right, turning slowly. One small canvas,
// no libraries; it pauses when off screen or hidden, and draws one still frame for reduced motion.
// Use: <canvas data-ringo></canvas> (add data-tile for the rounded app-icon tile behind it). Shared by the desk and the website.
(() => {
  const TAU = Math.PI * 2;
  const mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const BRIGHT = [244, 234, 255], MID = [176, 128, 248], DIM = [92, 52, 186], PINK = [255, 95, 162];
  // a fixed pseudo-random sequence, so every Ring O looks the same
  const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

  class RingO {
    constructor(cv, { tile = cv.hasAttribute('data-tile'), speed = 1 } = {}) {
      this.cv = cv; this.g = cv.getContext('2d'); this.tile = tile; this.speed = speed; this.t = Math.random() * 10;
      const r = rnd(7), N = 140, M = 120; this.nodes = [];
      for (let i = 0; i < N; i++) this.nodes.push({ a: (i / N) * TAU + (r() - 0.5) * 0.05, d: (r() - 0.5) * 0.07, w: 0.6 + r() * 1.4, p: r() * TAU, s: 1.2 + r() * 1.4, pink: r() < 0.05 });
      for (let i = 0; i < M; i++) this.nodes.push({ a: r() * TAU, d: (r() < 0.5 ? -1 : 1) * (0.05 + r() * 0.07), w: 0.4 + r() * 1.2, p: r() * TAU, s: 0.7 + r() * 1.1, pink: r() < 0.04 });
      this.still = matchMedia?.('(prefers-reduced-motion: reduce)').matches; this.on = true; this.last = 0;
      new ResizeObserver(() => this.#size()).observe(cv); this.#size();
      if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { this.on = e.isIntersecting; if (this.on) this.#loop(); }).observe(cv);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.#loop(); });
      this.#loop();
    }
    #size() { const r = this.cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); this.W = Math.max(1, Math.round(r.width * k)); this.H = Math.max(1, Math.round(r.height * k)); this.cv.width = this.W; this.cv.height = this.H; this.k = k; this.#draw(); }
    #loop() {
      if (this.raf || this.still) return this.#draw();
      const step = (now) => { this.raf = 0; if (!this.on || document.hidden) return; const dt = Math.min(0.05, (now - (this.last || now)) / 1000); this.last = now; this.t += dt * this.speed; this.#draw(); this.raf = requestAnimationFrame(step); };
      this.last = 0; this.raf = requestAnimationFrame(step);
    }
    #draw() {
      const g = this.g, W = this.W, H = this.H, S = Math.min(W, H), cx = W / 2, cy = H / 2, R = S * (this.tile ? 0.33 : 0.4), t = this.t;
      g.clearRect(0, 0, W, H);
      if (this.tile) { // the app icon's rounded tile
        const s = S, x = cx - s / 2, y = cy - s / 2, rr = s * 0.22, bg = g.createRadialGradient(cx, cy - s * 0.08, 0, cx, cy, s * 0.7);
        bg.addColorStop(0, '#1c1036'); bg.addColorStop(1, '#0b0716'); g.fillStyle = bg; g.beginPath(); g.roundRect(x, y, s, s, rr); g.fill();
      }
      const halo = g.createRadialGradient(cx, cy, R * 0.75, cx, cy, R * 1.35); halo.addColorStop(0, 'rgba(150,95,240,0)'); halo.addColorStop(0.5, 'rgba(150,95,240,0.18)'); halo.addColorStop(1, 'rgba(150,95,240,0)');
      g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, R * 1.35, 0, TAU); g.fill();
      const spin = t * 0.12, light = -2.35; // light from the top left
      const pts = this.nodes.map((n) => {
        const a = n.a + spin, rad = R * (1 + n.d + Math.sin(t * n.s + n.p) * 0.018);
        const lit = 0.5 + 0.5 * Math.cos(a - light);
        return { x: cx + Math.cos(a) * rad, y: cy + Math.sin(a) * rad, lit, n };
      });
      // threads between near points
      const near = R * 0.17, near2 = near * near; g.lineWidth = Math.max(0.6, S / 420);
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const p = pts[i], q = pts[j], dx = p.x - q.x, dy = p.y - q.y, d2 = dx * dx + dy * dy; if (d2 > near2) continue;
        const lit = (p.lit + q.lit) / 2, c = lit > 0.5 ? mix(MID, BRIGHT, (lit - 0.5) * 2) : mix(DIM, MID, lit * 2);
        g.strokeStyle = `rgba(${c},${(1 - Math.sqrt(d2) / near) * (0.3 + lit * 0.65)})`; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(q.x, q.y); g.stroke();
      }
      // points
      for (const p of pts) {
        const tw = 0.75 + 0.25 * Math.sin(t * 2.2 + p.n.p), c = p.n.pink ? PINK : p.lit > 0.5 ? mix(MID, BRIGHT, (p.lit - 0.5) * 2) : mix(DIM, MID, p.lit * 2);
        g.fillStyle = `rgba(${c},${(0.5 + p.lit * 0.5) * tw})`; g.beginPath(); g.arc(p.x, p.y, (p.n.w * S) / 220 * (p.n.pink ? 1.5 : 1), 0, TAU); g.fill();
      }
      // the pink orb, with a short fading trail along the ring
      const oa = -0.62 + t * 0.55 + spin;
      for (let k = 14; k >= 1; k--) { const a = oa - k * 0.035, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; g.fillStyle = `rgba(255,95,162,${0.22 * (1 - k / 15)})`; g.beginPath(); g.arc(x, y, S * 0.012 * (1 - k / 18), 0, TAU); g.fill(); }
      const ox = cx + Math.cos(oa) * R, oy = cy + Math.sin(oa) * R, glow = g.createRadialGradient(ox, oy, 0, ox, oy, S * 0.07);
      glow.addColorStop(0, 'rgba(255,95,162,0.75)'); glow.addColorStop(0.35, 'rgba(255,95,162,0.25)'); glow.addColorStop(1, 'rgba(255,95,162,0)');
      g.fillStyle = glow; g.beginPath(); g.arc(ox, oy, S * 0.07, 0, TAU); g.fill();
      g.fillStyle = '#ff5fa2'; g.beginPath(); g.arc(ox, oy, S * 0.024, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,230,240,0.95)'; g.beginPath(); g.arc(ox - S * 0.006, oy - S * 0.006, S * 0.01, 0, TAU); g.fill();
    }
  }
  globalThis.RingO = RingO;
  const mount = () => document.querySelectorAll('canvas[data-ringo]').forEach((c) => { if (!c.ringo) c.ringo = new RingO(c); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
