// Chép tiến độ và lịch sử lên một repo GitHub private.
// Mã truy cập do người học dán vào, chỉ nằm trong localStorage của trình duyệt này và chỉ gửi tới api.github.com.
import { snapshot, absorb, valid } from './store.js';

const TOKEN = 'mss-token';
const WAIT = 20000; // gom nhiều câu trả lời vào một commit
let repo;
let timer;
let running = null;
let again = false;
const status = { state: 'off', text: '', at: 0 };

export const syncStatus = () => ({ ...status, repo, connected: !!token() });
function token() { try { return localStorage.getItem(TOKEN); } catch { return null; } }
function set(state, text = '') { Object.assign(status, { state, text }); if (state === 'ok') status.at = Date.now(); dispatchEvent(new Event('sync')); }

class SyncError extends Error {
  constructor(message, code) { super(message); this.code = code; }
}
const explain = {
  401: 'Mã truy cập sai hoặc đã hết hạn. Tạo mã mới rồi dán lại.',
  403: 'Mã này chưa có quyền ghi. Tạo lại với Contents: Read and write.',
  404: 'Mã này không mở được repo. Kiểm tra bạn đã chọn đúng repo khi tạo mã.',
};

async function api(path, { key = token(), ...opt } = {}) {
  let r;
  try {
    r = await fetch(`https://api.github.com/repos/${repo}${path}`, {
      cache: 'no-store', referrerPolicy: 'no-referrer', ...opt,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${key}`, ...opt.headers },
    });
  } catch { throw new SyncError('Chưa có mạng. Bài vẫn được lưu trong trình duyệt, có mạng sẽ tự ghi lên.', 'offline'); }
  if (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0') throw new SyncError('GitHub đang giới hạn số lần ghi, lát nữa sẽ tự thử lại.', 'offline');
  return r;
}
const fail = (r) => { throw new SyncError(explain[r.status] || `GitHub báo lỗi ${r.status}, lát nữa sẽ tự thử lại.`, r.status); };

const encode = (text) => { let s = ''; for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b); return btoa(s); };
const decode = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, '')), (c) => c.charCodeAt(0)));

async function pull(path) {
  const r = await api(`/contents/${path}`);
  if (r.status === 404) return { data: null }; // file chưa có, hoặc repo còn trống
  if (!r.ok) fail(r);
  const f = await r.json();
  let text = f.content;
  if (f.encoding === 'base64') text = decode(f.content);
  else { // file trên 1 MB
    const raw = await api(`/contents/${path}`, { headers: { Accept: 'application/vnd.github.raw+json' } });
    if (!raw.ok) fail(raw);
    text = await raw.text();
  }
  try { return { sha: f.sha, data: JSON.parse(text), text }; } catch { throw new SyncError(`File ${path} trong repo bị hỏng, chưa ghi đè để tránh mất dữ liệu.`, 'data'); }
}
async function push(path, text, sha, message) {
  const r = await api(`/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message, content: encode(text), sha }) });
  if (r.status === 409 || r.status === 422) return false; // máy khác vừa ghi trước
  if (!r.ok) fail(r);
  return true;
}
const pretty = (x) => `${JSON.stringify(x, null, 2)}\n`;
const monthOf = (at) => { const d = new Date(at); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`; };

/** Kéo file về, gộp, rồi ghi lại nếu có khác biệt. Bị máy khác chen ngang thì làm lại. */
async function syncFile(path, take, build, message) {
  for (let i = 0; i < 4; i++) {
    const remote = await pull(path);
    if (remote.data) take(remote.data);
    const text = pretty(build());
    if (text === remote.text) return;
    if (await push(path, text, remote.sha, message)) return;
  }
  throw new SyncError('Máy khác đang ghi cùng lúc, lát nữa sẽ tự thử lại.', 'offline');
}

async function syncAll() {
  const empty = { v: 1, lessons: {}, days: {}, quiz: {}, activity: {} };
  // Lịch sử chia theo tháng để file không phình to
  const r = await api('/contents/history');
  if (!r.ok && r.status !== 404) fail(r);
  const listed = r.ok ? (await r.json()).filter((f) => /^\d{4}-\d{2}\.json$/.test(f.name)).map((f) => f.name.slice(0, 7)) : [];
  const months = new Set([...listed, ...snapshot().history.map((h) => monthOf(h.at))]);
  for (const m of months) {
    await syncFile(`history/${m}.json`,
      (d) => { if (!Array.isArray(d.attempts)) throw new SyncError(`File history/${m}.json không đúng định dạng.`, 'data'); absorb({ ...empty, history: d.attempts }, { remote: true }); },
      () => ({ attempts: snapshot().history.filter((h) => monthOf(h.at) === m) }),
      `Lịch sử làm bài ${m}`);
  }
  await syncFile('progress.json',
    (d) => { if (!valid(d)) throw new SyncError('File progress.json không đúng định dạng.', 'data'); absorb({ ...d, history: [] }, { remote: true }); },
    () => { const { history, ...rest } = snapshot(); return rest; },
    'Cập nhật tiến độ');
}

export function syncNow() {
  clearTimeout(timer); timer = null;
  if (!token()) return Promise.resolve();
  if (running) { again = true; return running; }
  set('busy', 'Đang ghi lên GitHub…');
  // Khóa để hai tab không ghi cùng lúc
  const lock = navigator.locks ? (f) => navigator.locks.request('mss-sync', f) : (f) => f();
  running = lock(syncAll)
    .then(() => { if (token()) set('ok'); }, (e) => {
      if (!token()) return;
      set('error', e instanceof SyncError ? e.message : 'Có lỗi khi ghi lên GitHub, lát nữa sẽ tự thử lại.');
      if (!(e instanceof SyncError)) console.error(e);
      if (![401, 403, 404, 'data'].includes(e.code)) timer = setTimeout(syncNow, 60000);
    })
    .finally(() => { running = null; if (again) { again = false; syncNow(); } });
  return running;
}

export async function connect(key) {
  key = key.trim();
  if (!/^(github_pat_|ghp_)\w+$/.test(key)) throw new Error('Đây không giống mã của GitHub. Mã bắt đầu bằng github_pat_.');
  const r = await api('', { key });
  if (!r.ok) fail(r);
  if (!(await r.json()).private) throw new Error('Repo này đang public. Đổi sang private rồi kết nối lại, để người khác không đọc được bài làm.');
  localStorage.setItem(TOKEN, key);
  await syncNow();
  if (status.state === 'error') { const { text } = status; if ([401, 403, 404].some((c) => explain[c] === text)) disconnect(); throw new Error(text); }
}
export function disconnect() {
  localStorage.removeItem(TOKEN);
  clearTimeout(timer); timer = null;
  set('off');
}

export function initSync(name) {
  repo = name;
  addEventListener('progress', (e) => {
    if (!token() || e.detail?.remote) return;
    if (e.detail?.urgent) { syncNow(); return; }
    if (!timer) timer = setTimeout(syncNow, WAIT);
  });
  // Rời trang khi còn câu chưa ghi thì ghi luôn
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) syncNow(); });
  addEventListener('online', () => syncNow());
  addEventListener('storage', (e) => { if (e.key === TOKEN) { if (token()) syncNow(); else set('off'); } });
  syncNow();
}
