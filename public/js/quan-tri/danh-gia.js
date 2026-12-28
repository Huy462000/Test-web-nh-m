/* =========================================================
   quan-tri/danh-gia.js – duyệt/ẩn đánh giá (/quan-tri/danh-gia) – F38, BR-11
   - GET   /api/admin/reviews?trang_thai=&so_sao=&tour_id=&page=
   - PATCH /api/admin/reviews/:id { trang_thai: 'an', ly_do } | { trang_thai: 'hien' }
   - GET   /api/admin/tours/options  (ô chọn tour)
   Quyền do API kiểm tra (chỉ Quản trị; Phần 3 mở thêm Marketing); trang chỉ hiển thị.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('filter-form');
  const rows = $('rv-rows');
  const FIELDS = ['trang_thai', 'so_sao', 'tour_id'];
  const ST = (v) => Admin.LABELS.trang_thai_danh_gia[v] || v;
  const starText = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  const short = (text, n) => (text && text.length > n ? text.slice(0, n) + '…' : text || '');

  function renderRow(r) {
    const tr = el('tr');

    const tourTd = el('td', 'ad-clip');
    const tourLink = el('a', '', r.ten_tour);
    tourLink.href = '/tour-chi-tiet?slug=' + encodeURIComponent(r.slug);
    tourLink.target = '_blank';
    tourLink.rel = 'noopener';
    tourTd.appendChild(el('div')).appendChild(tourLink);
    tourTd.appendChild(el('div', 'ad-muted', 'Đợt ' + formatDate(r.ngay_di)));

    const userTd = el('td', 'ad-clip');
    userTd.appendChild(el('div', '', r.khach));
    const orderLink = el('a', 'ad-muted', r.ma_don);
    orderLink.href = '/quan-tri/don-hang-chi-tiet?ma=' + encodeURIComponent(r.ma_don);
    userTd.appendChild(el('div')).appendChild(orderLink);

    const starTd = el('td', 'text-nowrap ad-stars', starText(r.so_sao));
    starTd.setAttribute('aria-label', r.so_sao + ' sao');

    const stTd = el('td', 'ad-st-cell');
    stTd.appendChild(Admin.badge(r.trang_thai, ST(r.trang_thai)));
    if (r.ly_do_an) {
      const who = [r.nguoi_an, r.an_luc ? formatDateTime(r.an_luc) : ''].filter(Boolean).join(' · ');
      stTd.appendChild(el('div', 'ad-note small', (r.trang_thai === 'an' ? 'Lý do: ' : 'Lần ẩn trước: ') + short(r.ly_do_an, 80)));
      if (who) stTd.appendChild(el('div', 'ad-muted', who));
    }

    const actTd = el('td', 'text-end');
    const hide = r.trang_thai === 'hien';
    const btn = el('button', 'btn btn-sm text-nowrap ' + (hide ? 'btn-outline-danger' : 'btn-outline-primary'), hide ? 'Ẩn' : 'Hiện lại');
    btn.type = 'button';
    btn.setAttribute('aria-label', `${hide ? 'Ẩn' : 'Hiện lại'} đánh giá của đơn ${r.ma_don}`);
    btn.addEventListener('click', () => (hide ? hideReview(r) : showReview(r)));
    actTd.appendChild(btn);

    tr.append(
      el('td', 'text-nowrap', formatDateTime(r.ngay_tao)),
      tourTd, userTd, starTd,
      el('td', 'ad-clip ad-note', r.noi_dung ? short(r.noi_dung, 160) : '(không có nhận xét)'),
      stTd, actTd
    );
    return tr;
  }

  async function load() {
    const p = Admin.readFilters(form, FIELDS);
    Admin.messageRow(rows, 'Đang tải…', 7);
    try {
      const data = await api('/api/admin/reviews?' + p.toString());
      $('rv-total').textContent = `${formatNumber(data.total)} đánh giá`;
      rows.textContent = '';
      if (!data.items.length) Admin.messageRow(rows, 'Không có đánh giá nào khớp bộ lọc.', 7);
      data.items.forEach((r) => rows.appendChild(renderRow(r)));
      Admin.pager($('rv-pager'), data, p, load);
    } catch (err) {
      Admin.messageRow(rows, 'Không tải được danh sách đánh giá.', 7);
      Admin.notify(err.message, 'danger');
    }
  }

  async function hideReview(r) {
    const lyDo = await Admin.prompt(`Ẩn đánh giá ${r.so_sao} sao của ${r.khach} (đơn ${r.ma_don})? Khách vẫn thấy đánh giá của mình kèm lý do này.`,
      { title: 'Ẩn đánh giá', label: 'Lý do ẩn', okText: 'Ẩn đánh giá', danger: true, min: 5, max: 255 });
    if (lyDo === null) return;
    await patch(r, { trang_thai: 'an', ly_do: lyDo }, 'Đã ẩn đánh giá.');
  }

  async function showReview(r) {
    if (!(await Admin.confirm(`Hiện lại đánh giá của ${r.khach} (đơn ${r.ma_don}) trên trang tour?`, 'Hiện lại'))) return;
    await patch(r, { trang_thai: 'hien' }, 'Đã hiện lại đánh giá.');
  }

  async function patch(r, body, message) {
    try {
      await api('/api/admin/reviews/' + encodeURIComponent(r.id), { method: 'PATCH', body });
      Admin.notify(message);
      load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    }
  }

  // Ô chọn tour: lỗi thì vẫn dùng được các bộ lọc khác
  async function loadTourOptions() {
    try {
      const tours = await api('/api/admin/reviews/tour-options'); // API riêng, Marketing dùng được
      const select = $('f-tour_id');
      tours.forEach((t) => {
        const opt = el('option', '', t.ten_tour);
        opt.value = String(t.id);
        select.appendChild(opt);
      });
    } catch (err) { /* bỏ qua */ }
  }

  Admin.ready.then(async () => {
    await loadTourOptions(); // điền ô tour trước để giữ bộ lọc tour_id trên URL
    Admin.bindFilters(form, FIELDS, load);
    load();
  });
})();
