// ORBIT's avatar in the About section: it launches when you scroll to it, and thinks (the orbit tumbles) while hovered.
import { Avatar } from './assets/avatar.js';
const box = document.querySelector('.about-avatar');
if (box) {
  const scale = () => (innerWidth < 780 ? 1 : 1.75);
  const av = new Avatar(box.querySelector('canvas'), { scale: scale() });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { av.phase = 'avatar'; }
  else new IntersectionObserver(([e], o) => { if (e.isIntersecting) { av.open(); o.disconnect(); } }, { threshold: 0.25 }).observe(box);
  box.addEventListener('mouseenter', () => av.setMode('thinking'));
  box.addEventListener('mouseleave', () => av.setMode('idle'));
  addEventListener('resize', () => { const s = scale(); if (s !== av.scale) { av.scale = s; av.cv.style.width = 216 * s + 'px'; av.cv.style.height = 192 * s + 'px'; av.cv.width = 0; } });
}
