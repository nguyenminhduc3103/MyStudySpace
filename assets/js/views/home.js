import { $, esc, icon, svgEl, calm } from '../lib/dom.js';
import { dayRatio, totalRatio, nextUp, streak, answerStats, lessonDone } from '../lib/store.js';
import { countUp } from '../lib/fx.js';

// Lộ trình vẽ như một đường training loss: càng học, loss càng xuống.
const loss = (x) => 0.1 + 0.9 * Math.exp(-2.9 * x)
  + (Math.sin(x * 71) + Math.sin(x * 113 + 1) * 0.7) * 0.026 * Math.exp(-1.7 * x);

function drawCurve(svg, course) {
  const W = svg.clientWidth; const H = svg.clientHeight;
  if (!W) return;
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const small = W < 640;
  const L = small ? 22 : Math.max(40, W * 0.05); const R = W - (small ? 22 : Math.max(40, W * 0.05));
  const top = small ? 26 : 50; const bot = H - (small ? 52 : 74);
  const N = course.days.length;
  const X = (x) => L + x * (R - L);
  const Y = (x) => bot - loss(x) * (bot - top);
  const at = (i) => i / N; // mốc đầu ngày thứ i+1
  const line = (from, to) => {
    let d = '';
    const steps = Math.max(2, Math.round((to - from) * 260));
    for (let k = 0; k <= steps; k++) { const x = from + ((to - from) * k) / steps; d += `${k ? 'L' : 'M'}${X(x).toFixed(1)} ${Y(x).toFixed(1)}`; }
    return d;
  };
  const p = totalRatio();

  // Dải phase dưới trục
  course.phases.forEach((ph, i) => {
    const a = X(at(ph.days[0] - 1)); const b = X(at(ph.days.at(-1)));
    svgEl(svg, 'rect', { x: a + 2, y: bot + 26, width: b - a - 4, height: 6, rx: 3, fill: `var(--p${i + 1})` });
    if (!small) svgEl(svg, 'text', { x: a + 2, y: bot + 52, class: 'c-phase' }, i > 1 ? ['Inference', 'Dự án cuối'][i - 2] : ph.title);
  });

  svgEl(svg, 'path', { d: `${line(0, 1)}L${X(1)} ${bot}L${X(0)} ${bot}Z`, class: 'c-area' });
  svgEl(svg, 'path', { d: line(0, 1), class: 'c-rest' });
  const done = svgEl(svg, 'path', { d: line(0, Math.max(p, 0.004)), class: 'c-done' });
  if (!small) svgEl(svg, 'text', { x: X(0) + 30, y: top - 6, class: 'c-axis' }, 'loss');

  course.days.forEach((d, i) => {
    const x = at(i + 0.5); const r = dayRatio(d);
    const a = svgEl(svg, 'a', { href: `#/day/${d.n}`, class: `c-day${r === 1 ? ' done' : ''}`, 'aria-label': `Ngày ${d.n}: ${d.title}` });
    svgEl(a, 'title', {}, `Ngày ${d.n}: ${d.title}`);
    svgEl(a, 'rect', { x: X(at(i)), y: top - 20, width: (R - L) / N, height: bot - top + 44, fill: 'transparent' });
    svgEl(a, 'line', { x1: X(x), x2: X(x), y1: Y(x), y2: bot, class: 'c-stem' });
    svgEl(a, 'circle', { cx: X(x), cy: Y(x), r: small ? 5 : 7 });
    svgEl(a, 'text', { x: X(x), y: bot + 17, 'text-anchor': 'middle' }, d.n);
  });

  const g = svgEl(svg, 'g', { class: 'c-head' });
  svgEl(g, 'circle', { r: 11, class: 'c-pulse' });
  svgEl(g, 'circle', { r: small ? 9 : 11, class: 'c-dot' });
  const len = done.getTotalLength();
  const put = (t) => { const q = done.getPointAtLength(len * t); g.setAttribute('transform', `translate(${q.x} ${q.y})`); done.style.strokeDasharray = `${len * t} ${len}`; };
  return { put };
}

const status = (r, isNext) => (r === 1 ? 'Đã xong' : isNext ? 'Đang học' : r > 0 ? 'Đang dở' : '');

export function homeView(course) {
  const up = nextUp(); const p = totalRatio(); const st = answerStats();
  const go = up && (up.lesson ? { href: `#/lesson/${up.lesson.id}`, t: up.lesson.title } : { href: `#/day/${up.day.n}`, t: `Ngày ${up.day.n}: ${up.day.title}` });

  const card = (d) => {
    const r = dayRatio(d); const isNext = up?.day === d;
    return `<a class="dcard ${r === 1 ? 'done' : ''} ${isNext ? 'now' : ''}" href="#/day/${d.n}">
      <span class="dn" style="--r:${r}"><b>${r === 1 ? icon('check') : d.n}</b></span>
      <span class="dt"><strong>${esc(d.title)}</strong><small>${[`Ngày ${d.n}`, d.lessons.length ? `${d.lessons.filter((l) => lessonDone(l.id)).length}/${d.lessons.length} bài` : '', status(r, isNext)].filter(Boolean).join(' · ')}</small></span></a>`;
  };

  return {
    title: '',
    html: `<section class="hero">
      <div class="hero-in">
        <div class="hero-txt">
          <h1>${esc(course.title)}</h1>
          <p>${esc(course.subtitle)}. Mỗi bài học xong kéo đường loss xuống thêm một đoạn.</p>
          ${go ? `<a class="btn sun big" href="${go.href}"><span><small>Học tiếp</small>${esc(go.t)}</span>${icon('next')}</a>` : '<p class="fin">Bạn đã học hết lộ trình. Giờ là lúc ôn lại và làm dự án.</p>'}
        </div>
      </div>
      <svg class="curve" role="group" aria-label="Lộ trình 14 ngày dạng đường loss giảm dần"></svg>
    </section>
    <section class="stats page">
      <div><b id="sPct">0%</b><span>lộ trình đã xong</span></div>
      <div><b>${st.right}/${st.answered}</b><span>câu quiz trả lời đúng</span></div>
      <div><b>${streak()}</b><span>ngày học liên tiếp</span></div>
    </section>
    <section class="phases page">${course.phases.map((ph, i) => `<div class="phase" style="--pc:var(--p${i + 1})">
      <div class="dgrid"><header><h2>${esc(ph.title)}</h2><p>Phase ${i + 1}, ngày ${ph.days[0]}–${ph.days.at(-1)}</p></header>
        ${ph.days.map((n) => card(course.days[n - 1])).join('')}</div></div>`).join('')}
    </section>`,
    mount(root) {
      const svg = $('.curve', root); let played = calm(); let raf;
      const ro = new ResizeObserver(() => {
        const c = drawCurve(svg, course);
        if (!c) return;
        cancelAnimationFrame(raf);
        if (played) { c.put(1); return; }
        const t0 = performance.now();
        const step = (t) => {
          const k = Math.max(0, Math.min(1, (t - t0 - 250) / 1500));
          c.put(Math.max(0.001, 1 - (1 - k) ** 3));
          if (k < 1) raf = requestAnimationFrame(step); else played = true;
        };
        c.put(0.001);
        raf = requestAnimationFrame(step);
      });
      ro.observe(svg);
      countUp($('#sPct', root), p * 100, (v) => `${Math.round(v)}%`, 1500);
      return () => { ro.disconnect(); cancelAnimationFrame(raf); };
    },
  };
}
