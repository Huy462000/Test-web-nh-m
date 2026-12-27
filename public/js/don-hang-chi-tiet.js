/* =========================================================
   don-hang-chi-tiet.js – chi tiết 1 đơn (/don-hang-chi-tiet?ma_don=TRK-...) – F13
   - GET /api/account/orders/:maDon: chỉ chủ đơn xem được (đơn người khác → 404).
   - Đơn chờ thanh toán còn hạn (co_the_huy do server tính): nút "Tiếp tục thanh toán" và "Hủy đơn".
   - Hủy: hỏi xác nhận bằng modal Bootstrap → POST /api/bookings/:maDon/cancel → tải lại đơn.
   - Đơn đã thanh toán, trước ngày đi (co_the_yeu_cau do server tính – BR-10): "Yêu cầu dời ngày" / "Yêu cầu hủy".
     GET /api/account/orders/:maDon/change-options (số tiền đã trả, các đợt dời được)
     → POST /api/account/orders/:maDon/change-request { loai, ly_do, lich_moi_id? } (F14).
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const STATUS = LABELS.trang_thai_don;
  const maDon = new URLSearchParams(location.search).get('ma_don') || '';
  const REQ_TYPE = { huy: 'Hủy đơn', doi: 'Dời ngày' };
  const REQ_STATE = { cho_xu_ly: 'Đang chờ xử lý', dong_y: 'Đã đồng ý', tu_choi: 'Đã từ chối' };

  // Khối "Yêu cầu hủy/dời": yêu cầu gần nhất và kết quả xử lý
  function renderRequest(order) {
    const r = order.yeu_cau;
    $('request-panel').hidden = !r;
    const box = $('request-info');
    box.textContent = '';
    if (!r) return;
    const head = el('p', 'mb-2');
    const title = r.loai === 'doi' && r.lich_moi
      ? `${REQ_TYPE.doi} sang ${formatDate(r.lich_moi.ngay_di)} – ${formatDate(r.lich_moi.ngay_ve)}`
      : REQ_TYPE[r.loai];
    head.append(el('b', null, title + ' '), el('span', 'acc-request-state is-' + r.trang_thai, REQ_STATE[r.trang_thai] || r.trang_thai));
    box.appendChild(head);
    box.appendChild(el('p', 'acc-muted mb-1', `Gửi lúc ${formatDateTime(r.ngay_tao)} · Lý do: ${r.ly_do}`));
    if (r.trang_thai !== 'cho_xu_ly') {
      const note = r.ghi_chu_xu_ly ? ` – ${r.trang_thai === 'tu_choi' ? 'Lý do' : 'Ghi chú'}: ${r.ghi_chu_xu_ly}` : '';
      box.appendChild(el('p', 'mb-0', `Trekaholic phản hồi lúc ${formatDateTime(r.ngay_xu_ly)}${note}`));
    } else {
      box.appendChild(el('p', 'mb-0', 'Chỗ của bạn vẫn được giữ trong lúc chờ. Kết quả sẽ được gửi qua email.'));
    }
  }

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
    // Hoàn tiền thủ công do nhân viên ghi nhận
    const refunded = order.so_tien_hoan !== null && order.so_tien_hoan !== undefined;
    $('sum-refund-row').hidden = !refunded;
    if (refunded) {
      $('sum-refund-text').textContent = 'Đã hoàn ngày ' + formatDate(order.ngay_hoan_tien);
      $('sum-refund').textContent = formatVND(order.so_tien_hoan);
    }
    renderRequest(order);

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
    $('request-actions').hidden = !order.co_the_yeu_cau;
    $('review-actions').hidden = order.trang_thai !== 'hoan_thanh';
    $('continue-link').href = '/xac-nhan-don?ma_don=' + encodeURIComponent(order.ma_don);

    const alertBox = $('order-alert');
    alertBox.textContent = '';
    if (order.co_the_huy) {
      showAlert(alertBox, `Đơn đang giữ chỗ tới ${formatDateTime(order.het_han_luc)}. Sau thời gian này chưa thanh toán thì chỗ sẽ được mở lại.`, 'warning');
    } else if (order.trang_thai === 'can_hoan_tien') {
      showAlert(alertBox, 'Đơn đang chờ hoàn tiền. Nhân viên Trekaholic sẽ liên hệ để trao đổi mức hoàn và chuyển khoản cho bạn.', 'info');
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

  // ---------- Yêu cầu hủy / dời ngày (F14) ----------
  const reqModal = $('request-modal');
  const reqForm = $('request-form');
  let reqType = 'huy';

  function clearRequestErrors() {
    $('request-error').textContent = '';
    ['lich_moi_id', 'ly_do'].forEach((k) => { $('err-' + k).textContent = ''; });
    $('request-dot').classList.remove('is-invalid');
    $('request-reason').classList.remove('is-invalid');
  }

  function showRequestErrors(errors) {
    if (!errors) return;
    if (errors.lich_moi_id) { $('err-lich_moi_id').textContent = errors.lich_moi_id; $('request-dot').classList.add('is-invalid'); }
    if (errors.ly_do) { $('err-ly_do').textContent = errors.ly_do; $('request-reason').classList.add('is-invalid'); }
  }

  async function openRequest(type) {
    reqType = type;
    let opt;
    try {
      opt = await api('/api/account/orders/' + encodeURIComponent(maDon) + '/change-options');
    } catch (error) {
      showAlert($('order-alert'), error.message);
      return;
    }
    if (!opt.co_the_yeu_cau) {
      showAlert($('order-alert'), opt.ly_do_khong_duoc, 'warning');
      load();
      return;
    }
    clearRequestErrors();
    $('request-reason').value = '';
    $('request-modal-title').textContent = type === 'huy' ? 'Yêu cầu hủy đơn' : 'Yêu cầu dời ngày khởi hành';

    // Số tiền đã thanh toán (số do server trả) – không tự tính % hoàn
    const money = $('request-money');
    money.textContent = '';
    money.append(el('span', null, 'Bạn đã thanh toán'), el('b', null, formatVND(opt.da_thanh_toan)));
    $('request-policy').textContent = type === 'huy'
      ? 'Hoàn tiền được làm thủ công: mức hoàn cụ thể nhân viên Trekaholic sẽ trao đổi trực tiếp với bạn khi xử lý yêu cầu. Trong lúc chờ, chỗ của bạn vẫn được giữ.'
      : `Chỉ dời sang đợt khác của cùng tour còn đủ ${opt.so_nguoi} chỗ. Không thu thêm phí, số tiền đã thanh toán giữ nguyên. Đợt hiện tại: ${formatDate(opt.dot_hien_tai.ngay_di)}.`;

    // Ô chọn đợt (chỉ khi dời)
    const select = $('request-dot');
    select.textContent = '';
    $('move-field').hidden = type !== 'doi';
    const submit = $('request-submit');
    submit.disabled = false;
    if (type === 'doi') {
      if (!opt.dot_co_the_doi.length) {
        select.appendChild(el('option', null, 'Hiện chưa có đợt nào còn đủ chỗ'));
        select.firstChild.value = '';
        submit.disabled = true;
      } else {
        select.appendChild(el('option', null, '– Chọn đợt –')).value = '';
        opt.dot_co_the_doi.forEach((d) => {
          const o = el('option', null, `${formatDate(d.ngay_di)} – ${formatDate(d.ngay_ve)} · còn ${d.so_cho_trong} chỗ`);
          o.value = String(d.id);
          select.appendChild(o);
        });
      }
    }
    submit.textContent = type === 'huy' ? 'Gửi yêu cầu hủy' : 'Gửi yêu cầu dời';
    submit.className = 'acc-btn' + (type === 'huy' ? ' acc-btn-danger' : '');
    bootstrap.Modal.getOrCreateInstance(reqModal).show();
  }

  $('refund-button').addEventListener('click', () => openRequest('huy'));
  $('move-button').addEventListener('click', () => openRequest('doi'));

  reqForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    clearRequestErrors();
    // Kiểm tra sơ bộ cho tiện; server kiểm tra lại toàn bộ
    const body = { loai: reqType, ly_do: $('request-reason').value.trim() };
    const errors = {};
    if (body.ly_do.length < 10 || body.ly_do.length > 500) errors.ly_do = 'Vui lòng nhập lý do từ 10 đến 500 ký tự';
    if (reqType === 'doi') {
      body.lich_moi_id = Number($('request-dot').value) || null;
      if (!body.lich_moi_id) errors.lich_moi_id = 'Vui lòng chọn đợt khởi hành mới';
    }
    if (Object.keys(errors).length) { showRequestErrors(errors); return; }

    const button = $('request-submit');
    button.disabled = true;
    try {
      const order = await api('/api/account/orders/' + encodeURIComponent(maDon) + '/change-request', { method: 'POST', body });
      bootstrap.Modal.getOrCreateInstance(reqModal).hide();
      render(order);
      showAlert($('order-alert'), 'Đã gửi yêu cầu. Nhân viên Trekaholic sẽ xử lý và báo kết quả qua email.', 'success');
    } catch (error) {
      showRequestErrors(error.errors);
      showAlert($('request-error'), error.message);
    } finally {
      button.disabled = false;
    }
  });

  (async function init() {
    await requireLogin(); // chưa đăng nhập → đăng nhập rồi quay lại đúng đơn này
    if (!/^TRK-[A-Z0-9]{8}$/.test(maDon)) return showError('Đường dẫn thiếu mã đơn hoặc mã đơn không đúng.');
    load();
  })();
})();
