// Đặt theme trước khi vẽ để không bị nháy sáng
try { const t = localStorage.getItem('mss-theme'); if (t) document.documentElement.dataset.theme = t; } catch {}
