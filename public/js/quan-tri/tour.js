/* =========================================================
   quan-tri/tour.js – danh sách tour (/quan-tri/tour) – F20
   - Lấy dữ liệu: GET /api/admin/tours?q=&trang_thai=&mien=&cap_do=&page=
   - Ẩn/hiện: PATCH /api/admin/tours/:id/status; Xóa: DELETE /api/admin/tours/:id (chỉ tour chưa có đơn).
   - Điều hành: chỉ xem (nút ghi có class only-admin bị ẩn; API vẫn chặn 403).
   ========================================================= */
(function () {
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';
  const safeImage = (p) => (typeof p === 'string' && /^\/[\w\-./]+$/.test(p) ? p : FALLBACK_IMAGE);
  const form = document.getElementById('filter-form');
  const rows = document.getElementById('tour-rows');
  const FIELDS = ['q', 'trang_thai', 'mien', 'cap_do'];

  // Bộ lọc nằm trên địa chỉ trang (?q=...&page=2) để bấm F5 hoặc quay lại vẫn giữ
  function readParams() {
    const p = new URLSearchParams(location.search);
    FIELDS.forEach((f) => { form.elements[f].value = p.get(f) || ''; });
    return p;
  }

  function messageRow(text) {
    rows.textContent = '';
    const tr = el('tr');
    const td = el('td', 'ad-empty', text);
    td.colSpan = 8;
    tr.appendChild(td);
    rows.appendChild(tr);
  }

  function actionButton(text, cls, onClick) {
    const b = el('button', 'btn btn-sm ' + cls, text);
    b.type = 'button';
    b.addEventListener('click', () => onClick(b));
    return b;
  }

  async function toggleStatus(tour, btn) {
    const toHidden = tour.trang_thai === 'hien';
    if (toHidden) {
      const ok = await Admin.confirm(`Ẩn tour "${tour.ten_tour}"? Khách sẽ không thấy và không đặt được tour này nữa (đơn đã đặt không bị ảnh hưởng).`, 'Ẩn tour', true);
      if (!ok) return;
    }
    btn.disabled = true;
    try {
      await api(`/api/admin/tours/${tour.id}/status`, { method: 'PATCH', body: { trang_thai: toHidden ? 'an' : 'hien' } });
      Admin.notify(toHidden ? `Đã ẩn tour "${tour.ten_tour}".` : `Đã hiện lại tour "${tour.ten_tour}".`);
      load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
      btn.disabled = false;
    }
  }

  async function removeTour(tour, btn) {
    const ok = await Admin.confirm(`Xóa hẳn tour "${tour.ten_tour}"? Lịch trình, ảnh và các đợt khởi hành (chưa có đơn) cũng bị xóa. Không hoàn tác được.`, 'Xóa tour', true);
    if (!ok) return;
    btn.disabled = true;
    try {
      await api(`/api/admin/tours/${tour.id}`, { method: 'DELETE', body: {} });
      Admin.notify(`Đã xóa tour "${tour.ten_tour}".`);
      load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
      btn.disabled = false;
    }
  }

  function renderRow(t) {
    const tr = el('tr');

    const imgTd = el('td');
    const img = el('img', 'thumb');
    img.src = safeImage(t.anh_dai_dien);
    img.alt = '';
    img.loading = 'lazy';
    imgTd.appendChild(img);

    const nameTd = el('td', 'ad-clip'); // rộng tối thiểu 140px, điện thoại không bị bóp còn 1 chữ/dòng
    nameTd.appendChild(el('div', 'fw-semibold', t.ten_tour));
    nameTd.appendChild(el('div', 'ad-muted', `${t.tinh} · ${LABELS.mien[t.mien] || ''} · ${LABELS.loai_hinh[t.loai_hinh] || ''}${t.noi_bat ? ' · Nổi bật' : ''}`));

    const depTd = el('td');
    const depLink = el('a', '', `${t.so_dot_sap_toi} đợt`);
    depLink.href = '/quan-tri/lich-khoi-hanh?tour_id=' + encodeURIComponent(t.id);
    depTd.appendChild(depLink);

    const stTd = el('td');
    stTd.appendChild(Admin.badge(t.trang_thai, t.trang_thai === 'hien' ? 'Đang hiện' : 'Đang ẩn'));

    const actTd = el('td', 'actions text-end');
    const edit = el('a', 'btn btn-sm btn-outline-primary me-1', Admin.isAdmin() ? 'Sửa' : 'Xem');
    edit.href = '/quan-tri/tour-sua?id=' + encodeURIComponent(t.id);
    actTd.appendChild(edit);
    if (Admin.isAdmin()) {
      actTd.appendChild(actionButton(t.trang_thai === 'hien' ? 'Ẩn' : 'Hiện', 'btn-outline-secondary me-1', (b) => toggleStatus(t, b)));
      if (t.so_don === 0) {
        actTd.appendChild(actionButton('Xóa', 'btn-outline-danger', (b) => removeTour(t, b)));
      } else {
        const lock = el('span', 'ad-muted ms-1', `${t.so_don} đơn`);
        lock.title = 'Tour đã có đơn nên chỉ ẩn được, không xóa được';
        actTd.appendChild(lock);
      }
    }

    tr.append(
      imgTd, nameTd,
      el('td', '', LABELS.cap_do[t.cap_do] || t.cap_do),
      el('td', '', t.thoi_luong),
      el('td', 'text-nowrap', `${formatVND(t.gia_tron_goi)} / ${formatVND(t.gia_tu_tuc)}`),
      depTd, stTd, actTd
    );
    return tr;
  }

  async function load() {
    const p = readParams();
    messageRow('Đang tải…');
    try {
      const data = await api('/api/admin/tours?' + p.toString());
      rows.textContent = '';
      if (!data.items.length) messageRow('Không có tour nào khớp bộ lọc.');
      data.items.forEach((t) => rows.appendChild(renderRow(t)));
      document.getElementById('tour-total').textContent = `Tổng cộng ${data.total} tour`;
      Admin.renderPager(document.getElementById('tour-pager'), data.page, data.total_pages, (page) => {
        p.set('page', page);
        history.pushState(null, '', '?' + p.toString());
        load();
      });
    } catch (err) {
      messageRow('Không tải được danh sách tour.');
      Admin.notify(err.message, 'danger');
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    FIELDS.forEach((f) => { const v = form.elements[f].value.trim(); if (v) p.set(f, v); });
    history.pushState(null, '', p.toString() ? '?' + p.toString() : location.pathname);
    load();
  });
  window.addEventListener('popstate', load);

  Admin.ready.then(load);
})();
