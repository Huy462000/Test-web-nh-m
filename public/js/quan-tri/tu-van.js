/* =========================================================
   quan-tri/tu-van.js – yêu cầu tư vấn (/quan-tri/tu-van) – F31
   - GET /api/admin/consultations?q=&trang_thai=&tu_ngay=&den_ngay=&page= (ngày = ngày dự kiến đi)
   - PATCH /api/admin/consultations/:id { trang_thai, ghi_chu_noi_bo }
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('filter-form');
  const rows = $('cs-rows');
  const csForm = $('cs-form');
  const modalEl = $('cs-modal');
  const FIELDS = ['q', 'trang_thai', 'tu_ngay', 'den_ngay'];
  const ST = (v) => Admin.LABELS.trang_thai_tu_van[v] || v;
  let editing = null;

  // Cắt ngắn nội dung dài trong bảng (nội dung đầy đủ xem trong hộp thoại)
  const short = (text, n) => (text && text.length > n ? text.slice(0, n) + '…' : text || '');

  function renderRow(c) {
    const tr = el('tr');
    const interest = [];
    if (c.ten_tour) interest.push(c.ten_tour);
    if (c.so_nguoi_du_kien) interest.push(`${c.so_nguoi_du_kien} người`);
    if (c.ngay_du_kien) interest.push('Dự kiến ' + formatDate(c.ngay_du_kien));

    const stTd = el('td');
    stTd.appendChild(Admin.badge(c.trang_thai, ST(c.trang_thai)));

    const noteTd = el('td', 'ad-clip');
    noteTd.appendChild(el('div', 'ad-note', short(c.ghi_chu_noi_bo, 80) || '–'));
    if (c.nguoi_xu_ly) noteTd.appendChild(el('div', 'ad-muted', 'Cập nhật: ' + c.nguoi_xu_ly));

    const actTd = el('td', 'text-end');
    const btn = el('button', 'btn btn-sm btn-outline-primary', 'Xử lý');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Xử lý yêu cầu của ' + c.ho_ten);
    btn.addEventListener('click', () => openModal(c));
    actTd.appendChild(btn);

    const contact = [c.so_dien_thoai, c.email].filter(Boolean).join(' · ');
    tr.append(
      el('td', 'text-nowrap', formatDateTime(c.ngay_tao)),
      Admin.cell(c.ho_ten, contact, 'ad-clip'),
      el('td', 'ad-clip', interest.join(' · ') || '–'),
      el('td', 'ad-clip ad-note', short(c.noi_dung, 120)),
      stTd, noteTd, actTd
    );
    return tr;
  }

  async function load() {
    const p = Admin.readFilters(form, FIELDS);
    Admin.messageRow(rows, 'Đang tải…', 7);
    try {
      const data = await api('/api/admin/consultations?' + p.toString());
      $('new-count').textContent = `${formatNumber(data.so_moi)} yêu cầu mới chưa xử lý`;
      rows.textContent = '';
      if (!data.items.length) Admin.messageRow(rows, 'Không có yêu cầu nào khớp bộ lọc.', 7);
      data.items.forEach((c) => rows.appendChild(renderRow(c)));
      Admin.pager($('cs-pager'), data, p, load);
    } catch (err) {
      Admin.messageRow(rows, 'Không tải được danh sách yêu cầu tư vấn.', 7);
      Admin.notify(err.message, 'danger');
    }
  }

  function openModal(c) {
    editing = c;
    $('cs-form-alert').textContent = '';
    Admin.showFieldErrors(csForm, null);
    const dl = $('cs-detail');
    dl.textContent = '';
    const add = (label, value) => dl.append(el('dt', '', label), el('dd', '', value || '–'));
    add('Khách', c.ho_ten);
    add('SĐT', c.so_dien_thoai);
    add('Email', c.email);
    add('Tour', c.ten_tour);
    add('Số người', c.so_nguoi_du_kien ? String(c.so_nguoi_du_kien) : '');
    add('Dự kiến đi', c.ngay_du_kien ? formatDate(c.ngay_du_kien) : '');
    add('Gửi lúc', formatDateTime(c.ngay_tao));
    $('cs-content').textContent = c.noi_dung;
    $('c-trang_thai').value = c.trang_thai;
    $('c-ghi_chu_noi_bo').value = c.ghi_chu_noi_bo || '';
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  csForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('cs-save');
    btn.disabled = true;
    try {
      await api('/api/admin/consultations/' + editing.id, {
        method: 'PATCH',
        body: { trang_thai: $('c-trang_thai').value, ghi_chu_noi_bo: $('c-ghi_chu_noi_bo').value },
      });
      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
      Admin.notify(`Đã cập nhật yêu cầu của ${editing.ho_ten}.`);
      load();
    } catch (err) {
      Admin.showFieldErrors(csForm, err.errors, 'c-');
      showAlert($('cs-form-alert'), err.message);
    } finally {
      btn.disabled = false;
    }
  });

  Admin.bindFilters(form, FIELDS, load);
  Admin.ready.then(load);
})();
