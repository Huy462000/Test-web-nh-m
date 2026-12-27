/* quan-tri/tong-quan.js – trang /quan-tri/ (lối tắt tới các mục quản trị + số tư vấn mới, số yêu cầu hủy/dời chờ xử lý) */
Admin.ready.then(async (user) => {
  document.getElementById('hello-name').textContent = user.ho_ten;
  try {
    const d = await api('/api/admin/dashboard');
    const badge = document.getElementById('tile-new');
    if (d.so_tu_van_moi > 0) {
      badge.textContent = `${d.so_tu_van_moi} mới`;
      badge.hidden = false;
    }
    const req = document.getElementById('tile-requests');
    if (d.so_yeu_cau_cho_xu_ly > 0) {
      req.textContent = `${d.so_yeu_cau_cho_xu_ly} chờ`;
      req.hidden = false;
    }
  } catch {
    // Không lấy được số liệu thì vẫn hiện các lối tắt
  }
});
