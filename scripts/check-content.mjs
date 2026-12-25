// Kiểm tra nội dung trước khi đẩy lên: node scripts/check-content.mjs
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const errors = [];
const course = JSON.parse(read('content/course.json'));
const widgets = new Set([...read('assets/js/widgets.js').matchAll(/^W(?:\.(\w+)|\['([\w-]+)'\]) = /gm)].map((m) => m[1] || m[2]));
const ids = new Set();
let count = 0;

course.days.forEach((d, i) => {
  if (d.n !== i + 1) errors.push(`course.json: ngày thứ ${i + 1} có n = ${d.n}`);
  if (course.phases.filter((p) => p.days.includes(d.n)).length !== 1) errors.push(`course.json: ngày ${d.n} phải thuộc đúng một phase`);
  for (const l of d.lessons || []) {
    const id = `day-${String(d.n).padStart(2, '0')}/${l.slug}`;
    ids.add(id);
    if (!existsSync(new URL(`content/${id}.md`, root))) { errors.push(`${id}.md: thiếu file`); continue; }
    const md = read(`content/${id}.md`);
    if ((md.match(/^:::/gm) || []).length % 2) errors.push(`${id}.md: có khối ::: chưa đóng`);
    for (const m of md.matchAll(/^:::widget (\S+)/gm)) if (!widgets.has(m[1])) errors.push(`${id}.md: không có widget "${m[1]}"`);
    if (!existsSync(new URL(`content/${id}.quiz.json`, root))) { errors.push(`${id}.quiz.json: thiếu file`); continue; }
    const { questions } = JSON.parse(read(`content/${id}.quiz.json`));
    if (!questions?.length) errors.push(`${id}.quiz.json: chưa có câu hỏi`);
    const kinds = (questions || []).map((q) => q.type).join();
    if (kinds !== 'choice,choice,choice,choice,choice,essay,essay,essay') errors.push(`${id}.quiz.json: cần đúng 5 câu choice rồi 3 câu essay`);
    if (new Set(questions?.map((q) => q.id)).size !== questions?.length) errors.push(`${id}.quiz.json: id câu hỏi bị trùng`);
    questions?.forEach((q, k) => {
      const at = `${id}.quiz.json câu ${k + 1}`; count += 1;
      if (!q.q) errors.push(`${at}: thiếu q`);
      if (typeof q.id !== 'string' || !q.id) errors.push(`${at}: thiếu id (chuỗi)`);
      if (q.type === 'choice') {
        if (!(q.options?.length > 1) || !(q.answer in q.options)) errors.push(`${at}: answer phải là vị trí trong options, tính từ 0`);
      } else if (q.type !== 'essay' || !q.sample) errors.push(`${at}: type phải là choice hoặc essay (essay cần sample)`);
      if (q.type !== 'essay' && !q.explain) errors.push(`${at}: thiếu explain`);
    });
  }
});
for (const id of course.alreadyDone?.lessons || []) if (!ids.has(id)) errors.push(`course.json: alreadyDone có bài lạ "${id}"`);
for (const dir of readdirSync(new URL('content/', root)).filter((x) => x.startsWith('day-')))
  for (const f of readdirSync(new URL(`content/${dir}/`, root)))
    if (!ids.has(`${dir}/${f.replace(/(\.quiz\.json|\.md)$/, '')}`)) errors.push(`content/${dir}/${f}: chưa khai báo trong course.json`);

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`Ổn: ${ids.size} bài, ${count} câu hỏi.`);
