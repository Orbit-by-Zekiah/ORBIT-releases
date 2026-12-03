// ORBIT website: nav, a light plexus (hero only, plus one still drawing), the latest release, and the marketplace preview.
(() => {
  const REPO = 'Orbit-by-Zekiah/ORBIT-releases';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- nav ---------- */
  const nav = $('.nav'), menu = $('.menu-btn'), links = $('.links');
  addEventListener('scroll', () => nav.classList.toggle('scrolled', scrollY > 8), { passive: true });
  const setMenu = (open) => { links.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.setAttribute('aria-label', open ? 'Close menu' : 'Open menu'); };
  menu.addEventListener('click', () => setMenu(!links.classList.contains('open')));
  links.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- reveal on scroll ---------- */
  const revealEls = $$('.sec-head, .about-card, .about-split, .feat, .release-main, .install, .submit, .credit-card');
  revealEls.forEach((el) => el.classList.add('reveal'));
  const ro = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } }), { threshold: 0.12 });
  revealEls.forEach((el) => ro.observe(el));

  /* ---------- plexus ---------- */
  // points drifting in a soft field, joined by lines when close; violet with a few magenta and mint points, like the avatar
  function plexus(canvas, { count, link, speed, still }) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, pts = [], raf = 0, running = false;
    const cols = ['150,95,240', '150,95,240', '235,200,255', '255,95,162', '92,242,181'];
    const size = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), r = canvas.getBoundingClientRect();
      w = r.width; h = r.height; canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(count * Math.min(1, (w * h) / (1200 * 700)) + count * 0.25);
      pts = Array.from({ length: n }, (_, i) => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - .5) * speed, vy: (Math.random() - .5) * speed, c: cols[i % cols.length], r: Math.random() * 1.4 + .6 }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      }
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < link) { ctx.strokeStyle = `rgba(150,95,240,${(1 - d / link) * .45})`; ctx.lineWidth = .7; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (const p of pts) { ctx.fillStyle = `rgba(${p.c},.9)`; ctx.shadowColor = `rgba(${p.c},.9)`; ctx.shadowBlur = 6; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); }
      ctx.shadowBlur = 0;
    };
    const loop = () => { draw(); raf = requestAnimationFrame(loop); };
    const start = () => { if (running || still || reduce) return; running = true; loop(); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };
    size(); draw();
    // only animates while on screen and the tab is visible, so the page stays light
    new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop())).observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { size(); draw(); }, 150); });
  }
  const hero = $('.hero .plexus'); if (hero) plexus(hero, { count: 80, link: 140, speed: .18 });
  const still = $('.plexus-still'); if (still) plexus(still, { count: 80, link: 105, speed: 0, still: true });

  /* ---------- latest release from GitHub (falls back to what's in the page) ---------- */
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((rel) => {
      if (!rel?.tag_name) return;
      const v = rel.tag_name.startsWith('v') ? rel.tag_name : 'v' + rel.tag_name;
      // only replace the page's version with a newer one (the page can be ahead while a release is being made)
      const num = (t) => (t.match(/\d+/g) || []).map(Number), cur = num($('[data-version]')?.textContent || ''), got = num(v);
      const newer = got.some((n, i) => n !== (cur[i] ?? 0)) && got.findIndex((n, i) => n !== (cur[i] ?? 0)) === got.findIndex((n, i) => n > (cur[i] ?? 0));
      if (!newer) return;
      $$('[data-version]').forEach((el) => { el.textContent = v; });
      if (rel.published_at) { const d = new Date(rel.published_at); $$('[data-date]').forEach((el) => { el.textContent = d.toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' }); }); }
    })
    .catch(() => {});

  /* ---------- marketplace: real plugins from plugins/plugins.json, then "coming soon" placeholders ---------- */
  const IC = {
    plug: '<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
    music: '<path d="M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM20 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z"/>',
    cal: '<path d="M4 6h16v14H4zM4 10h16M9 3v4M15 3v4"/>',
    cube: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12L4 7.5"/>',
    git: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="9" r="2"/><path d="M6 8v8M18 11c0 3-4 3-6 5"/>',
    broom: '<path d="M14 4l6 6M12 6l6 6-6 6H6v-6z"/>',
    note: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',
    folder: '<path d="M3 7h7l2 2h9v10H3z"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    film: '<path d="M4 5h16v14H4zM8 5v14M16 5v14M4 9h4M4 15h4M16 9h4M16 15h4"/>',
    doc: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 12h7M9 16h7"/>',
    check: '<path d="M5 12l5 5L20 7"/>',
    robot: '<path d="M6 8h12v10H6zM12 4v4M9 12h.01M15 12h.01M9 15h6M3 12v3M21 12v3"/>',
  };
  let LIVE = []; // filled from plugins/plugins.json (plugins and agents)
  const ITEMS = [
    { kind: 'plugin', name: 'Spotify Remote', by: 'ORBIT', ic: 'music', text: 'Play, skip and queue songs by voice, and show what\'s playing on the planet.' },
    { kind: 'plugin', name: 'Calendar Sync', by: 'ORBIT', ic: 'cal', text: 'Read and add events from your calendar; routines can start from your schedule.' },
    { kind: 'plugin', name: 'Blender Bridge', by: 'ORBIT', ic: 'cube', text: 'Drive Blender from a chat: build scenes, render and save, with steps you can watch.' },
    { kind: 'plugin', name: 'GitHub Desk', by: 'Community', ic: 'git', text: 'Pull requests, issues and CI in a desk beside your chat.' },
    { kind: 'skill', name: '/clean-up', by: 'ORBIT', ic: 'broom', text: 'Finds temp files and big leftovers, then asks before anything goes to the Recycle Bin.' },
    { kind: 'skill', name: '/organize-files', by: 'ORBIT', ic: 'folder', text: 'Proposes a folder plan for any folder and moves files only after you approve.' },
    { kind: 'skill', name: '/morning-brief', by: 'ORBIT', ic: 'note', text: 'Your day in one card: weather, calendar, reminders and what ORBIT did overnight.' },
    { kind: 'skill', name: '/skill-creator', by: 'ORBIT', ic: 'spark', text: 'Interviews you, then writes a new skill, plugin or desk for ORBIT.' },
  ];
  const market = $('.market'), empty = $('.market-empty'), q = $('.search input');
  let cat = 'all';
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const render = () => {
    const term = q.value.trim().toLowerCase();
    const list = [...LIVE, ...ITEMS].filter((it) => (cat === 'all' || it.kind === cat) && (!term || (it.name + ' ' + it.text + ' ' + it.by + ' ' + (it.skills || []).join(' ')).toLowerCase().includes(term)));
    market.innerHTML = list.map((it, i) => `
      <article class="item ${it.kind}${it.file ? ' live' : ''}" style="animation-delay:${i * 40}ms">
        <div class="item-top"><span class="item-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[it.ic] || IC.plug}</svg></span>
          <div><h3>${esc(it.name)}</h3><span class="by">by ${esc(it.by)}</span></div></div>
        <p>${esc(it.text)}</p>
        ${it.kind === 'agent' && it.tools ? `<div class="chips">${[it.model, ...it.tools].filter(Boolean).map((k) => `<span>${esc(k)}</span>`).join('')}</div>` : it.skills ? `<div class="chips">${it.skills.map((k) => `<span>/${esc(k)}</span>`).join('')}</div>` : ''}
        <div class="item-foot"><span class="kind">${it.kind}${it.version ? ' · v' + esc(it.version) : ''}</span>${it.file ? `<a class="get" href="${esc(it.file)}" download>Download <em>${esc(it.size || '')}</em></a>` : '<span class="soon">Coming soon</span>'}</div>
      </article>`).join('') + (list.length && !term ? `<article class="item placeholder"><p>More plugins, agents and skills<br>on the way</p></article>` : '');
    empty.hidden = list.length > 0;
  };
  $$('.seg button').forEach((b) => b.addEventListener('click', () => {
    cat = b.dataset.cat;
    $$('.seg button').forEach((x) => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-selected', on); });
    render();
  }));
  q.addEventListener('input', render);
  render();
  fetch('plugins/plugins.json').then((r) => (r.ok ? r.json() : null)).then((j) => { LIVE = [...(j?.plugins || []), ...(j?.agents || []).map((a) => ({ ...a, kind: 'agent' }))].map((p) => ({ ...p, ic: p.icon })); render(); }).catch(() => {});
})();
