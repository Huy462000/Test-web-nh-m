/* =========================================================
   quan-tri/don-hang.js – danh sách đơn (/quan-tri/don-hang) – F23
   - GET /api/admin/orders?q=&trang_thai=&tour_id=&lich_khoi_hanh_id=&tu_ngay=&den_ngay=&page=
   - Bộ lọc nằm trên địa chỉ trang: F5 / quay lại vẫn giữ. Trang Đợt khởi hành mở sẵn ?lich_khoi_hanh_id=.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('filter-form');
  const rows = $('order-rows');
  const FIELDS = ['q', 'trang_thai', 'tour_id', 'lich_khoi_hanh_id', 'tu_ngay', 'den_ngay'];

  function renderRow(o) {
    const tr = el('tr');
    const maTd = el('td', 'fw-semibold text-nowrap');
    const link = el('a', '', o.ma_don);
    link.href = '/quan-tri/don-hang-chi-tiet?ma=' + encodeURIComponent(o.ma_don);
    maTd.appendChild(link);

    const stTd = el('td');
    stTd.appendChild(Admin.badge(o.trang_thai, LABELS.trang_thai_don[o.trang_thai] || o.trang_thai));

    const goTd = el('td', 'text-end');
    const go = el('a', 'btn btn-sm btn-outline-primary', 'Xem');
    go.href = link.href;
    go.setAttribute('aria-label', 'Xem đơn ' + o.ma_don);
    goTd.appendChild(go);

    tr.append(
      maTd,
      Admin.cell(o.nguoi_dat, o.email, 'ad-clip'),
      Admin.cell(o.ten_tour, 'Khởi hành ' + formatDate(o.ngay_di)),
      el('td', '', String(o.so_nguoi)),
      el('td', 'text-nowrap fw-semibold', formatVND(o.tong_tien)),
      el('td', 'text-nowrap', formatDateTime(o.ngay_tao)),
      stTd, goTd
    );
    return tr;
  }

  async function load() {
    const p = Admin.readFilters(form, FIELDS);
    // Đang lọc theo 1 đợt (mở từ trang Đợt khởi hành) → hiện ghi chú
    const depId = p.get('lich_khoi_hanh_id');
    $('dep-filter').hidden = !depId;
    $('dep-filter').textContent = depId ? `Đang xem đơn của đợt khởi hành #${depId}. Bấm "Xóa bộ lọc" để xem tất cả.` : '';

    Admin.messageRow(rows, 'Đang tải…', 8);
    try {
      const data = await api('/api/admin/orders?' + p.toString());
      rows.textContent = '';
      if (!data.items.length) Admin.messageRow(rows, 'Không có đơn nào khớp bộ lọc.', 8);
      data.items.forEach((o) => rows.appendChild(renderRow(o)));
      $('order-total').textContent = `Tìm thấy ${formatNumber(data.total)} đơn.`;
      Admin.pager($('order-pager'), data, p, load);
    } catch (err) {
      Admin.messageRow(rows, 'Không tải được danh sách đơn.', 8);
      Admin.notify(err.message, 'danger');
    }
  }

  async function loadTours() {
    const tours = await api('/api/admin/tours/options');
    tours.forEach((t) => {
      const opt = el('option', '', t.ten_tour);
      opt.value = String(t.id);
      $('f-tour_id').appendChild(opt);
    });
  }

  Admin.bindFilters(form, FIELDS, load);
  Admin.ready.then(async () => {
    try { await loadTours(); } catch (err) { Admin.notify(err.message, 'danger'); }
    load();
  });
})();
