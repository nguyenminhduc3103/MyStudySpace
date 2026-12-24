import { $, esc, calm } from './lib/dom.js';
import { loadCourse } from './lib/content.js';
import { initStore, wrongAnswers } from './lib/store.js';
import { initSync } from './lib/sync.js';
import { transition, toggleTheme } from './lib/fx.js';
import { setupSearch } from './search.js';
import { homeView } from './views/home.js';
import { dayView } from './views/day.js';
import { lessonView } from './views/lesson.js';
import { reviewView } from './views/review.js';
import { historyView } from './views/history.js';
import { setupPanel } from './syncpanel.js';

const main = $('#main');
let cleanup = () => {};
let turn = 0;

/** Mỗi view trả về { title, html, mount(root) }; mount có thể trả về hàm dọn dẹp. */
async function resolveView(course) {
  const [name, a, b] = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  if (!name) return homeView(course);
  if (name === 'review') return reviewView(course);
  if (name === 'history') return historyView();
  if (name === 'day') {
    const day = course.days.find((d) => d.n === Number(a));
    if (day) return dayView(course, day);
  }
  if (name === 'lesson') {
    const lesson = course.lessons.find((l) => l.id === `${a}/${b}`);
    if (lesson) return lessonView(course, lesson);
  }
  return { title: 'Không thấy trang', html: '<div class="page narrow msg"><h1>Không có trang này</h1><p>Có thể bài đã được đổi tên.</p><a class="btn" href="#/">Về lộ trình</a></div>' };
}

async function show(course, first) {
  const mine = ++turn;
  let view;
  try { view = await resolveView(course); } catch (err) {
    view = { title: 'Lỗi', html: `<div class="page narrow msg"><h1>Chưa mở được bài</h1><p>${esc(err.message)}. Kiểm tra mạng rồi tải lại trang.</p><a class="btn" href="#/">Về lộ trình</a></div>` };
  }
  if (mine !== turn) return;
  const swap = () => {
    cleanup();
    main.innerHTML = view.html;
    document.title = view.title ? `${view.title} · MyStudySpace` : 'MyStudySpace';
    scrollTo({ top: 0, behavior: 'instant' });
    cleanup = view.mount?.(main) || (() => {});
    onScroll();
  };
  if (first) swap(); else { await transition(swap); main.focus({ preventScroll: true }); }
}

const readbar = $('#readbar');
function onScroll() {
  const body = $('.article', main);
  $('#top').classList.toggle('lift', scrollY > 8);
  const h = body ? body.offsetTop + body.offsetHeight - innerHeight : 0;
  readbar.style.transform = `scaleX(${h > 0 ? Math.min(1, scrollY / h) : 0})`;
}
addEventListener('scroll', onScroll, { passive: true });

function updateBadge() {
  const n = wrongAnswers().length;
  $('#reviewCount').textContent = n;
  $('#reviewCount').hidden = !n;
}

document.addEventListener('click', (e) => {
  const copy = e.target.closest('.copy');
  if (copy) {
    navigator.clipboard.writeText(copy.nextElementSibling.innerText)
      .then(() => { copy.textContent = 'Đã chép'; }, () => { copy.textContent = 'Không chép được'; })
      .then(() => setTimeout(() => { copy.textContent = 'Chép'; }, 1400));
  }
  // Bấm ra ngoài thì đóng hộp thoại
  if (e.target.matches('dialog[open]')) e.target.close();
  const skip = e.target.closest('.skip');
  if (skip) { e.preventDefault(); main.focus(); }
  const jump = e.target.closest('[data-jump]');
  if (jump) {
    e.preventDefault();
    document.getElementById(jump.dataset.jump)?.scrollIntoView({ behavior: calm() ? 'auto' : 'smooth' });
  }
});

$('#themeBtn').onclick = (e) => toggleTheme(e.currentTarget);

try {
  const course = await loadCourse();
  initStore(course);
  setupSearch(course);
  updateBadge();
  addEventListener('progress', updateBadge);
  addEventListener('hashchange', () => show(course));
  if (!window.katex) await new Promise((ok) => { addEventListener('load', ok, { once: true }); });
  await show(course, true);
  // Máy khác vừa có dữ liệu mới: vẽ lại, trừ khi người học đang làm dở
  addEventListener('progress', (e) => {
    const quizTouched = $('#quizbox .segs .ok, #quizbox .segs .no, #quizbox .opt.sel') || $('#quizbox')?.contains(document.activeElement);
    if (e.detail?.remote && !quizTouched && scrollY < 300) dispatchEvent(new Event('hashchange'));
  });
  initSync(course.sync.repo);
  setupPanel();
} catch (err) {
  main.innerHTML = `<div class="page narrow msg"><h1>Chưa tải được nội dung</h1><p>${esc(err.message)}</p><p>Nếu bạn mở thẳng file <code>index.html</code>, hãy chạy <code>python3 -m http.server</code> trong thư mục này rồi vào <code>localhost:8000</code>.</p></div>`;
}
