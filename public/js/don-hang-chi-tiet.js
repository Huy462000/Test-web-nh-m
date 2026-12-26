/* =========================================================
   don-hang-chi-tiet.js – chi tiết 1 đơn (/don-hang-chi-tiet?ma_don=TRK-...) – F13
   - GET /api/account/orders/:maDon: chỉ chủ đơn xem được (đơn người khác → 404).
   - Đơn chờ thanh toán còn hạn (co_the_huy do server tính): nút "Tiếp tục thanh toán" và "Hủy đơn".
   - Hủy: hỏi xác nhận bằng modal Bootstrap → POST /api/bookings/:maDon/cancel → tải lại đơn.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const STATUS = LABELS.trang_thai_don;
  const maDon = new URLSearchParams(location.search).get('ma_don') || '';

  function showError(message) {
    $('page-loading').hidden = true;
    $('order-content').hidden = true;
    $('page-error').hidden = false;
    $('page-error-text').textContent = message;
  }

  function render(order) {
    document.title = order.ma_don + ' | Trekaholic';
    $('order-code').textContent = order.ma_don;
    $('cancel-code').textContent = order.ma_don;
    const status = $('order-status');
    status.textContent = STATUS[order.trang_thai] || order.trang_thai;
    status.className = 'acc-status is-' + order.trang_thai;

    // Tour và đợt
    $('order-tour-link').textContent = order.tour.ten_tour;
    $('order-tour-link').href = '/tour-chi-tiet?slug=' + encodeURIComponent(order.tour.slug);
    $('order-dates').textContent = `${formatDate(order.dot.ngay_di)} – ${formatDate(order.dot.ngay_ve)} · ${order.tour.thoi_luong} · ${order.tour.tinh}`;
    $('order-class').textContent = LABELS.hang_ve[order.hang_ve] || order.hang_ve;
    $('order-guests').textContent = order.so_nguoi + ' người';
    $('order-created').textContent = formatDateTime(order.ngay_tao);

    // Người đi
    const people = $('order-people');
    people.textContent = '';
    order.nguoi_di.forEach((p) => {
      const li = el('li');
      li.appendChild(el('b', null, p.ho_ten));
      const extra = [`sinh năm ${p.nam_sinh}`];
      if (p.so_dien_thoai) extra.push(p.so_dien_thoai);
      if (p.lien_he_khan_cap) extra.push('khẩn cấp: ' + p.lien_he_khan_cap);
      li.appendChild(el('span', null, ' – ' + extra.join(' · ')));
      people.appendChild(li);
    });

    // Chi tiết giá (số do server tính – BR-03, BR-04)
    $('sum-ticket-text').textContent = `${formatVND(order.don_gia_ve)} × ${order.so_nguoi} người`;
    $('sum-ticket').textContent = formatVND(order.tien_ve);
    const gearBox = $('sum-gear-list');
    gearBox.textContent = '';
    order.trang_bi.forEach((g) => {
      const row = el('div', 'acc-row');
      row.append(el('span', null, `${g.ten} × ${g.so_luong}`), el('span', null, formatVND(g.thanh_tien)));
      gearBox.appendChild(row);
    });
    $('sum-discount-row').hidden = !order.giam_gia;
    $('sum-discount').textContent = '−' + formatVND(order.giam_gia);
    $('sum-total').textContent = formatVND(order.tong_tien);

    // Lịch sử trạng thái (nhat_ky_don)
    const timeline = $('order-timeline');
    timeline.textContent = '';
    order.lich_su.forEach((l) => {
      const li = el('li');
      li.appendChild(el('b', null, STATUS[l.sang_trang_thai] || l.sang_trang_thai));
      const time = el('time', null, `${formatDateTime(l.ngay_tao)} · ${l.nguoi_thuc_hien}`);
      time.dateTime = String(l.ngay_tao).replace(' ', 'T');
      li.appendChild(time);
      if (l.ghi_chu) li.appendChild(el('small', null, l.ghi_chu));
      timeline.appendChild(li);
    });

    // Nút cho đơn đang chờ thanh toán
    $('pending-actions').hidden = !order.co_the_huy;
    $('continue-link').href = '/xac-nhan-don?ma_don=' + encodeURIComponent(order.ma_don);

    const alertBox = $('order-alert');
    alertBox.textContent = '';
    if (order.co_the_huy) {
      showAlert(alertBox, `Đơn đang giữ chỗ tới ${formatDateTime(order.het_han_luc)}. Sau thời gian này chưa thanh toán thì chỗ sẽ được mở lại.`, 'warning');
    }
  }

  async function load() {
    let order;
    try {
      order = await api('/api/account/orders/' + encodeURIComponent(maDon));
    } catch (error) {
      if (error.status === 404) return showError('Không tìm thấy đơn. Hãy kiểm tra lại mã đơn hoặc đăng nhập đúng tài khoản đã đặt.');
      return showError(error.message);
    }
    $('page-loading').hidden = true;
    $('page-error').hidden = true;
    $('order-content').hidden = false;
    render(order);
  }

  // ---------- Hủy đơn ----------
  const modalEl = $('cancel-modal');
  modalEl.addEventListener('show.bs.modal', () => { $('cancel-error').textContent = ''; });
  $('cancel-confirm').addEventListener('click', async () => {
    const button = $('cancel-confirm');
    button.disabled = true;
    button.textContent = 'Đang hủy…';
    try {
      await api('/api/bookings/' + encodeURIComponent(maDon) + '/cancel', { method: 'POST', body: {} });
      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
      await load();
      showAlert($('order-alert'), 'Đã hủy đơn. Chỗ đã được mở lại cho khách khác.', 'success');
    } catch (error) {
      showAlert($('cancel-error'), error.message);
      // 409: đơn vừa hết hạn / đã đổi trạng thái → tải lại để hiện trạng thái thật
      if (error.status === 409) load();
    } finally {
      button.disabled = false;
      button.textContent = 'Hủy đơn';
    }
  });

  (async function init() {
    await requireLogin(); // chưa đăng nhập → đăng nhập rồi quay lại đúng đơn này
    if (!/^TRK-[A-Z0-9]{8}$/.test(maDon)) return showError('Đường dẫn thiếu mã đơn hoặc mã đơn không đúng.');
    load();
  })();
})();
