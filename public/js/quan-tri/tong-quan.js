/* quan-tri/tong-quan.js – trang /quan-tri/ (lối tắt tới các mục quản trị + số tư vấn mới) */
Admin.ready.then(async (user) => {
  document.getElementById('hello-name').textContent = user.ho_ten;
  try {
    const d = await api('/api/admin/dashboard');
    const badge = document.getElementById('tile-new');
    if (d.so_tu_van_moi > 0) {
      badge.textContent = `${d.so_tu_van_moi} mới`;
      badge.hidden = false;
    }
  } catch {
    // Không lấy được số liệu thì vẫn hiện các lối tắt
  }
});
