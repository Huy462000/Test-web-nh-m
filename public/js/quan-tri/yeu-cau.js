/* =========================================================
   quan-tri/yeu-cau.js – yêu cầu hủy/dời của khách (/quan-tri/yeu-cau) – F32
   - GET  /api/admin/requests?trang_thai=&loai=&page=   (chờ xử lý lên đầu)
   - GET  /api/admin/requests/:id                        (dời: kèm số chỗ còn của đợt mới lúc này)
   - POST /api/admin/requests/:id/approve { ghi_chu? }
   - POST /api/admin/requests/:id/reject  { ly_do }      (bắt buộc lý do)
   Server kiểm tra lại mọi điều kiện (BR-02, BR-10); trang chỉ hiển thị.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('filter-form');
  const rows = $('rq-rows');
  const modalEl = $('rq-modal');
  const FIELDS = ['trang_thai', 'loai'];
  const ST = (v) => Admin.LABELS.trang_thai_yeu_cau[v] || v;
  const LOAI = (v) => Admin.LABELS.loai_yeu_cau[v] || v;
  let current = null;

  const short = (text, n) => (text && text.length > n ? text.slice(0, n) + '…' : text || '');

  // "Dời ngày → 09/01/2027" hoặc "Hủy đơn"
  const requestText = (r) => (r.loai === 'doi' ? `${LOAI(r.loai)} → ${formatDate(r.lich_moi_ngay_di)}` : LOAI(r.loai));

  function orderLink(r) {
    const a = el('a', '', r.ma_don);
    a.href = '/quan-tri/don-hang-chi-tiet?ma=' + encodeURIComponent(r.ma_don);
    return a;
  }

  function renderRow(r) {
    const tr = el('tr');

    const orderTd = el('td', 'ad-clip');
    orderTd.appendChild(el('div')).appendChild(orderLink(r));
    orderTd.appendChild(el('div', 'ad-muted', `${r.khach} · ${r.so_nguoi} người`));

    const stTd = el('td', 'ad-st-cell');
    stTd.appendChild(Admin.badge(r.trang_thai, ST(r.trang_thai)));
    if (r.nguoi_xu_ly) stTd.appendChild(el('div', 'ad-muted', `${r.nguoi_xu_ly} · ${formatDateTime(r.ngay_xu_ly)}`));
    if (r.ghi_chu_xu_ly) stTd.appendChild(el('div', 'ad-note small', short(r.ghi_chu_xu_ly, 80)));

    const actTd = el('td', 'text-end');
    const btn = el('button', 'btn btn-sm text-nowrap ' + (r.co_the_xu_ly ? 'btn-primary' : 'btn-outline-secondary'), r.co_the_xu_ly ? 'Xử lý' : 'Xem');
    btn.type = 'button';
    btn.setAttribute('aria-label', `${r.co_the_xu_ly ? 'Xử lý' : 'Xem'} yêu cầu của đơn ${r.ma_don}`);
    btn.addEventListener('click', () => openModal(r.id));
    actTd.appendChild(btn);

    tr.append(
      el('td', 'text-nowrap', formatDateTime(r.ngay_tao)),
      orderTd,
      Admin.cell(r.ten_tour, 'Đợt ' + formatDate(r.ngay_di), 'ad-clip'),
      el('td', 'text-nowrap', requestText(r)),
      el('td', 'ad-clip ad-note', short(r.ly_do, 120)),
      stTd, actTd
    );
    return tr;
  }

  async function load() {
    const p = Admin.readFilters(form, FIELDS);
    Admin.messageRow(rows, 'Đang tải…', 7);
    try {
      const data = await api('/api/admin/requests?' + p.toString());
      $('pending-count').textContent = `${formatNumber(data.so_cho_xu_ly)} yêu cầu đang chờ xử lý`;
      rows.textContent = '';
      if (!data.items.length) Admin.messageRow(rows, 'Không có yêu cầu nào khớp bộ lọc.', 7);
      data.items.forEach((r) => rows.appendChild(renderRow(r)));
      Admin.pager($('rq-pager'), data, p, load);
    } catch (err) {
      Admin.messageRow(rows, 'Không tải được danh sách yêu cầu.', 7);
      Admin.notify(err.message, 'danger');
    }
  }

  function fillModal(r) {
    current = r;
    $('rq-form-alert').textContent = '';
    Admin.showFieldErrors($('rq-form'), null);
    $('rq-modal-title').textContent = `${LOAI(r.loai)} – đơn ${r.ma_don}`;

    const dl = $('rq-detail');
    dl.textContent = '';
    const add = (label, value) => {
      const dd = el('dd');
      if (value instanceof Node) dd.appendChild(value); else dd.textContent = value || '–';
      dl.append(el('dt', '', label), dd);
    };
    add('Đơn', orderLink(r));
    add('Trạng thái đơn', LABELS.trang_thai_don[r.trang_thai_don] || r.trang_thai_don);
    add('Khách', `${r.khach} · ${r.so_dien_thoai} · ${r.email}`);
    add('Tour', r.ten_tour);
    add('Đợt hiện tại', `${formatDate(r.ngay_di)} – ${formatDate(r.ngay_ve)} · ${r.so_nguoi} người`);
    add('Đã thanh toán', formatVND(r.tong_tien));
    add('Gửi lúc', formatDateTime(r.ngay_tao));
    add('Trạng thái yêu cầu', ST(r.trang_thai));
    if (r.nguoi_xu_ly) add('Người xử lý', `${r.nguoi_xu_ly} · ${formatDateTime(r.ngay_xu_ly)}`);
    if (r.ghi_chu_xu_ly) add('Ghi chú xử lý', r.ghi_chu_xu_ly);
    $('rq-reason').textContent = r.ly_do;

    // Dời: hiện đợt mới + số chỗ còn ngay lúc này (server kiểm tra lại khi bấm Đồng ý)
    const move = $('rq-move-box');
    move.textContent = '';
    if (r.loai === 'doi') {
      const box = el('div', 'border rounded p-2');
      box.appendChild(el('div', 'fw-semibold', `Muốn dời sang: ${formatDate(r.lich_moi_ngay_di)} – ${formatDate(r.lich_moi_ngay_ve)}`));
      if (r.dot_moi) {
        const enough = r.dot_moi.trang_thai === 'mo_ban' && r.dot_moi.so_cho_trong >= r.so_nguoi;
        box.appendChild(el('div', enough ? 'text-success small' : 'text-danger small',
          `Đợt mới: ${LABELS.trang_thai_dot[r.dot_moi.trang_thai] || r.dot_moi.trang_thai}, còn ${r.dot_moi.so_cho_trong} chỗ`
          + (enough ? '' : ' – không đủ cho đơn này, nên từ chối và báo khách chọn đợt khác')));
      }
      move.appendChild(box);
    }

    // Đã xử lý thì chỉ xem
    $('rq-input-box').hidden = !r.co_the_xu_ly;
    $('rq-approve').hidden = !r.co_the_xu_ly;
    $('rq-reject').hidden = !r.co_the_xu_ly;
    $('rq-approve').textContent = r.loai === 'huy' ? 'Đồng ý hủy' : 'Đồng ý dời';
    $('r-ghi_chu').value = '';
  }

  async function openModal(id) {
    try {
      fillModal(await api('/api/admin/requests/' + encodeURIComponent(id)));
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    }
  }

  async function submit(action) {
    const text = $('r-ghi_chu').value.trim();
    if (action === 'reject' && (text.length < 5 || text.length > 200)) {
      Admin.showFieldErrors($('rq-form'), { ghi_chu: 'Vui lòng nhập lý do từ chối (5–200 ký tự)' }, 'r-');
      $('r-ghi_chu').focus();
      return;
    }
    const buttons = [$('rq-approve'), $('rq-reject')];
    buttons.forEach((b) => { b.disabled = true; });
    try {
      const body = action === 'reject' ? { ly_do: text } : { ghi_chu: text };
      const r = await api(`/api/admin/requests/${encodeURIComponent(current.id)}/${action}`, { method: 'POST', body });
      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
      Admin.notify(`Đã ${action === 'reject' ? 'từ chối' : 'đồng ý'} yêu cầu của đơn ${r.ma_don}. Email kết quả đã gửi cho khách.`);
      load();
    } catch (err) {
      // Lỗi ô "ly_do"/"ghi_chu" đều hiện dưới ô ghi chú
      const errors = err.errors ? { ghi_chu: err.errors.ly_do || err.errors.ghi_chu } : null;
      Admin.showFieldErrors($('rq-form'), errors, 'r-');
      showAlert($('rq-form-alert'), err.message);
    } finally {
      buttons.forEach((b) => { b.disabled = false; });
    }
  }

  $('rq-approve').addEventListener('click', () => submit('approve'));
  $('rq-reject').addEventListener('click', () => submit('reject'));
  $('rq-form').addEventListener('submit', (e) => e.preventDefault());

  Admin.bindFilters(form, FIELDS, load);
  Admin.ready.then(load);
})();
