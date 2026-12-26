/* =========================================================
   quan-tri/don-hang-chi-tiet.js – chi tiết đơn (/quan-tri/don-hang-chi-tiet?ma=TRK-...) – F23
   - GET /api/admin/orders/:maDon (kèm hanh_dong: các bước nhân viên được bấm lúc này)
   - PATCH /api/admin/orders/:maDon/status { trang_thai, ly_do } – server kiểm tra lại theo BR-02.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const maDon = new URLSearchParams(location.search).get('ma') || '';
  const S = (v) => LABELS.trang_thai_don[v] || v;

  // Thêm 1 cặp "nhãn: giá trị" vào <dl>
  function info(dl, label, value) {
    dl.append(el('dt', '', label), el('dd', '', value === null || value === undefined || value === '' ? '–' : value));
  }

  function moneyLine(box, label, value, cls = '') {
    const row = el('div', 'ad-money ' + cls);
    row.append(el('span', '', label), el('span', '', value));
    box.appendChild(row);
  }

  function fillTable(tbody, items, colSpan, emptyText, toCells) {
    tbody.textContent = '';
    if (!items.length) { Admin.messageRow(tbody, emptyText, colSpan); return; }
    items.forEach((item, i) => {
      const tr = el('tr');
      toCells(item, i).forEach((text) => tr.appendChild(el('td', '', text === null || text === undefined ? '–' : text)));
      tbody.appendChild(tr);
    });
  }

  const ASK = {
    hoan_thanh: 'Đánh dấu đơn này là "Hoàn thành"? Khách sẽ thấy tour trong lịch sử và được ưu đãi khách cũ cho đơn sau.',
    da_hoan_tien: 'Ghi nhận đã hoàn tiền cho đơn này? Hãy chắc chắn đã chuyển khoản hoàn tiền cho khách (làm thủ công ngoài hệ thống).',
  };
  const REASON_HINT = {
    hoan_thanh: 'Ghi chú (ví dụ: Đoàn đã về an toàn)',
    da_hoan_tien: 'Thông tin hoàn tiền (ví dụ: CK 3.290.000đ ngày 26/12, mã GD…)',
  };

  async function runAction(a, btn) {
    const lyDo = await Admin.prompt(ASK[a.trang_thai], {
      title: a.nhan, label: REASON_HINT[a.trang_thai], okText: a.nhan, min: 3, max: 255,
    });
    if (lyDo === null) return;
    btn.disabled = true;
    try {
      const order = await api(`/api/admin/orders/${encodeURIComponent(maDon)}/status`, {
        method: 'PATCH', body: { trang_thai: a.trang_thai, ly_do: lyDo },
      });
      Admin.notify(`Đã chuyển đơn sang "${S(order.trang_thai)}".`);
      render(order);
    } catch (err) {
      Admin.notify(err.message, 'danger');
      btn.disabled = false;
    }
  }

  function render(o) {
    document.title = `Đơn ${o.ma_don} | Quản trị Trekaholic`;
    $('o-ma').textContent = o.ma_don;
    const st = $('o-status');
    st.textContent = '';
    st.appendChild(Admin.badge(o.trang_thai, S(o.trang_thai)));

    // Nút đổi trạng thái (server đã lọc theo BR-02 + ngày về)
    const actions = $('o-actions');
    actions.textContent = '';
    o.hanh_dong.forEach((a) => {
      const b = el('button', 'btn btn-primary', a.nhan);
      b.type = 'button';
      b.addEventListener('click', () => runAction(a, b));
      actions.appendChild(b);
    });
    const note = {
      da_xac_nhan: 'Đánh dấu "Hoàn thành" được sau ngày về của tour.',
      cho_thanh_toan: 'Đơn đang chờ khách thanh toán qua VNPay (hệ thống tự xác nhận khi thanh toán thành công).',
      yeu_cau_huy_doi: 'Duyệt yêu cầu hủy/dời (F32) sẽ có sau khi làm chức năng khách gửi yêu cầu (F14).',
    }[o.trang_thai];
    $('o-action-note').textContent = o.hanh_dong.length ? '' : (note || 'Đơn ở trạng thái này không có thao tác nào.');

    const tour = $('o-tour');
    tour.textContent = '';
    info(tour, 'Tour', o.ten_tour);
    info(tour, 'Cấp độ', `${LABELS.cap_do[o.cap_do] || o.cap_do} · ${o.thoi_luong}`);
    info(tour, 'Ngày đi – về', `${formatDate(o.ngay_di)} – ${formatDate(o.ngay_ve)}`);
    info(tour, 'Trạng thái đợt', LABELS.trang_thai_dot[o.trang_thai_dot] || o.trang_thai_dot);
    info(tour, 'Hạng vé', LABELS.hang_ve[o.hang_ve] || o.hang_ve);
    info(tour, 'Số người', String(o.so_nguoi));
    const depLink = el('a', '', 'Xem các đơn của đợt này');
    depLink.href = '/quan-tri/don-hang?lich_khoi_hanh_id=' + encodeURIComponent(o.lich_khoi_hanh_id);
    const depDd = el('dd');
    depDd.appendChild(depLink);
    tour.append(el('dt', '', 'Đợt'), depDd);

    const user = $('o-user');
    user.textContent = '';
    info(user, 'Họ tên', o.nguoi_dat);
    info(user, 'Email', o.email);
    info(user, 'SĐT', o.so_dien_thoai);
    info(user, 'Ngày đặt', formatDateTime(o.ngay_tao));
    info(user, 'Đồng ý miễn trừ', formatDateTime(o.dong_y_mien_tru_luc));
    if (o.trang_thai === 'cho_thanh_toan') info(user, 'Giữ chỗ tới', formatDateTime(o.het_han_luc));
    if (o.ghi_chu) info(user, 'Ghi chú', o.ghi_chu);

    const price = $('o-price');
    price.textContent = '';
    moneyLine(price, `Vé: ${formatVND(o.don_gia_ve)} × ${o.so_nguoi}`, formatVND(o.tien_ve));
    moneyLine(price, 'Thuê trang bị', formatVND(o.tien_thue));
    if (o.giam_gia > 0) moneyLine(price, 'Ưu đãi khách cũ', '−' + formatVND(o.giam_gia));
    moneyLine(price, 'Tổng tiền', formatVND(o.tong_tien), 'total');

    const pay = $('o-payments');
    pay.textContent = '';
    if (!o.thanh_toan.length) pay.appendChild(el('p', 'ad-muted mb-0', 'Chưa có giao dịch nào.'));
    o.thanh_toan.forEach((t) => {
      const row = el('div', 'ad-money');
      const left = el('span', '', `${formatDateTime(t.ngay_tao)} · ${t.ngan_hang || '–'} · mã GD ${t.ma_giao_dich || '–'}`);
      const right = el('span');
      right.append(el('span', 'me-2', formatVND(t.so_tien)), Admin.badge(t.ket_qua, Admin.LABELS.ket_qua_tt[t.ket_qua] || t.ket_qua));
      row.append(left, right);
      pay.appendChild(row);
    });

    fillTable($('o-travelers'), o.nguoi_di, 5, 'Không có thông tin người đi.',
      (n, i) => [String(i + 1), n.ho_ten, String(n.nam_sinh), n.so_dien_thoai, n.lien_he_khan_cap]);
    fillTable($('o-gear'), o.trang_bi, 4, 'Không thuê trang bị.',
      (g) => [g.ten, String(g.so_luong), formatVND(g.don_gia), formatVND(g.don_gia * g.so_luong)]);

    const logs = $('o-logs');
    logs.textContent = '';
    o.nhat_ky.forEach((l) => {
      const li = el('li');
      li.appendChild(el('div', 'fw-semibold', l.tu_trang_thai ? `${S(l.tu_trang_thai)} → ${S(l.sang_trang_thai)}` : `Tạo đơn: ${S(l.sang_trang_thai)}`));
      li.appendChild(el('div', 'ad-muted', `${formatDateTime(l.ngay_tao)} · ${l.nguoi_thuc_hien}`));
      if (l.ghi_chu) li.appendChild(el('div', 'ad-note', l.ghi_chu));
      logs.appendChild(li);
    });

    $('o-body').hidden = false;
  }

  Admin.ready.then(async () => {
    try {
      render(await api('/api/admin/orders/' + encodeURIComponent(maDon)));
    } catch (err) {
      $('o-ma').textContent = maDon || '';
      Admin.notify(err.status === 404 ? 'Không tìm thấy đơn này.' : err.message, 'danger');
    }
  });
})();
