// Hộp thoại "Lưu tiến độ": kết nối GitHub và sao lưu bằng file
import { $ } from './lib/dom.js';
import { exportData, importData } from './lib/store.js';
import { connect, disconnect, syncNow, syncStatus } from './lib/sync.js';

export function setupPanel() {
  const dlg = $('#backup'); const msg = $('#backupMsg'); const err = $('#syncErr'); const input = $('#syncToken'); const go = $('#syncConnect');
  const paint = () => {
    const s = syncStatus();
    $('#syncOff').hidden = s.connected;
    $('#syncOn').hidden = !s.connected;
    $('#syncDot').className = `dot ${s.connected ? s.state : ''}`;
    $('#openBackup').title = !s.connected ? 'Lưu tiến độ' : s.state === 'error' ? 'Chưa ghi được lên GitHub' : 'Đang lưu lên GitHub';
    $('#syncState').textContent = s.state === 'ok'
      ? `Đã ghi lên GitHub lúc ${new Date(s.at).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}.`
      : s.text;
    $('#syncState').className = s.state;
    $('#syncNow').disabled = s.state === 'busy';
  };
  const { repo } = syncStatus();
  $('#syncRepo').textContent = repo; $('#syncRepo').href = `https://github.com/${repo}`;
  const [owner, name] = repo.split('/');
  $('#syncName').textContent = name;
  $('#syncMake').href = `https://github.com/settings/personal-access-tokens/new?${new URLSearchParams({ name: 'MyStudySpace', description: `Site học ghi tiến độ vào ${name}`, target_name: owner, expires_in: '366', contents: 'write' })}`;

  $('#openBackup').onclick = () => { msg.textContent = ''; err.textContent = ''; paint(); dlg.showModal(); };
  $('#closeBackup').onclick = () => dlg.close();
  $('#syncForm').onsubmit = async (e) => {
    e.preventDefault();
    err.textContent = ''; go.disabled = true; go.textContent = 'Đang kiểm tra…';
    try { await connect(input.value); } catch (x) { err.textContent = x.message; }
    input.value = ''; go.disabled = false; go.textContent = 'Kết nối';
    paint();
  };
  $('#syncNow').onclick = () => syncNow();
  $('#syncStop').onclick = () => disconnect();
  addEventListener('sync', paint);
  paint();

  $('#exportBtn').onclick = () => {
    const url = URL.createObjectURL(new Blob([exportData()], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'mystudyspace-tien-do.json' }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    msg.textContent = 'Đã tải file xuống.';
  };
  $('#importFile').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try { importData(await file.text()); msg.textContent = 'Đã gộp tiến độ từ file.'; dispatchEvent(new Event('hashchange')); } catch { msg.textContent = 'File này không phải bản sao lưu của MyStudySpace.'; }
    e.target.value = '';
  };
}
