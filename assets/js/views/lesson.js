import { $, $$, esc, icon } from '../lib/dom.js';
import { loadLesson, loadQuiz } from '../lib/content.js';
import { lessonDone, setLesson } from '../lib/store.js';
import { renderLesson } from '../lib/markdown.js';
import { mountWidgets } from '../widgets.js';
import { mountQuiz } from '../quiz.js';

export async function lessonView(course, lesson) {
  const [md, questions] = await Promise.all([loadLesson(lesson.id), loadQuiz(lesson.id)]);
  const day = course.days[lesson.day - 1];
  const i = day.lessons.indexOf(lesson);
  const prev = day.lessons[i - 1]; const next = day.lessons[i + 1];
  const side = () => day.lessons.map((l) => `<a href="#/lesson/${l.id}" class="${lessonDone(l.id) ? 'done' : ''}" ${l === lesson ? 'aria-current="page"' : ''}><i>${lessonDone(l.id) ? icon('check') : ''}</i>${esc(l.title)}</a>`).join('');
  return {
    title: lesson.title,
    html: `<div class="lesson" style="--pc:var(--p${day.phase + 1})">
      <aside class="side" id="side"><a class="side-h" href="#/day/${day.n}"><small>Ngày ${day.n}</small>${esc(day.title)}</a><nav id="sideNav" aria-label="Các bài trong ngày">${side()}</nav></aside>
      <article class="article">
        <button class="tocbtn" id="tocbtn" aria-expanded="false" aria-controls="side">${icon('list')}Bài ${i + 1}/${day.lessons.length} trong ngày ${day.n}</button>
        <header class="lh"><h1>${esc(lesson.title)}</h1><p>${esc(lesson.summary)} <span>${lesson.minutes} phút</span></p></header>
        <div class="prose">${renderLesson(md)}</div>
        <section class="quizwrap" id="quiz"><h2>Kiểm tra nhanh</h2><div id="quizbox"></div></section>
        <button class="donebtn" id="donebtn"></button>
        <nav class="pn" aria-label="Bài khác">
          ${prev ? `<a href="#/lesson/${prev.id}"><small>Bài trước</small>${esc(prev.title)}</a>` : '<i></i>'}
          ${next ? `<a class="r" href="#/lesson/${next.id}"><small>Bài tiếp</small>${esc(next.title)}</a>` : `<a class="r" href="#/day/${day.n}"><small>Hết bài</small>Về ngày ${day.n}</a>`}
        </nav>
      </article>
      <aside class="toc" aria-label="Trong bài này"><nav id="toc"></nav></aside>
    </div>`,
    mount(root) {
      const stop = mountWidgets(root);
      const heads = $$('.prose h2', root);
      heads.forEach((h, k) => { h.id = `muc-${k + 1}`; });
      heads.push($('#quiz', root));
      $('#toc', root).innerHTML = heads.map((h) => `<a href="#" data-jump="${h.id}">${esc(h.id === 'quiz' ? 'Kiểm tra nhanh' : h.textContent)}</a>`).join('');
      const links = $$('#toc a', root);
      const spy = () => {
        let cur = 0;
        heads.forEach((h, k) => { if (h.getBoundingClientRect().top < innerHeight * 0.35) cur = k; });
        links.forEach((a, k) => a.classList.toggle('on', k === cur));
      };
      spy();
      addEventListener('scroll', spy, { passive: true });

      const btn = $('#donebtn', root);
      const paint = () => {
        const on = lessonDone(lesson.id);
        btn.classList.toggle('on', on);
        btn.innerHTML = `<i>${icon('check')}</i>${on ? 'Đã học bài này' : 'Đánh dấu đã học'}`;
        btn.setAttribute('aria-pressed', on);
        $('#sideNav', root).innerHTML = side();
      };
      paint();
      btn.onclick = () => setLesson(lesson.id, !lessonDone(lesson.id));
      addEventListener('progress', paint);

      const toc = $('#tocbtn', root);
      toc.onclick = () => toc.setAttribute('aria-expanded', $('#side', root).classList.toggle('open'));

      const stopQuiz = mountQuiz($('#quizbox', root), {
        items: questions.map((q, index) => ({ lesson, index, q })),
        next: next ? { href: `#/lesson/${next.id}`, text: 'Bài tiếp theo' } : { href: `#/day/${day.n}`, text: `Về ngày ${day.n}` },
        onPass: () => { if (!lessonDone(lesson.id)) setLesson(lesson.id, true); },
      });
      return () => { stop(); stopQuiz(); removeEventListener('scroll', spy); removeEventListener('progress', paint); };
    },
  };
}
