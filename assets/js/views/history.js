import { esc, icon, num } from '../lib/dom.js';
import { inline } from '../lib/markdown.js';
import { attempts } from '../lib/store.js';

const pts = (v) => (Number.isInteger(v) ? String(v) : num(v, 1));
const dayName = (at) => new Date(at).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' });
const hour = (at) => new Date(at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

function item(x) {
  const ok = x.score === 1;
  return `<li class="${ok ? 'ok' : 'no'}">${icon(ok ? 'check' : 'x')}<div><b>${inline(String(x.q))}</b>
    <p><span>Bạn trả lời:</span> ${x.answer === '' ? '(bỏ trống)' : esc(x.answer)}</p>
    ${ok || x.correct == null ? '' : `<p><span>Đáp án:</span> ${inline(String(x.correct))}</p>`}
    ${x.type === 'essay' ? `<p><span>Tự chấm:</span> ${x.score === 1 ? 'đủ ý' : x.score ? 'thiếu ý' : 'chưa đúng'}</p>` : ''}</div></li>`;
}

export function historyView() {
  const all = attempts();
  let last = '';
  const rows = all.map((a) => {
    const d = dayName(a.at); const head = d === last ? '' : `<h2>${esc(d)}</h2>`; last = d;
    const r = a.points / a.total;
    return `${head}<details class="deep att"><summary><span class="att-s ${r >= 0.7 ? 'ok' : 'no'}">${pts(a.points)}/${a.total}</span><span class="att-t"><b>${esc(a.title)}</b><small>${hour(a.at)}</small></span></summary>
      <div><ul class="att-l">${a.items.map(item).join('')}</ul>${a.lesson ? `<a href="#/lesson/${esc(a.lesson)}">Mở lại bài học</a>` : ''}</div></details>`;
  }).join('');
  return {
    title: 'Lịch sử làm bài',
    html: `<div class="page narrow hist"><h1>Lịch sử làm bài</h1>${all.length
      ? `<p>${all.length} lần làm. Bấm vào từng lần để xem lại câu trả lời.</p>${rows}`
      : '<p>Chưa có lần làm nào. Mỗi khi bạn làm xong một quiz, kết quả sẽ được ghi vào đây.</p><a class="btn" href="#/">Về lộ trình</a>'}</div>`,
  };
}
