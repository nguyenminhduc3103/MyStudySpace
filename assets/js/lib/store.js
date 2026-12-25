// Tiến độ, câu trả lời và lịch sử làm bài. Luôn lưu trong localStorage; lib/sync.js chép thêm lên GitHub.
const KEY = 'mystudyspace-v1';
const PARTS = ['lessons', 'days', 'quiz', 'activity'];
const EMPTY = { v: 1, lessons: {}, days: {}, quiz: {}, activity: {}, history: [] };

let state = structuredClone(EMPTY);
let course;

const isObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
export const valid = (x) => isObj(x) && x.v === 1 && PARTS.every((k) => isObj(x[k]));
const fill = (s) => ({ ...s, history: Array.isArray(s.history) ? s.history : [] });

function read() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); return valid(s) ? fill(s) : null; } catch { return null; }
}
function write() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* chế độ riêng tư: chỉ giữ trong phiên */ }
}
/** urgent = vừa xong một lượt làm bài, nên đẩy lên ngay. */
function save(urgent = false) {
  write();
  dispatchEvent(new CustomEvent('progress', { detail: { urgent } }));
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
  if (s) { state = s; dispatchEvent(new CustomEvent('progress', { detail: { remote: true } })); }
});

const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function touch() { const k = dayKey(new Date()); state.activity[k] = (state.activity[k] || 0) + 1; }

// Mỗi dấu "đã học" là một mốc thời gian; số âm nghĩa là đã bỏ dấu.
// Nhờ vậy khi gộp hai máy, thao tác sau cùng luôn thắng.
export const lessonDone = (id) => state.lessons[id] > 0;
export function setLesson(id, on) {
  state.lessons[id] = on ? Date.now() : -Date.now();
  if (on) touch();
  save();
}
export function setDay(n, on) {
  state.days[n] = on ? Date.now() : -Date.now();
  if (on) touch();
  save();
}

/** Phần đã xong của một ngày, từ 0 đến 1. */
export function dayRatio(d) {
  if (!d.lessons.length) return state.days[d.n] > 0 ? 1 : 0;
  return d.lessons.filter((l) => lessonDone(l.id)).length / d.lessons.length;
}
export const totalRatio = () => course.days.reduce((s, d) => s + dayRatio(d), 0) / course.days.length;

/** Việc tiếp theo: bài đầu tiên chưa học, hoặc ngày đầu tiên chưa xong. */
export function nextUp() {
  const day = course.days.find((d) => dayRatio(d) < 1);
  if (!day) return null;
  return { day, lesson: day.lessons.find((l) => !lessonDone(l.id)) || null };
}

export function streak() {
  const d = new Date();
  if (!state.activity[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (state.activity[dayKey(d)]) { n += 1; d.setDate(d.getDate() - 1); }
  return n;
}

// Quiz: answers[id câu hỏi] = { value, score, at } với score 0..1; chưa có score nghĩa là mới viết nháp.
// reset = lúc bấm "Làm lại"; câu trả lời cũ hơn mốc này không được tính nữa.
export const getAnswer = (id, i) => state.quiz[id]?.answers?.[i];
export function setAnswer(id, i, { value, score }) {
  state.quiz[id] ??= { answers: {} };
  state.quiz[id].answers[i] = { value, score, at: Date.now() };
  if (score != null) touch();
  save();
}
/** Đề đã đổi: bỏ câu trả lời của những câu không còn nữa. Lịch sử vẫn giữ nguyên. */
export function pruneAnswers(id, questions) {
  const ids = new Set(questions.map((q) => q.id));
  const gone = Object.entries(state.quiz[id]?.answers || {}).filter(([k, a]) => !ids.has(k) && a.score != null);
  if (!gone.length) return;
  // Để lại dấu trống thay vì xóa, nếu không máy khác sẽ gộp câu cũ trở lại
  gone.forEach(([k]) => { state.quiz[id].answers[k] = { value: '', score: null, at: Date.now() }; });
  save();
}
export function resetQuiz(id) { state.quiz[id] = { reset: Date.now(), answers: {} }; save(); }

/** Các câu đã trả lời chưa trọn điểm. */
export function wrongAnswers() {
  return course.lessons.flatMap((l) => Object.entries(state.quiz[l.id]?.answers || {})
    .filter(([, a]) => a.score != null && a.score < 1)
    .map(([qid]) => ({ lesson: l, qid })));
}
export function answerStats() {
  const all = Object.values(state.quiz).flatMap((q) => Object.values(q.answers || {})).filter((a) => a.score != null);
  return { answered: all.length, right: all.filter((a) => a.score === 1).length };
}

// Lịch sử: mỗi lần làm xong một quiz là một bản ghi, không bị "Làm lại" xóa
export const attempts = () => [...state.history].sort((a, b) => b.at - a.at);
/** Bản ghi của lượt đang mở (sau lần "Làm lại" gần nhất), nếu có. */
export const currentAttempt = (lessonId) => attempts().find((x) => x.lesson === lessonId && x.at > (state.quiz[lessonId]?.reset || 0));
export function recordAttempt(entry) {
  const old = state.history.find((x) => x.id === entry.id);
  if (old) Object.assign(old, entry, { at: old.at, up: Date.now() });
  else state.history.push({ ...entry, at: Date.now(), up: Date.now() });
  save(true);
}

/** Gộp hai bản tiến độ. Không phụ thuộc thứ tự: merge(a, b) và merge(b, a) cho cùng dữ liệu. */
export function merge(a, b) {
  const out = structuredClone(EMPTY);
  const keys = (x, y) => new Set([...Object.keys(x), ...Object.keys(y)]);
  for (const part of ['lessons', 'days']) {
    for (const k of keys(a[part], b[part])) {
      const x = a[part][k] || 0; const y = b[part][k] || 0;
      out[part][k] = Math.abs(x) >= Math.abs(y) ? x : y;
    }
  }
  for (const k of keys(a.activity, b.activity)) out.activity[k] = Math.max(a.activity[k] || 0, b.activity[k] || 0);
  for (const id of keys(a.quiz, b.quiz)) {
    const x = a.quiz[id] || {}; const y = b.quiz[id] || {};
    const reset = Math.max(x.reset || 0, y.reset || 0);
    const answers = {};
    for (const i of keys(x.answers || {}, y.answers || {})) {
      const p = x.answers?.[i]; const q = y.answers?.[i];
      const win = !q || (p && (p.at || 1) >= (q.at || 1)) ? p : q;
      if ((win.at || 1) > reset) answers[i] = win;
    }
    out.quiz[id] = reset ? { reset, answers } : { answers };
  }
  const seen = new Map();
  for (const h of [...(a.history || []), ...(b.history || [])]) if (!seen.has(h.id) || h.up > seen.get(h.id).up) seen.set(h.id, h);
  out.history = [...seen.values()].sort((p, q) => p.at - q.at);
  return out;
}

export const snapshot = () => structuredClone(state);
/** Nhận dữ liệu từ GitHub hoặc file sao lưu, gộp vào bản đang có. */
export function absorb(other, { remote = false } = {}) {
  const before = JSON.stringify(state);
  state = merge(state, fill(other));
  write();
  if (JSON.stringify(state) !== before) dispatchEvent(new CustomEvent('progress', { detail: { remote } }));
}

export const exportData = () => JSON.stringify(state, null, 2);
export function importData(text) {
  const s = JSON.parse(text);
  if (!valid(s)) throw new Error('sai định dạng');
  absorb(s);
}
