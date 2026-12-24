import { $, $$, esc } from './lib/dom.js';

const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

export function setupSearch(course) {
  const dlg = $('#search'); const input = $('#searchInput'); const list = $('#searchList');
  const items = [
    ...course.lessons.map((l) => ({ href: `#/lesson/${l.id}`, title: l.title, sub: `Ngày ${l.day} · ${l.summary}`, key: plain(`${l.title} ${l.summary}`) })),
    ...course.days.map((d) => ({ href: `#/day/${d.n}`, title: `Ngày ${d.n}: ${d.title}`, sub: d.topics.join(', '), key: plain(`ngay ${d.n} ${d.title} ${d.topics.join(' ')}`) })),
  ];
  let on = 0;
  const mark = () => $$('a', list).forEach((a, i) => { a.classList.toggle('on', i === on); if (i === on) a.scrollIntoView({ block: 'nearest' }); });
  const draw = () => {
    const words = plain(input.value).split(/\s+/).filter(Boolean);
    const hits = items.filter((x) => words.every((w) => x.key.includes(w))).slice(0, 12);
    on = 0;
    list.innerHTML = hits.length
      ? hits.map((h) => `<a href="${h.href}"><b>${esc(h.title)}</b><span>${esc(h.sub)}</span></a>`).join('')
      : '<p class="note">Không có bài nào khớp. Thử từ ngắn hơn, ví dụ “lora”.</p>';
    mark();
  };
  const open = () => { if (dlg.open) return; input.value = ''; draw(); dlg.showModal(); input.focus(); };
  $('#openSearch').onclick = open;
  input.oninput = draw;
  list.onclick = (e) => { if (e.target.closest('a')) dlg.close(); };
  dlg.onkeydown = (e) => {
    const links = $$('a', list);
    if (!links.length || !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
    if (e.key === 'Enter' && e.target !== input) return;
    e.preventDefault();
    if (e.key === 'Enter') { location.hash = links[on].getAttribute('href'); dlg.close(); return; }
    on = (on + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
    mark();
  };
  addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open(); }
  });
}
