// Mô phỏng tương tác. Bài học gọi bằng ":::widget <tên>".
// Mỗi widget: (el) => void | hàm dọn dẹp. Màu lấy từ biến CSS nên tự đổi theo sáng/tối.
import { $, $$, esc, num, svgEl, calm } from './lib/dom.js';

const sigmoid = (x) => 1 / (1 + Math.exp(-x));
let uid = 0;

function sliders(defs) {
  return `<div class="ctl">${defs.map((d) => { d.id = `w${++uid}`; return `<label for="${d.id}"><span>${d.label}</span><input type="range" id="${d.id}" data-k="${d.k}" min="${d.min}" max="${d.max}" step="${d.step}" value="${d.v}"><output for="${d.id}"></output></label>`; }).join('')}</div>`;
}
function readSliders(el, defs) {
  const out = {};
  for (const d of defs) {
    const i = $(`#${d.id}`, el); out[d.k] = Number(i.value);
    i.nextElementSibling.textContent = d.f ? d.f(out[d.k]) : num(out[d.k], d.dg ?? 2);
    i.style.setProperty('--f', `${((out[d.k] - d.min) / (d.max - d.min)) * 100}%`);
  }
  return out;
}
const facts = (xs) => xs.map(([t, v, hi]) => `<div class="${hi ? 'hi' : ''}"><span>${t}</span><b>${v}</b></div>`).join('');

/** Khung chung: thanh kéo + hình + con số; vẽ lại khi kéo hoặc đổi cỡ. */
function interactive(el, { title, defs = [], h, extra = '', note = '', label, draw }) {
  el.innerHTML = `<figcaption>${title}</figcaption>${sliders(defs)}${extra}${h ? `<svg class="plot" style="height:${h}px" role="img" aria-label="${esc(label)}"></svg>` : ''}<div class="facts"></div>${note ? `<p class="note">${note}</p>` : ''}`;
  const svg = $('.plot', el);
  const run = () => draw({ v: readSliders(el, defs), svg, W: svg?.clientWidth || 0, H: h, facts: (xs) => { $('.facts', el).innerHTML = facts(xs); } });
  el.addEventListener('input', run);
  if (!svg) { run(); return { run, stop() {} }; }
  const ro = new ResizeObserver(() => { if (svg.clientWidth) { svg.setAttribute('viewBox', `0 0 ${svg.clientWidth} ${h}`); run(); } });
  ro.observe(svg);
  return { run, stop: () => ro.disconnect() };
}

/** Biểu đồ cột; giữ lại các rect cũ để cột co giãn mượt khi kéo. */
function bars(svg, W, H, series, { names, range, on = () => true, labelAll = false } = {}) {
  const n = series[0].v.length; const m = series.length;
  const all = series.flatMap((s) => s.v);
  const mx = range ? range[1] : Math.max(0.05, ...all); const mn = range ? range[0] : Math.min(-0.05, ...all);
  const top = 22; const bot = H - 44; const Y = (v) => top + ((mx - v) / (mx - mn)) * (bot - top);
  const gw = W / n; const bw = Math.min(38, (gw - 10) / m);
  const old = $$('rect', svg);
  $$('text, line', svg).forEach((x) => x.remove());
  if (old.length !== n * m) { old.forEach((x) => x.remove()); old.length = 0; }
  svgEl(svg, 'line', { x1: 0, x2: W, y1: Y(0), y2: Y(0), class: 'ax' });
  for (let i = 0; i < n; i++) {
    series.forEach((s, j) => {
      const v = s.v[i]; const x = i * gw + (gw - bw * m) / 2 + j * bw; const show = on(j, i);
      const r = old[i * m + j] || svgEl(svg, 'rect', { rx: 4 });
      r.style.cssText = `x:${x + 1.5}px;y:${show ? Math.min(Y(v), Y(0)) : Y(0)}px;width:${Math.max(2, bw - 3)}px;height:${show ? Math.max(2, Math.abs(Y(v) - Y(0))) : 0}px;fill:var(${s.c})`;
      if (show && (labelAll || j === m - 1)) svgEl(svg, 'text', { x: x + bw / 2, y: v >= 0 ? Y(v) - 6 : Y(v) + 16, 'text-anchor': 'middle', class: 'val' }, num(v, 2));
    });
    svgEl(svg, 'text', { x: i * gw + gw / 2, y: H - 8, 'text-anchor': 'middle', class: 'lab' }, names ? names[i] : `t=${i + 1}`);
  }
}
const legend = (xs) => `<div class="legend">${xs.map(([c, t]) => `<span><i style="background:var(${c})"></i>${t}</span>`).join('')}</div>`;

const W = {};

W['sft-mask'] = (el) => {
  const T = [['<user>', 0], ['Thủ', 0], ['đô', 0], ['Pháp', 0], ['?', 0], ['<asst>', 0], ['Paris', 0.7], ['là', 0.5], ['thủ', 0.9], ['đô', 0.95], ['.', 0.8]];
  const resp = T.filter((t) => t[1]); const avg = resp.reduce((s, t) => s - Math.log(t[1]), 0) / resp.length;
  let on = 6;
  el.innerHTML = `<figcaption>Bấm từng token để xem loss của nó</figcaption><div class="toks">${T.map(([w, p], i) => `<button type="button" data-i="${i}" class="${p ? 'y' : ''}" ${p ? `style="--h:${-Math.log(p)}"` : ''}>${esc(w)}</button>`).join('')}</div>${legend([['--track', 'prompt, bỏ qua'], ['--brand', 'response, có tính loss']])}<div class="facts"></div>`;
  const draw = () => {
    $$('.toks button', el).forEach((b, i) => { b.classList.toggle('on', i === on); b.setAttribute('aria-pressed', i === on); });
    const [w, p] = T[on];
    $('.facts', el).innerHTML = facts(p
      ? [[`Xác suất cho “${esc(w)}”`, num(p)], ['Loss token này', num(-Math.log(p), 3), 1], ['Trung bình cả response', num(avg, 3)]]
      : [[`Nhãn của “${esc(w)}”`, '−100'], ['Loss token này', 'bỏ qua', 1], ['Trung bình cả response', num(avg, 3)]]);
  };
  $('.toks', el).onclick = (e) => { const b = e.target.closest('button'); if (b) { on = Number(b.dataset.i); draw(); } };
  draw();
};

W['rm-loss'] = (el) => interactive(el, {
  title: 'Hiệu điểm càng lớn, loss càng nhỏ', h: 220, label: 'Đường loss theo hiệu điểm',
  defs: [{ k: 'd', label: 'r<sub>w</sub> − r<sub>l</sub>', min: -4, max: 4, step: 0.1, v: 1.5, dg: 1 }],
  draw({ v, svg, W: w, H, facts: put }) {
    const X = (x) => 24 + ((x + 4) / 8) * (w - 48); const Y = (y) => H - 30 - (y / 4.1) * (H - 50);
    const L = (x) => -Math.log(sigmoid(x));
    svg.replaceChildren();
    let d = ''; for (let i = 0; i <= 80; i++) d += `${i ? 'L' : 'M'}${X(-4 + i / 10)} ${Y(L(-4 + i / 10))}`;
    svgEl(svg, 'path', { d: `${d}L${X(4)} ${Y(0)}L${X(-4)} ${Y(0)}Z`, class: 'fill' });
    svgEl(svg, 'line', { x1: 0, x2: w, y1: Y(0), y2: Y(0), class: 'ax' });
    svgEl(svg, 'path', { d, class: 'main' });
    svgEl(svg, 'line', { x1: X(v.d), x2: X(v.d), y1: Y(0), y2: Y(L(v.d)), class: 'drop' });
    svgEl(svg, 'circle', { cx: X(v.d), cy: Y(L(v.d)), r: 9, class: 'knob' });
    [-4, -2, 0, 2, 4].forEach((t) => svgEl(svg, 'text', { x: X(t), y: H - 8, 'text-anchor': 'middle', class: 'lab' }, num(t, 0)));
    put([['Xác suất chosen thắng', num(sigmoid(v.d), 3)], ['Loss', num(L(v.d), 3), 1]]);
  },
}).stop;

W['four-models'] = (el) => {
  const M = [['Policy', 'Sinh câu trả lời', 1], ['Reference', 'Mốc gốc để tính KL', 0], ['Reward', 'Chấm điểm cả câu', 0], ['Value', 'Dự đoán điểm từng token', 1]];
  el.innerHTML = `<figcaption>Hai model được train, hai model đóng băng</figcaption><div class="models">${M.map(([n, d, t]) => `<div class="${t ? 'live' : ''}"><b>${n}</b><span>${d}</span><small>${t ? 'được train' : 'đóng băng'}</small></div>`).join('')}</div>`;
};

W.baseline = (el) => {
  const R = [2, 5, 8, 4];
  const api = interactive(el, {
    title: 'Kéo baseline: câu nào được đẩy lên, câu nào bị kéo xuống?', h: 220, label: 'Tín hiệu R trừ b của bốn câu trả lời',
    defs: [{ k: 'b', label: 'baseline b', min: 0, max: 8, step: 0.25, v: 0 }],
    note: 'Bốn câu trả lời có reward 2, 5, 8 và 4. Trung bình là 4,75.',
    draw({ v, svg, W: w, H, facts: put }) {
      const s = R.map((r) => r - v.b);
      bars(svg, w, H, [{ v: s, c: '--brand' }], { names: R.map((r) => `R = ${r}`), range: [-8, 8] });
      $$('rect', svg).forEach((r, i) => { r.style.fill = s[i] >= 0 ? 'var(--ok)' : 'var(--bad)'; });
      put([['Được đẩy lên', `${s.filter((x) => x > 0).length} câu`, 1], ['Bị kéo xuống', `${s.filter((x) => x < 0).length} câu`]]);
    },
  });
  return api.stop;
};

W['kl-reward'] = (el) => {
  const KL = [0.05, 0.3, 0.02, 0.6, 0.1, 0.08];
  return interactive(el, {
    title: 'Điểm của từng token sau khi trừ KL', h: 230, label: 'Reward từng token',
    defs: [{ k: 'b', label: 'β', min: 0, max: 5, step: 0.05, v: 0.5 }, { k: 'rm', label: 'điểm Reward Model', min: -2, max: 3, step: 0.1, v: 1, dg: 1 }],
    note: 'Dữ liệu minh họa: 6 token. Token 2 và 4 là chỗ policy lệch xa model gốc nhất.',
    draw({ v, svg, W: w, H, facts: put }) {
      const r = KL.map((k, i) => -v.b * k + (i === 5 ? v.rm : 0));
      bars(svg, w, H, [{ v: r, c: '--brand' }], { range: [-3.4, 3.2] });
      $$('rect', svg).forEach((x, i) => { x.style.fill = r[i] >= 0 ? 'var(--brand)' : 'var(--bad)'; });
      const pen = v.b * KL.reduce((a, b) => a + b, 0);
      put([['Phạt KL cả câu', num(-pen)], ['Tổng reward', num(v.rm - pen), 1]]);
    },
  }).stop;
};

W.gae = (el) => {
  const r = [-0.05, -0.1, -0.02, -0.08, 0.96]; const V = [0.4, 0.5, 0.6, 0.7, 0.8]; const T = 5;
  let from = 0; let timer; // from = token sớm nhất đã tính xong
  const api = interactive(el, {
    title: 'GAE cộng dồn các bất ngờ từ cuối câu ngược lên', h: 250, label: 'TD error và advantage theo token',
    defs: [{ k: 'l', label: 'λ', min: 0, max: 1, step: 0.05, v: 0.95 }, { k: 'g', label: 'γ', min: 0.8, max: 1, step: 0.01, v: 1 }],
    extra: `<div class="row"><button type="button" class="btn small" data-run>Chạy từ cuối câu</button></div>${legend([['--brand-lo', 'δ, bất ngờ một bước'], ['--brand', 'A, advantage']])}`,
    note: 'Dữ liệu minh họa: điểm Reward Model là 1 ở token cuối, trừ một ít KL ở mọi token. Value model dự đoán 0,4 rồi tăng dần tới 0,8.',
    draw({ v, svg, W: w, H, facts: put }) {
      const d = r.map((x, t) => x + v.g * (t + 1 < T ? V[t + 1] : 0) - V[t]);
      const A = Array(T); let last = 0;
      for (let t = T - 1; t >= 0; t--) { last = d[t] + v.g * v.l * last; A[t] = last; }
      bars(svg, w, H, [{ v: d, c: '--brand-lo' }, { v: A, c: '--brand' }], { range: [-0.16, 0.34], on: (j, i) => j === 0 || i >= from, labelAll: w > 520 });
      const t = from; const nx = t + 1 < T ? A[t + 1] : 0;
      put([[`A${'₁₂₃₄₅'[t]} = δ + γλ × A kế tiếp`, `${num(d[t])} + ${num(v.g * v.l)} × ${nx < 0 ? `(${num(nx)})` : num(nx)} = ${num(A[t])}`, 1]]);
    },
  });
  $('[data-run]', el).onclick = () => {
    clearInterval(timer); from = T - 1; api.run();
    timer = setInterval(() => { if (from === 0) { clearInterval(timer); return; } from -= 1; api.run(); }, calm() ? 1400 : 1000);
  };
  return () => { clearInterval(timer); api.stop(); };
};

W['ppo-clip'] = (el) => {
  let sign = 1;
  const api = interactive(el, {
    title: 'Đoạn phẳng là chỗ gradient bằng 0', h: 270, label: 'Hàm mục tiêu PPO theo ratio',
    defs: [{ k: 'e', label: 'ε', min: 0.05, max: 0.5, step: 0.01, v: 0.2 }, { k: 'r', label: 'ratio ρ', min: 0, max: 2, step: 0.05, v: 1.5 }],
    extra: '<div class="seg" role="group" aria-label="Dấu của advantage"><button type="button" data-s="1" aria-pressed="true">A = +1, token tốt</button><button type="button" data-s="-1" aria-pressed="false">A = −1, token xấu</button></div>',
    note: 'Nét đứt là ρA khi không chặn. Vùng tô là khoảng cho phép từ 1 − ε đến 1 + ε.',
    draw({ v, svg, W: w, H, facts: put }) {
      const lo = sign > 0 ? 0 : -2.1; const X = (x) => 16 + (x / 2) * (w - 32); const Y = (y) => H - 34 - ((y - lo) / 2.1) * (H - 54);
      const f = (x) => Math.min(x * sign, Math.min(Math.max(x, 1 - v.e), 1 + v.e) * sign);
      svg.replaceChildren();
      svgEl(svg, 'rect', { x: X(1 - v.e), y: 8, width: X(1 + v.e) - X(1 - v.e), height: H - 42, class: 'zone' });
      svgEl(svg, 'line', { x1: 0, x2: w, y1: Y(0), y2: Y(0), class: 'ax' });
      svgEl(svg, 'line', { x1: X(0), y1: Y(0), x2: X(2), y2: Y(2 * sign), class: 'ghostline' });
      svgEl(svg, 'path', { d: [0, 1 - v.e, 1 + v.e, 2].map((x, i) => `${i ? 'L' : 'M'}${X(x)} ${Y(f(x))}`).join(''), class: 'main' });
      svgEl(svg, 'circle', { cx: X(v.r), cy: Y(f(v.r)), r: 9, class: 'knob' });
      [0, 0.5, 1, 1.5, 2].forEach((t) => svgEl(svg, 'text', { x: X(t), y: H - 8, 'text-anchor': t === 0 ? 'start' : t === 2 ? 'end' : 'middle', class: 'lab' }, `ρ=${num(t, t % 1 ? 1 : 0)}`));
      const flat = sign > 0 ? v.r > 1 + v.e : v.r < 1 - v.e;
      put([['L khi có clip', num(f(v.r))], ['Gradient', flat ? 'bằng 0, đã chặn' : 'vẫn học', 1]]);
    },
  });
  $('.seg', el).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; sign = Number(b.dataset.s); $$('.seg button', el).forEach((x) => x.setAttribute('aria-pressed', x === b)); api.run(); };
  return api.stop;
};

W.vram = (el) => {
  const M = [['SFT', 1], ['DPO', 2], ['GRPO', 3], ['PPO-RLHF', 4]];
  el.innerHTML = `<figcaption>Trọng số cần giữ trong VRAM, so với card 32 GB</figcaption>${sliders([{ k: 's', label: 'cỡ model', min: 0.5, max: 14, step: 0.5, v: 3 }])}<div class="hb">${M.map(([n]) => `<div><span>${n}</span><i><b></b></i><em></em></div>`).join('')}</div><p class="note">Tính 2 byte mỗi tham số (BF16), mọi model cùng cỡ, chưa gồm optimizer và activation. GRPO dùng hàm luật thay Reward Model thì chỉ còn 2 model. Vạch dọc là 32 GB.</p>`;
  const input = $('input', el);
  const draw = () => {
    const s = Number(input.value); input.nextElementSibling.textContent = `${num(s, s % 1 ? 1 : 0)}B`;
    input.style.setProperty('--f', `${((s - 0.5) / 13.5) * 100}%`);
    $$('.hb > div', el).forEach((row, i) => { const gb = s * 2 * M[i][1]; $('b', row).style.width = `${Math.min(100, (gb / 64) * 100)}%`; row.classList.toggle('over', gb > 32); $('em', row).textContent = `${num(gb, 0)} GB`; });
  };
  input.oninput = draw; draw();
};

W['model-count'] = (el) => {
  const M = [['SFT', ['policy']], ['DPO', ['policy', 'reference']], ['GRPO', ['policy', 'reference', 'reward hoặc luật']], ['PPO-RLHF', ['policy', 'reference', 'reward', 'value']]];
  el.innerHTML = `<div class="mc">${M.map(([n, xs]) => `<div><b>${n}</b><p>${xs.map((x) => `<span class="${x === 'policy' || x === 'value' ? 'live' : ''}">${x}</span>`).join('')}</p></div>`).join('')}</div>${legend([['--brand', 'được train'], ['--track', 'không train']])}`;
};

W.dpo = (el) => interactive(el, {
  title: 'Kéo để chosen vượt xa rejected', h: 130, label: 'So sánh log-ratio của chosen và rejected',
  defs: [{ k: 'w', label: 'Δ chosen', min: -3, max: 3, step: 0.1, v: 1, dg: 1 }, { k: 'l', label: 'Δ rejected', min: -3, max: 3, step: 0.1, v: -0.5, dg: 1 }, { k: 'b', label: 'β', min: 0.01, max: 1, step: 0.01, v: 0.1 }],
  note: 'Lúc bắt đầu train, cả hai Δ bằng 0 nên loss là ln 2 = 0,693.',
  draw({ v, svg, W: w, H, facts: put }) {
    const X = (x) => w / 2 + (x / 3) * (w / 2 - 12); const old = $$('rect', svg);
    $$('text, line', svg).forEach((x) => x.remove());
    [[v.w, 'chosen', '--ok'], [v.l, 'rejected', '--bad']].forEach(([x, n, c], i) => {
      const r = old[i] || svgEl(svg, 'rect', { rx: 6 }); const y = 10 + i * 58;
      r.style.cssText = `x:${Math.min(X(0), X(x))}px;y:${y}px;width:${Math.max(3, Math.abs(X(x) - X(0)))}px;height:40px;fill:var(${c})`;
      svgEl(svg, 'text', { x: x >= 0 ? X(0) - 10 : X(0) + 10, y: y + 25, 'text-anchor': x >= 0 ? 'end' : 'start', class: 'val' }, n);
    });
    svgEl(svg, 'line', { x1: X(0), x2: X(0), y1: 2, y2: H - 14, class: 'ax' });
    const z = v.b * (v.w - v.l);
    put([['β × hiệu', num(z, 3)], ['Loss DPO', num(-Math.log(sigmoid(z)), 3), 1]]);
  },
}).stop;

W.grpo = (el) => {
  const R = [1, 0, 1, 1, 0, 0];
  const api = interactive(el, {
    title: 'Bấm từng câu để đổi đúng hoặc sai', h: 220, label: 'Advantage của 6 câu trả lời',
    extra: `<div class="flips">${R.map((_, i) => `<button type="button" data-i="${i}"></button>`).join('')}</div>`,
    draw({ svg, W: w, H, facts: put }) {
      const mu = R.reduce((a, b) => a + b, 0) / 6; const sd = Math.sqrt(R.reduce((a, x) => a + (x - mu) ** 2, 0) / 6);
      const A = R.map((x) => (sd ? (x - mu) / sd : 0));
      $$('.flips button', el).forEach((b, i) => { b.className = R[i] ? 'y' : ''; b.textContent = R[i] ? 'Đúng' : 'Sai'; b.setAttribute('aria-label', `Câu ${i + 1}: ${R[i] ? 'đúng' : 'sai'}`); });
      bars(svg, w, H, [{ v: A, c: '--brand' }], { names: R.map((_, i) => `câu ${i + 1}`), range: [-2.4, 2.4] });
      $$('rect', svg).forEach((x, i) => { x.style.fill = A[i] >= 0 ? 'var(--ok)' : 'var(--bad)'; });
      put([['Trung bình nhóm', num(mu)], ['Độ lệch chuẩn', num(sd)], ['Tín hiệu học', sd ? 'có' : 'không có', 1]]);
    },
  });
  $('.flips', el).onclick = (e) => { const b = e.target.closest('button'); if (b) { R[Number(b.dataset.i)] ^= 1; api.run(); } };
  return api.stop;
};

W['r1-steps'] = (el) => {
  const S = [['SFT cold-start', 'Ít mẫu suy luận dài, dễ đọc'], ['RL cho reasoning', 'GRPO, reward theo luật'], ['Lọc và SFT lại', 'Giữ các câu tốt model tự sinh'], ['RL mọi tác vụ', 'Thêm độ hữu ích, an toàn']];
  el.innerHTML = `<ol class="flow">${S.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ol>`;
};

W.pipeline = (el) => {
  el.innerHTML = `<div class="pipe"><div class="n"><b>Base model</b><span>đoán tiếp văn bản</span></div><div class="n"><b>SFT</b><span>biết trả lời</span></div>
    <div class="fork"><a href="#/lesson/day-05/cp5-clip"><b>PPO-RLHF</b><span>có Reward Model</span></a><a href="#/lesson/day-05/dpo"><b>DPO</b><span>có cặp so sánh</span></a><a href="#/lesson/day-05/grpo"><b>GRPO</b><span>có đáp án kiểm được</span></a></div>
    <div class="n end"><b>Model aligned</b><span>đúng ý người dùng</span></div></div>`;
};

export function mountWidgets(root) {
  const stops = $$('[data-widget]', root).map((el) => {
    const make = W[el.dataset.widget];
    if (!make) { el.innerHTML = `<p class="note">Chưa có mô phỏng “${esc(el.dataset.widget)}”.</p>`; return null; }
    return make(el);
  });
  return () => stops.forEach((s) => s?.());
}
export const widgetNames = Object.keys(W);
