export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const icon = (name) => `<svg class="i" aria-hidden="true"><use href="#i-${name}"/></svg>`;
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Số kiểu Việt Nam: dấu phẩy thập phân, dấu trừ thật. */
export function num(x, digits = 2) {
  const v = Math.abs(x) < 10 ** -digits / 2 ? 0 : x;
  return v.toFixed(digits).replace('.', ',').replace('-', '−');
}

const NS = 'http://www.w3.org/2000/svg';
export function svgEl(parent, tag, attrs = {}, text) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}
