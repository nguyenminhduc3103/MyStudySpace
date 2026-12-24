// Đọc nội dung từ thư mục content/. Muốn thêm bài thì sửa ở đó, không cần đụng file này.
const cache = new Map();

async function load(path, type) {
  if (!cache.has(path)) {
    cache.set(path, fetch(`content/${path}`, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`Không tải được content/${path} (${r.status})`);
      return r[type]();
    }).catch((err) => { cache.delete(path); throw err; }));
  }
  return cache.get(path);
}

export const dayDir = (n) => `day-${String(n).padStart(2, '0')}`;

let course;
export async function loadCourse() {
  if (course) return course;
  const raw = await load('course.json', 'json');
  raw.days.forEach((d) => {
    d.phase = raw.phases.findIndex((p) => p.days.includes(d.n));
    d.lessons = (d.lessons || []).map((l) => ({ ...l, day: d.n, id: `${dayDir(d.n)}/${l.slug}` }));
  });
  raw.lessons = raw.days.flatMap((d) => d.lessons);
  course = raw;
  return course;
}

export const loadLesson = (id) => load(`${id}.md`, 'text');
export const loadQuiz = async (id) => (await load(`${id}.quiz.json`, 'json')).questions;
