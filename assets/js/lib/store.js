// Tiến độ và câu trả lời của người học, lưu trong localStorage.
const KEY = 'mystudyspace-v1';
const EMPTY = { v: 1, lessons: {}, days: {}, quiz: {}, activity: {} };

let state = structuredClone(EMPTY);
let course;

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const valid = (x) => isObj(x) && x.v === 1 && ['lessons', 'days', 'quiz', 'activity'].every((k) => isObj(x[k]));

function read() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return valid(s) ? s : null; } catch { return null; }
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* chế độ riêng tư: chỉ giữ trong phiên */ }
  dispatchEvent(new Event('progress'));
}

export function initStore(c) {
  course = c;
  const saved = read();
  if (saved) { state = saved; return; }
  (c.alreadyDone?.days || []).forEach((n) => { state.days[n] = 1; });
  (c.alreadyDone?.lessons || []).forEach((id) => { state.lessons[id] = 1; });
}

// Tab khác vừa lưu thì lấy bản mới, tránh ghi đè
addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  const s = read();
  if (s) { state = s; dispatchEvent(new Event('progress')); }
});

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function touch() { const k = dayKey(new Date()); state.activity[k] = (state.activity[k] || 0) + 1; }

export const lessonDone = (id) => !!state.lessons[id];
export function setLesson(id, on) {
  if (on) { state.lessons[id] = Date.now(); touch(); } else delete state.lessons[id];
  save();
}
export function setDay(n, on) {
  if (on) { state.days[n] = Date.now(); touch(); } else delete state.days[n];
  save();
}

/** Phần đã xong của một ngày, từ 0 đến 1. */
export function dayRatio(d) {
  if (!d.lessons.length) return state.days[d.n] ? 1 : 0;
  return d.lessons.filter((l) => state.lessons[l.id]).length / d.lessons.length;
}
export const totalRatio = () => course.days.reduce((s, d) => s + dayRatio(d), 0) / course.days.length;

/** Việc tiếp theo: bài đầu tiên chưa học, hoặc ngày đầu tiên chưa xong. */
export function nextUp() {
  const day = course.days.find((d) => dayRatio(d) < 1);
  if (!day) return null;
  return { day, lesson: day.lessons.find((l) => !state.lessons[l.id]) || null };
}

export function streak() {
  const d = new Date();
  if (!state.activity[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (state.activity[dayKey(d)]) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
}

// Quiz: answers[i] = { value, score } với score 0..1; chưa có score nghĩa là mới viết nháp
export const getAnswer = (id, i) => state.quiz[id]?.answers?.[i];
export function setAnswer(id, i, answer) {
  state.quiz[id] ??= { answers: {} };
  state.quiz[id].answers[i] = answer;
  if (answer.score != null) touch();
  save();
}
export function resetQuiz(id) { delete state.quiz[id]; save(); }

/** Các câu đã trả lời chưa trọn điểm. */
export function wrongAnswers() {
  return course.lessons.flatMap((l) => Object.entries(state.quiz[l.id]?.answers || {})
    .filter(([, a]) => a.score != null && a.score < 1)
    .map(([i]) => ({ lesson: l, index: Number(i) })));
}
export function answerStats() {
  const all = Object.values(state.quiz).flatMap((q) => Object.values(q.answers || {})).filter((a) => a.score != null);
  return { answered: all.length, right: all.filter((a) => a.score === 1).length };
}

export const exportData = () => JSON.stringify(state, null, 2);
export function importData(text) {
  const s = JSON.parse(text);
  if (!valid(s)) throw new Error('sai định dạng');
  state = s;
  save();
}
