import { $, esc, icon } from '../lib/dom.js';
import { dayRatio, lessonDone, nextUp, setDay } from '../lib/store.js';

export function dayView(course, d) {
  const next = nextUp()?.lesson;
  const phase = course.phases[d.phase];
  const li = (xs) => xs.map((x) => `<li>${esc(x)}</li>`).join('');
  const path = `<ol class="path">${d.lessons.map((l, i) => {
    const done = lessonDone(l.id);
    return `<li class="${done ? 'done' : ''} ${l === next ? 'now' : ''}" style="--i:${i}"><a href="#/lesson/${l.id}">
      <span class="node">${done ? icon('check') : i + 1}</span>
      <span class="pt"><strong>${esc(l.title)}</strong><span>${esc(l.summary)}</span></span>
      <small>${l === next ? 'Học tiếp' : `${l.minutes} phút`}</small></a></li>`;
  }).join('')}</ol>`;
  const outline = `<div class="outline"><div><h2>Sẽ học</h2><ul>${li(d.topics)}</ul></div>
    <div><h2>Thực hành</h2><ul>${li(d.practice)}</ul><h2>Kết quả cần có</h2><p>${esc(d.deliverable)}</p></div></div>
    <p class="empty">Ngày này chưa có bài giảng trên trang. Khi học tới đây, nhắn Claude trong dự án để viết bài.</p>
    <button class="btn ${dayRatio(d) === 1 ? 'ghost' : ''}" id="dayDone">${dayRatio(d) === 1 ? 'Bỏ đánh dấu đã học' : 'Đánh dấu đã học'}</button>`;
  const near = [course.days[d.n - 2], course.days[d.n]];
  return {
    title: `Ngày ${d.n}`,
    html: `<div class="dayhead" style="--pc:var(--p${d.phase + 1})"><div class="page narrow">
        <a class="crumb" href="#/">Lộ trình</a><span class="crumb-t">Phase ${d.phase + 1}: ${esc(phase.title)}</span>
        <div class="dh"><b>${d.n}</b><div><h1>${esc(d.title)}</h1><p>${esc(d.goal)}</p></div></div>
      </div></div>
      <div class="page narrow">${d.lessons.length ? path : outline}
      <nav class="pn" aria-label="Ngày khác">${near.map((x, i) => (x ? `<a class="${i ? 'r' : ''}" href="#/day/${x.n}"><small>Ngày ${x.n}</small>${esc(x.title)}</a>` : '<i></i>')).join('')}</nav></div>`,
    mount(root) {
      const b = $('#dayDone', root);
      if (b) b.onclick = () => { setDay(d.n, dayRatio(d) !== 1); dispatchEvent(new Event('hashchange')); };
    },
  };
}
