/* =========================================================
   xac-nhan-don.js – trang xác nhận đơn (/xac-nhan-don?ma_don=TRK-...) – F40
   - Gọi GET /api/account/orders/:maDon (chỉ chủ đơn xem được).
   - Đồng hồ đếm ngược dùng giay_con_lai do SERVER tính (không phụ thuộc giờ máy khách).
   - Nút "Thanh toán qua VNPay" tạm tắt, sẽ mở ở Bước 7.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const STATUS = {
    cho_thanh_toan: 'Chờ thanh toán',
    da_xac_nhan: 'Đã xác nhận',
    het_han: 'Hết hạn giữ chỗ',
    da_huy: 'Đã hủy',
    yeu_cau_huy_doi: 'Yêu cầu hủy/dời',
    can_hoan_tien: 'Cần hoàn tiền',
    da_hoan_tien: 'Đã hoàn tiền',
    hoan_thanh: 'Hoàn thành',
  };

  const maDon = new URLSearchParams(location.search).get('ma_don') || '';
  let timerId = null;

  function showError(message) {
    $('page-loading').hidden = true;
    $('order-content').hidden = true;
    $('page-error').hidden = false;
    $('page-error-text').textContent = message;
  }

  // '2026-12-26 10:54:23' → '10:54 26/12/2026'
  const formatDateTime = (s) => (s ? `${s.slice(11, 16)} ${formatDate(s.slice(0, 10))}` : '');

  function render(order) {
    document.title = order.ma_don + ' | Trekaholic';
    $('order-code').textContent = order.ma_don;
    const status = $('order-status');
    status.textContent = STATUS[order.trang_thai] || order.trang_thai;
    status.className = 'bk-status is-' + order.trang_thai;

    $('order-tour-link').textContent = order.tour.ten_tour;
    $('order-tour-link').href = '/tour-chi-tiet?slug=' + encodeURIComponent(order.tour.slug);
    $('order-dates').textContent = `${formatDate(order.dot.ngay_di)} – ${formatDate(order.dot.ngay_ve)} · ${order.tour.thoi_luong} · ${order.tour.tinh}`;
    $('order-class').textContent = order.hang_ve === 'tu_tuc' ? 'Tự túc di chuyển' : 'Trọn gói (có xe đưa đón)';
    $('order-guests').textContent = order.so_nguoi + ' người';
    $('order-created').textContent = formatDateTime(order.ngay_tao);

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

    $('sum-ticket-text').textContent = `${formatVND(order.don_gia_ve)} × ${order.so_nguoi} người`;
    $('sum-ticket').textContent = formatVND(order.tien_ve);
    const gearBox = $('sum-gear-list');
    gearBox.textContent = '';
    order.trang_bi.forEach((g) => {
      const row = el('div', 'bk-row');
      row.append(el('span', null, `${g.ten} × ${g.so_luong}`), el('span', null, formatVND(g.thanh_tien)));
      gearBox.appendChild(row);
    });
    $('sum-discount-row').hidden = !order.giam_gia;
    $('sum-discount').textContent = '−' + formatVND(order.giam_gia);
    $('sum-total').textContent = formatVND(order.tong_tien);

    // Trạng thái khác "chờ thanh toán" → không đếm ngược, báo cho khách
    const alertBox = $('order-alert');
    alertBox.textContent = '';
    if (order.trang_thai === 'cho_thanh_toan' && order.giay_con_lai > 0) {
      startTimer(order.giay_con_lai);
      showAlert(alertBox, `Đặt chỗ thành công! Vui lòng thanh toán trước ${formatDateTime(order.het_han_luc)}, sau thời gian này chỗ sẽ được mở lại cho khách khác.`, 'success');
    } else {
      stopTimer();
      if (order.trang_thai === 'het_han' || order.trang_thai === 'cho_thanh_toan') {
        showExpired(order);
      }
    }
  }

  function showExpired(order) {
    const alertBox = $('order-alert');
    showAlert(alertBox, 'Đơn đã hết hạn giữ chỗ vì chưa thanh toán trong 15 phút. Bạn có thể đặt lại nếu đợt còn chỗ.', 'warning');
    const again = el('a', 'bk-btn', 'Đặt lại tour này');
    again.href = '/tour-chi-tiet?slug=' + encodeURIComponent(order.tour.slug) + '#dat-tour';
    alertBox.firstChild.appendChild(document.createElement('br'));
    alertBox.firstChild.appendChild(again);
    $('pay-note').textContent = 'Đơn đã hết hạn nên không thể thanh toán.';
  }

  // ---------- Đồng hồ đếm ngược ----------
  function startTimer(seconds) {
    stopTimer();
    const endAt = Date.now() + seconds * 1000; // tính theo số giây server trả về
    const box = $('timer-box');
    box.hidden = false;
    const tick = () => {
      const left = Math.max(0, Math.round((endAt - Date.now()) / 1000));
      const mm = String(Math.floor(left / 60)).padStart(2, '0');
      const ss = String(left % 60).padStart(2, '0');
      $('timer').textContent = `${mm}:${ss}`;
      box.classList.toggle('is-low', left <= 120);
      if (left <= 0) {
        stopTimer();
        // Hết giờ → hỏi lại server trạng thái thật (server chuyển đơn sang het_han)
        setTimeout(load, 1500);
      }
    };
    tick();
    timerId = setInterval(tick, 1000);
  }
  function stopTimer() {
    if (timerId) clearInterval(timerId);
    timerId = null;
    $('timer-box').hidden = true;
  }

  async function load() {
    let order;
    try {
      order = await api('/api/account/orders/' + encodeURIComponent(maDon));
    } catch (error) {
      if (error.status === 404) return showError('Không tìm thấy đơn. Hãy kiểm tra lại đường dẫn hoặc đăng nhập đúng tài khoản đã đặt.');
      return showError(error.message);
    }
    $('page-loading').hidden = true;
    $('page-error').hidden = true;
    $('order-content').hidden = false;
    render(order);
  }

  (async function init() {
    await requireLogin(); // chưa đăng nhập → đăng nhập rồi quay lại đúng đơn này
    if (!/^TRK-[A-Z0-9]{8}$/.test(maDon)) return showError('Đường dẫn thiếu mã đơn hoặc mã đơn không đúng.');
    load();
  })();
})();
