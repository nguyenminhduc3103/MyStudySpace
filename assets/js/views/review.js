import { $ } from '../lib/dom.js';
import { loadQuiz } from '../lib/content.js';
import { wrongAnswers } from '../lib/store.js';
import { mountQuiz } from '../quiz.js';

export async function reviewView() {
  const items = (await Promise.all(wrongAnswers().map(async (w) => ({ ...w, q: (await loadQuiz(w.lesson.id))[w.index] })))).filter((x) => x.q);
  return {
    title: 'Ôn câu sai',
    html: `<div class="page narrow msg review"><h1>Ôn câu sai</h1>${items.length
      ? `<p>${items.length} câu bạn chưa trả lời trọn điểm. Làm đúng thì câu đó rời khỏi danh sách.</p><div id="quizbox"></div>`
      : '<p>Chưa có câu nào cần ôn. Câu quiz bạn làm sai sẽ tự gom về đây.</p><a class="btn" href="#/">Về lộ trình</a>'}</div>`,
    mount(root) {
      const box = $('#quizbox', root);
      return box ? mountQuiz(box, { items, review: true, next: { href: '#/', text: 'Về lộ trình' } }) : null;
    },
  };
}
