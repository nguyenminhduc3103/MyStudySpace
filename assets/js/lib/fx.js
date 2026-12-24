// Hiệu ứng dùng chung. Tất cả tự tắt khi máy bật "giảm chuyển động".
import { calm } from './dom.js';

export function countUp(el, to, format, ms = 900) {
  if (calm()) { el.textContent = format(to); return; }
  const t0 = performance.now();
  const step = (t) => {
    const p = Math.min(1, (t - t0) / ms);
    el.textContent = format(to * (1 - (1 - p) ** 3));
    if (p < 1 && el.isConnected) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function confetti(origin) {
  if (calm()) return;
  const cv = document.createElement('canvas');
  cv.className = 'confetti';
  cv.width = innerWidth; cv.height = innerHeight;
  document.body.append(cv);
  const ctx = cv.getContext('2d');
  const colors = ['#ffc629', '#4a5cff', '#ff7050', '#12b3a3'];
  const r = origin.getBoundingClientRect();
  const x0 = r.left + r.width / 2;
  const y0 = Math.min(innerHeight * 0.7, Math.max(120, r.top + r.height / 2));
  const bits = Array.from({ length: 110 }, (_, i) => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
    const v = 7 + Math.random() * 11;
    return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, w: 6 + Math.random() * 6, spin: Math.random() * 6, c: colors[i % 4] };
  });
  let last = performance.now(); let life = 0;
  const frame = (t) => {
    const dt = Math.min(2, (t - last) / 16.7); last = t; life += dt;
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.globalAlpha = Math.max(0, Math.min(1, (120 - life) / 30));
    for (const b of bits) {
      b.vy += 0.32 * dt; b.vx *= 0.985 ** dt; b.x += b.vx * dt; b.y += b.vy * dt; b.spin += 0.14 * dt;
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.spin); ctx.scale(1, Math.cos(b.spin * 1.7));
      ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.w / 4, b.w, b.w / 2); ctx.restore();
    }
    if (life < 120) requestAnimationFrame(frame); else cv.remove();
  };
  requestAnimationFrame(frame);
}

/** Đổi nội dung với chuyển cảnh mượt; trình duyệt cũ thì đổi thẳng. */
export function transition(update, kind = 'page') {
  if (!document.startViewTransition || calm()) { update(); return Promise.resolve(); }
  document.documentElement.dataset.vt = kind;
  const vt = document.startViewTransition(update);
  // Bị lượt chuyển cảnh sau cắt ngang là bình thường
  vt.ready.catch(() => {});
  vt.finished.finally(() => { delete document.documentElement.dataset.vt; }).catch(() => {});
  return vt.updateCallbackDone;
}

export function toggleTheme(btn) {
  const root = document.documentElement;
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const r = btn.getBoundingClientRect();
  root.style.setProperty('--vx', `${r.left + r.width / 2}px`);
  root.style.setProperty('--vy', `${r.top + r.height / 2}px`);
  transition(() => {
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('mss-theme', root.dataset.theme); } catch { /* bỏ qua */ }
  }, 'theme');
}
