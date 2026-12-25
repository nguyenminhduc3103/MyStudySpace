// Quiz từng câu một. Đáp án nằm trong content/<ngày>/<bài>.quiz.json
import { $, $$, esc, icon, num } from './lib/dom.js';
import { inline } from './lib/markdown.js';
import { getAnswer, setAnswer, resetQuiz, recordAttempt, currentAttempt } from './lib/store.js';
import { confetti, countUp } from './lib/fx.js';

const PASS = 0.7;
const RATES = [['Đủ ý', 1], ['Thiếu ý', 0.5], ['Chưa đúng', 0]];

/** Nhận "0,69", "0.69", "-3", "−3", "3/4". Trả về NaN nếu không phải số. */
export function parseNumber(s) {
  const t = s.trim().replace(/\s/g, '').replace(/[−–]/g, '-').replace(/,/g, '.');
  const m = t.match(/^(-?\d*\.?\d+)(?:\/(\d*\.?\d+))?$/);
  return m ? Number(m[1]) / (m[2] ? Number(m[2]) : 1) : NaN;
}

function shuffle(n) {
  const a = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function mountQuiz(box, { items, review = false, next, onPass }) {
  let cur = 0; let order; let picked = null;
  let dirty = false; // có câu trả lời mới chưa ghi vào lịch sử
  // Tiếp tục bản ghi cũ chỉ khi đề chưa đổi; đề đổi thì tính là một lần làm mới
  const last = review ? null : currentAttempt(items[0].lesson.id);
  let attemptId = last && last.items.length === items.length && last.items.every((x, i) => x.q === items[i].q.q) ? last.id : null;
  // Ở chế độ ôn, điểm cũ là điểm sai nên bắt đầu lại từ đầu
  const now = items.map((it) => { const a = getAnswer(it.lesson.id, it.q.id); return review ? { value: '', score: null } : { value: a?.value ?? '', score: a?.score ?? null }; });
  const save = (i) => { setAnswer(items[i].lesson.id, items[i].q.id, { ...now[i] }); };

  const segs = () => `<div class="segs" role="img" aria-label="Câu ${Math.min(cur + 1, items.length)} trên ${items.length}">${items.map((_, i) => `<i class="${i === cur ? 'cur' : ''} ${now[i].score === 1 ? 'ok' : now[i].score != null ? 'no' : ''}"></i>`).join('')}</div>`;

  // "Trắc nghiệm 2/5" hoặc "Tự luận 1/3"
  const part = (it) => {
    const essay = it.q.type === 'essay';
    const same = items.filter((x) => (x.q.type === 'essay') === essay);
    return `${essay ? 'Tự luận' : 'Trắc nghiệm'} ${same.indexOf(it) + 1}/${same.length}`;
  };

  const feedback = (it, a) => {
    const ok = a.score === 1;
    const ans = answerText(it.q);
    return `<div class="fb ${ok ? 'ok' : 'no'}"><i>${icon(ok ? 'check' : 'x')}</i><div><b>${ok ? 'Đúng rồi' : 'Chưa đúng'}</b>
      ${ok ? '' : `<p>Đáp án: ${inline(ans)}</p>`}<p>${inline(it.q.explain)}</p></div></div>`;
  };

  const nextBtn = () => `<button class="btn" data-act="next">${cur + 1 < items.length ? 'Câu tiếp' : 'Xem kết quả'}</button>`;

  function question(anim = true) {
    const it = items[cur]; const { q } = it; const a = now[cur]; const done = a.score != null;
    let body = '';
    if (q.type === 'choice') {
      body = `<div class="opts">${order.map((o, k) => {
        const cls = done ? (o === q.answer ? 'right' : o === a.value ? 'wrong' : 'dim') : (picked === o ? 'sel' : '');
        return `<button class="opt ${cls}" data-o="${o}" aria-pressed="${picked === o || (done && a.value === o)}" ${done ? 'disabled' : ''}><kbd>${k + 1}</kbd><span>${inline(q.options[o])}</span></button>`;
      }).join('')}</div>`;
    } else if (q.type === 'number') {
      body = `<label class="nlabel" for="qnum">Kết quả của bạn</label><input id="qnum" class="nin ${done ? (a.score ? 'right' : 'wrong') : ''}" inputmode="text" autocomplete="off" placeholder="ví dụ 0,25" value="${esc(a.value)}" ${done ? 'disabled' : ''}>`;
    } else {
      body = `<label class="nlabel" for="qtext">Viết theo cách hiểu của bạn</label><textarea id="qtext" rows="5" placeholder="Gõ câu trả lời ở đây, chữ được lưu ngay khi gõ…">${esc(a.value)}</textarea>`;
    }
    const foot = q.type === 'essay'
      ? (a.open || done
        ? `<div class="sample"><b>Đáp án mẫu</b><p>${inline(q.sample)}</p></div>
           <div class="rate"><span>So với đáp án mẫu, câu của bạn:</span>${RATES.map(([t, v]) => `<button class="chip ${a.score === v ? 'on' : ''}" data-rate="${v}">${t}</button>`).join('')}</div>
           <div class="row">${done ? nextBtn() : ''}<button class="btn ghost" data-act="copyone">Chép để nhờ Claude chấm</button></div>`
        : '<div class="row"><button class="btn" data-act="reveal">Xem đáp án mẫu</button></div>')
      : (done ? `${feedback(it, a)}<div class="row">${nextBtn()}</div>` : `<div class="row"><button class="btn" data-act="check" ${picked == null && !a.value ? 'disabled' : ''}>Kiểm tra</button><span class="hint" role="status"></span></div>`);
    box.innerHTML = `<div class="qz ${anim ? 'in' : ''}">${segs()}
      <p class="part">${part(it)}</p>
      ${review ? `<a class="from" href="#/lesson/${it.lesson.id}">${esc(it.lesson.title)}</a>` : ''}
      <p class="qq">${inline(q.q)}</p>${body}<div class="foot" aria-live="polite">${foot}</div></div>`;
  }

  function open(i) { cur = i; picked = null; order = items[i].q.type === 'choice' ? shuffle(items[i].q.options.length) : []; question(); }

  function asText() {
    return items.map((it, i) => {
      const a = now[i]; const v = it.q.type === 'choice' ? it.q.options[a.value] : a.value;
      return `Câu ${i + 1}. ${it.q.q}\nTrả lời: ${v || '(bỏ trống)'}`;
    }).join('\n\n');
  }

  const answerText = (q) => (q.type === 'choice' ? q.options[q.answer] : q.type === 'number' ? num(q.answer, 3).replace(/,?0+$/, '') : null);
  function record() {
    dirty = false;
    attemptId ??= crypto.randomUUID();
    recordAttempt({
      id: attemptId,
      title: review ? 'Ôn câu sai' : items[0].lesson.title,
      lesson: review ? null : items[0].lesson.id,
      points: now.reduce((s, a) => s + (a.score || 0), 0),
      total: items.length,
      items: items.map((it, i) => ({
        q: it.q.q, type: it.q.type, score: now[i].score,
        answer: String(it.q.type === 'choice' ? it.q.options[now[i].value] : now[i].value),
        correct: answerText(it.q),
      })),
    });
  }

  function result() {
    cur = items.length;
    const pts = now.reduce((s, a) => s + (a.score || 0), 0); const r = pts / items.length; const pass = r >= PASS;
    const fmt = (v) => (Number.isInteger(v) ? String(v) : num(v, 1));
    box.innerHTML = `<div class="qz in res ${pass ? 'pass' : ''}">${segs()}
      <div class="score"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52"/><circle cx="60" cy="60" r="52" pathLength="100" class="arc" style="--to:${100 - r * 100}"/></svg><b>0</b><span>trên ${items.length}</span></div>
      <h3>${r === 1 ? 'Trọn điểm' : pass ? 'Qua bài' : 'Chưa vững, đọc lại phần sai nhé'}</h3>
      <p>${review ? 'Câu làm đúng đã rời khỏi danh sách ôn.' : pass ? 'Bài này đã được đánh dấu là đã học.' : `Cần từ ${fmt(Math.ceil(PASS * items.length * 2) / 2)} điểm để qua. Câu sai đã được gom vào mục Ôn câu sai.`}</p>
      <ul class="recap">${items.map((it, i) => `<li class="${now[i].score === 1 ? 'ok' : 'no'}"><button data-go="${i}">${icon(now[i].score === 1 ? 'check' : 'x')}<span>${inline(it.q.q)}</span></button></li>`).join('')}</ul>
      <div class="row">${next ? `<a class="btn" href="${next.href}">${esc(next.text)}</a>` : ''}
      ${review ? '' : '<button class="btn ghost" data-act="again">Làm lại</button>'}<button class="btn ghost" data-act="copyall">Chép bài làm</button></div>
      <a href="#/history">Xem các lần làm trước</a></div>`;
    countUp($('.score b', box), pts, (v) => fmt(v === pts ? pts : Math.round(v)), 900);
    return pass;
  }

  function answer(value, score) {
    Object.assign(now[cur], { value, score }); dirty = true;
    save(cur); question(false);
    $('.qz', box).classList.add(score === 1 ? 'yay' : 'nope');
    $('[data-act=next]', box)?.focus({ preventScroll: true });
  }

  function check() {
    const { q } = items[cur];
    if (q.type === 'choice') { if (picked != null) answer(picked, picked === q.answer ? 1 : 0); return; }
    const raw = $('#qnum', box).value; const v = parseNumber(raw);
    if (Number.isNaN(v)) { $('.hint', box).textContent = 'Nhập một con số, ví dụ −3 hoặc 0,25.'; return; }
    answer(raw, Math.abs(v - q.answer) <= (q.tolerance ?? 0.01) + 1e-9 ? 1 : 0);
  }

  function goNext() {
    if (cur + 1 < items.length) { open(cur + 1); $('.opt, #qnum, #qtext', box)?.focus({ preventScroll: true }); return; }
    const missing = now.findIndex((a) => a.score == null);
    if (missing >= 0) { open(missing); return; }
    if (dirty) record();
    if (result()) { onPass?.(); confetti($('.score', box)); }
  }

  const copy = (btn, text) => { const old = btn.textContent; navigator.clipboard.writeText(text).then(() => { btn.textContent = 'Đã chép, dán vào chat nhé'; }, () => { btn.textContent = 'Trình duyệt không cho chép'; }).then(() => setTimeout(() => { btn.textContent = old; }, 1800)); };

  const onClick = (e) => {
    const t = e.target.closest('button'); if (!t || !box.contains(t)) return;
    if (t.dataset.o) {
      picked = Number(t.dataset.o);
      $$('.opt', box).forEach((b) => { const on = b === t; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
      $('[data-act=check]', box).disabled = false;
    }
    if (t.dataset.rate) { now[cur].score = Number(t.dataset.rate); dirty = true; save(cur); question(false); $('[data-act=next]', box).focus({ preventScroll: true }); }
    if (t.dataset.go) open(Number(t.dataset.go));
    const act = t.dataset.act;
    if (act === 'check') check();
    if (act === 'next') goNext();
    if (act === 'reveal') { now[cur].open = true; question(false); }
    if (act === 'copyone') copy(t, `Chấm giúp t câu này:\n${items[cur].q.q}\n\nTrả lời: ${now[cur].value || '(bỏ trống)'}`);
    if (act === 'copyall') copy(t, `Bài làm "${items[0].lesson.title}":\n\n${asText()}`);
    if (act === 'again') { resetQuiz(items[0].lesson.id); attemptId = null; now.forEach((a) => { a.value = ''; a.score = null; a.open = false; }); open(0); }
  };
  let timer;
  const onInput = (e) => {
    if (e.target.id === 'qnum') $('[data-act=check]', box).disabled = !e.target.value.trim();
    if (e.target.id === 'qtext') { const i = cur; now[i].value = e.target.value; clearTimeout(timer); if (!review) timer = setTimeout(() => save(i), 400); }
  };
  const onKey = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]')) return;
    if (e.target.id === 'qnum' && e.key === 'Enter') { e.preventDefault(); check(); return; }
    if (e.target.matches('input, textarea, a, summary')) return;
    const r = box.getBoundingClientRect(); if (r.top > innerHeight || r.bottom < 0) return;
    const opt = $$('.opt:not([disabled])', box)[Number(e.key) - 1];
    if (opt) { opt.click(); opt.focus({ preventScroll: true }); }
    // Enter trên ô đáp án đã chọn thì kiểm tra luôn
    if (e.key === 'Enter' && e.target.matches?.('.opt.sel')) { e.preventDefault(); check(); }
  };
  box.addEventListener('click', onClick); box.addEventListener('input', onInput); addEventListener('keydown', onKey);

  const first = now.findIndex((a) => a.score == null);
  if (first < 0) { if (!review && !attemptId) record(); result(); } else open(first);
  return () => { if (timer && !review && now[cur]) { clearTimeout(timer); if (now[cur].value) save(cur); } removeEventListener('keydown', onKey); };
}
