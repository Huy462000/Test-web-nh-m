/* =========================================================
   quan-tri/lich-khoi-hanh.js – đợt khởi hành (/quan-tri/lich-khoi-hanh?tour_id=...) – F22, F26
   - Danh sách: GET /api/admin/departures?tour_id=&khoang=&trang_thai=&page=
   - Thêm (chỉ Quản trị): POST /api/admin/departures; Sửa: PUT /api/admin/departures/:id
   - Đổi trạng thái (cả Điều hành): PATCH /api/admin/departures/:id/status
   - Số chỗ đã đặt/còn lại, ngày về chính thức do server tính; ngày về ở form chỉ là xem trước.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const filterForm = $('filter-form');
  const rows = $('dep-rows');
  const depForm = $('dep-form');
  const modalEl = $('dep-modal');
  const FIELDS = ['tour_id', 'khoang', 'trang_thai'];
  let tours = [];      // danh sách tour cho ô chọn
  let editing = null;  // đợt đang sửa (null = thêm mới)

  const tourById = (id) => tours.find((t) => String(t.id) === String(id));

  /* ---------- Ngày ---------- */
  function addDays(iso, n) {
    const d = new Date(iso + 'T00:00:00Z');
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function previewReturnDate() {
    const tour = tourById($('d-tour_id').value);
    const ngayDi = $('d-ngay_di').value;
    $('d-ngay_ve').textContent = tour && ngayDi ? formatDate(addDays(ngayDi, tour.so_ngay - 1)) : '–';
  }

  /* ---------- Danh sách ---------- */
  function readParams() {
    const p = new URLSearchParams(location.search);
    FIELDS.forEach((f) => { filterForm.elements[f].value = p.get(f) || (f === 'khoang' ? 'sap_toi' : ''); });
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

  function seatsCell(d) {
    const td = el('td', 'ad-seats');
    td.appendChild(el('div', '', `${d.so_da_dat} / ${d.so_cho}`));
    const bar = el('div', 'progress');
    bar.setAttribute('role', 'progressbar');
    bar.setAttribute('aria-label', 'Tỉ lệ chỗ đã đặt');
    const pct = d.so_cho ? Math.min(100, Math.round((d.so_da_dat / d.so_cho) * 100)) : 0;
    bar.setAttribute('aria-valuenow', String(pct));
    const fill = el('div', 'progress-bar ' + (pct >= 100 ? 'bg-danger' : 'bg-success'));
    fill.style.width = pct + '%';
    bar.appendChild(fill);
    td.appendChild(bar);
    return td;
  }

  // Nút đổi trạng thái: hiện các trạng thái khác trạng thái hiện tại
  const STATUS_ACTIONS = [
    { to: 'mo_ban', text: 'Mở bán' },
    { to: 'dong', text: 'Tạm đóng' },
    { to: 'hoan', text: 'Hoãn' },
  ];

  async function changeStatus(d, to, btn) {
    const name = `${d.ten_tour} – ${formatDate(d.ngay_di)}`;
    const ask = {
      dong: `Tạm đóng bán đợt "${name}"? Khách sẽ không đặt được đợt này. Đơn đã đặt giữ nguyên.`,
      hoan: `Hoãn đợt "${name}"? Khách sẽ không đặt được đợt này. Đơn đã đặt giữ nguyên, cần báo khách riêng.`,
      mo_ban: `Mở bán lại đợt "${name}"?`,
    }[to];
    if (!(await Admin.confirm(ask, STATUS_ACTIONS.find((a) => a.to === to).text, to !== 'mo_ban'))) return;
    btn.disabled = true;
    try {
      await api(`/api/admin/departures/${d.id}/status`, { method: 'PATCH', body: { trang_thai: to } });
      Admin.notify(`Đã chuyển đợt "${name}" sang "${LABELS.trang_thai_dot[to]}".`);
      load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
      btn.disabled = false;
    }
  }

  function renderRow(d) {
    const tr = el('tr');
    const tourTd = el('td');
    const link = el('a', 'fw-semibold', d.ten_tour);
    link.href = '/quan-tri/tour-sua?id=' + encodeURIComponent(d.tour_id);
    tourTd.appendChild(link);
    if (d.tour_trang_thai === 'an') tourTd.appendChild(el('div', 'ad-muted', 'Tour đang ẩn'));

    const stTd = el('td');
    stTd.appendChild(Admin.badge(d.trang_thai, LABELS.trang_thai_dot[d.trang_thai] || d.trang_thai));

    const actTd = el('td', 'actions text-end');
    if (d.sua_duoc) {
      const edit = el('button', 'btn btn-sm btn-outline-primary me-1', 'Sửa');
      edit.type = 'button';
      edit.addEventListener('click', () => openModal(d));
      actTd.appendChild(edit);
      STATUS_ACTIONS.filter((a) => a.to !== d.trang_thai).forEach((a) => {
        const b = el('button', 'btn btn-sm me-1 ' + (a.to === 'mo_ban' ? 'btn-outline-success' : 'btn-outline-secondary'), a.text);
        b.type = 'button';
        b.addEventListener('click', () => changeStatus(d, a.to, b));
        actTd.appendChild(b);
      });
    } else {
      actTd.appendChild(el('span', 'ad-muted', d.trang_thai === 'huy' ? 'Đã hủy' : 'Đã khởi hành'));
    }

    tr.append(
      tourTd,
      el('td', 'text-nowrap', `${formatDate(d.ngay_di)} – ${formatDate(d.ngay_ve)}`),
      el('td', 'text-nowrap', `${formatVND(d.gia_tron_goi)} / ${formatVND(d.gia_tu_tuc)}`),
      seatsCell(d),
      el('td', d.so_cho_trong === 0 ? 'text-danger fw-semibold' : '', d.so_cho_trong === 0 ? 'Hết chỗ' : String(d.so_cho_trong)),
      el('td', '', String(d.so_khach_toi_thieu)),
      stTd, actTd
    );
    return tr;
  }

  async function load() {
    const p = readParams();
    messageRow('Đang tải…');
    try {
      const data = await api('/api/admin/departures?' + p.toString());
      rows.textContent = '';
      if (!data.items.length) messageRow('Không có đợt khởi hành nào khớp bộ lọc.');
      data.items.forEach((d) => rows.appendChild(renderRow(d)));
      Admin.renderPager($('dep-pager'), data.page, data.total_pages, (page) => {
        p.set('page', page);
        history.pushState(null, '', '?' + p.toString());
        load();
      });
    } catch (err) {
      messageRow('Không tải được danh sách đợt khởi hành.');
      Admin.notify(err.message, 'danger');
    }
  }

  /* ---------- Hộp thoại thêm / sửa ---------- */
  function openModal(d) {
    editing = d || null;
    Admin.showFieldErrors(depForm, null);
    $('dep-form-alert').textContent = '';
    const isAdmin = Admin.isAdmin();
    $('dep-modal-title').textContent = d ? 'Sửa đợt khởi hành' : 'Thêm đợt khởi hành';
    $('d-tour_id').disabled = Boolean(d);
    $('d-status-wrap').hidden = Boolean(d);       // đợt có sẵn: đổi trạng thái bằng nút ở bảng
    $('dep-role-note').hidden = isAdmin || !d;
    // Điều hành: khóa ngày và giá (server cũng chặn 403)
    ['d-ngay_di', 'd-gia_tron_goi', 'd-gia_tu_tuc'].forEach((id) => { $(id).disabled = !isAdmin; });

    if (d) {
      $('d-tour_id').value = String(d.tour_id);
      $('d-ngay_di').value = d.ngay_di;
      $('d-so_cho').value = d.so_cho;
      $('d-so_khach_toi_thieu').value = d.so_khach_toi_thieu;
      $('d-gia_tron_goi').value = d.gia_tron_goi;
      $('d-gia_tu_tuc').value = d.gia_tu_tuc;
      $('d-booked-note').textContent = d.so_da_dat > 0
        ? `Đợt đã có ${d.so_da_dat} chỗ được đặt: không giảm số chỗ dưới ${d.so_da_dat}; đợt có đơn thì không đổi được ngày đi.`
        : 'Đợt chưa có ai đặt.';
    } else {
      depForm.reset();
      const preset = new URLSearchParams(location.search).get('tour_id');
      if (preset && tourById(preset)) $('d-tour_id').value = preset;
      $('d-so_cho').value = 16;
      $('d-so_khach_toi_thieu').value = 4;
      fillDefaultPrices();
      $('d-booked-note').textContent = 'Ngày về được tính tự động theo số ngày của tour. Giá điền sẵn bằng giá gốc của tour, sửa được.';
    }
    $('d-ngay_di').min = addDays(new Date().toISOString().slice(0, 10), 1);
    previewReturnDate();
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  // Chọn tour khi thêm đợt → điền sẵn giá gốc của tour
  function fillDefaultPrices() {
    const tour = tourById($('d-tour_id').value);
    if (!tour || editing) return;
    $('d-gia_tron_goi').value = tour.gia_tron_goi;
    $('d-gia_tu_tuc').value = tour.gia_tu_tuc;
  }

  depForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('dep-save');
    btn.disabled = true;
    Admin.showFieldErrors(depForm, null);
    const body = {
      ngay_di: $('d-ngay_di').value,
      so_cho: $('d-so_cho').value,
      so_khach_toi_thieu: $('d-so_khach_toi_thieu').value,
      gia_tron_goi: $('d-gia_tron_goi').value,
      gia_tu_tuc: $('d-gia_tu_tuc').value,
    };
    try {
      if (editing) {
        if (!Admin.isAdmin()) { delete body.ngay_di; delete body.gia_tron_goi; delete body.gia_tu_tuc; }
        await api('/api/admin/departures/' + editing.id, { method: 'PUT', body });
        Admin.notify('Đã lưu đợt khởi hành.');
      } else {
        body.tour_id = $('d-tour_id').value;
        body.trang_thai = $('d-trang_thai').value;
        await api('/api/admin/departures', { method: 'POST', body });
        Admin.notify('Đã thêm đợt khởi hành.');
      }
      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
      load();
    } catch (err) {
      Admin.showFieldErrors(depForm, err.errors, 'd-');
      showAlert($('dep-form-alert'), err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('d-tour_id').addEventListener('change', () => { fillDefaultPrices(); previewReturnDate(); });
  $('d-ngay_di').addEventListener('change', previewReturnDate);
  $('add-btn').addEventListener('click', () => openModal(null));

  filterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = new URLSearchParams();
    FIELDS.forEach((f) => { const v = filterForm.elements[f].value; if (v) p.set(f, v); });
    history.pushState(null, '', '?' + p.toString());
    load();
  });
  window.addEventListener('popstate', load);

  // Ô chọn tour (bộ lọc + form) lấy từ API
  async function loadTours() {
    tours = await api('/api/admin/tours/options');
    [$('f-tour_id'), $('d-tour_id')].forEach((select) => {
      tours.forEach((t) => {
        const opt = el('option', '', t.ten_tour + (t.trang_thai === 'an' ? ' (đang ẩn)' : ''));
        opt.value = String(t.id);
        select.appendChild(opt);
      });
    });
  }

  Admin.ready.then(async () => {
    try {
      await loadTours();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    }
    load();
  });
})();
