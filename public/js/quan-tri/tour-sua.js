/* =========================================================
   quan-tri/tour-sua.js – form thêm / sửa tour (/quan-tri/tour-sua?id=...) – F20
   - Không có ?id → thêm mới (POST /api/admin/tours); có ?id → sửa (GET rồi PUT /api/admin/tours/:id).
   - Lịch trình gửi kèm cùng form (số ngày theo thời lượng).
   - Cấp độ hiển thị ở đây chỉ là GỢI Ý; server tự tính lại theo BR-05 khi lưu.
   - Ảnh: chỉ có sau khi tour đã được tạo (cần id). Tải lên bằng FormData (multipart).
   - Điều hành: xem chỉ đọc (form bị khóa, API vẫn chặn 403).
   ========================================================= */
(function () {
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';
  const safeImage = (p) => (typeof p === 'string' && /^\/[\w\-./]+$/.test(p) ? p : FALLBACK_IMAGE);
  const DAYS = { '1N': 1, '2N1Đ': 2, '2N2Đ': 2, '3N2Đ': 3 };
  const TEXT_FIELDS = ['ten_tour', 'tinh', 'mien', 'loai_hinh', 'thoi_luong', 'quang_duong_km', 'do_cao_tich_luy_m',
    'dinh_cao_nhat_m', 'gia_tron_goi', 'gia_tu_tuc', 'mo_ta_ngan', 'mo_ta', 'diem_noi_bat', 'bao_gom',
    'khong_bao_gom', 'chuan_bi'];

  const $ = (id) => document.getElementById(id);
  const form = $('tour-form');
  const daysBox = $('t-lich_trinh');
  const params = new URLSearchParams(location.search);
  const tourId = /^\d+$/.test(params.get('id') || '') ? params.get('id') : null;
  let current = null; // tour đang sửa (dữ liệu từ API)

  /* ---------- Cấp độ gợi ý (BR-05, chỉ để hiển thị) ---------- */
  function previewLevel() {
    const km = Number(String($('t-quang_duong_km').value).replace(',', '.'));
    const gainText = $('t-do_cao_tich_luy_m').value;
    const out = $('level-preview');
    if (!km || gainText === '') { out.textContent = '–'; return; }
    const gain = Number(gainText);
    const byKm = km < 10 ? 0 : km <= 20 ? 1 : 2;
    const byGain = gain < 500 ? 0 : gain <= 1000 ? 1 : 2;
    out.textContent = ['Dễ', 'Trung bình', 'Khó'][Math.max(byKm, byGain)];
  }

  /* ---------- Lịch trình: số khung ngày theo thời lượng ---------- */
  function renderDays(saved) {
    // Giữ lại nội dung đang gõ khi đổi thời lượng
    const typed = readDays();
    const n = DAYS[$('t-thoi_luong').value] || 0;
    daysBox.textContent = '';
    $('days-hint').textContent = n ? `Nhập đủ ${n} ngày.` : 'Chọn thời lượng để hiện đủ số ngày cần nhập.';
    for (let i = 0; i < n; i++) {
      const data = (saved && saved[i]) || typed[i] || { tieu_de: '', noi_dung: '' };
      const box = el('div', 'ad-day');
      const t = el('input', 'form-control mb-2');
      t.id = 'day-title-' + i;
      t.maxLength = 150;
      t.placeholder = `Ngày ${i + 1}: tiêu đề (ví dụ: Bản Lếch – lán 2.200 m)`;
      t.setAttribute('aria-label', `Tiêu đề ngày ${i + 1}`);
      t.value = data.tieu_de;
      const c = el('textarea', 'form-control');
      c.id = 'day-body-' + i;
      c.rows = 3;
      c.maxLength = 3000;
      c.placeholder = 'Nội dung ngày ' + (i + 1);
      c.setAttribute('aria-label', `Nội dung ngày ${i + 1}`);
      c.value = data.noi_dung;
      box.append(el('div', 'fw-semibold mb-1', 'Ngày ' + (i + 1)), t, c);
      daysBox.appendChild(box);
    }
  }

  function readDays() {
    const list = [];
    daysBox.querySelectorAll('.ad-day').forEach((_, i) => {
      list.push({ tieu_de: $('day-title-' + i).value, noi_dung: $('day-body-' + i).value });
    });
    return list;
  }

  /* ---------- Điền / đọc form ---------- */
  function fillForm(t) {
    TEXT_FIELDS.forEach((f) => { $('t-' + f).value = t[f] === null || t[f] === undefined ? '' : String(t[f]); });
    $('t-noi_bat').checked = Number(t.noi_bat) === 1;
    renderDays(t.lich_trinh);
    previewLevel();
  }

  function readForm() {
    const body = {};
    TEXT_FIELDS.forEach((f) => { body[f] = $('t-' + f).value; });
    body.noi_bat = $('t-noi_bat').checked;
    body.lich_trinh = readDays();
    if (!tourId) body.trang_thai = $('t-trang_thai').value;
    return body;
  }

  /* ---------- Ảnh ---------- */
  function renderImages(t) {
    $('image-section').hidden = false;
    $('cover-img').src = safeImage(t.anh_dai_dien);
    const gallery = $('gallery');
    gallery.textContent = '';
    if (!t.anh.length) gallery.appendChild(el('p', 'ad-muted mb-0', 'Chưa có ảnh thư viện.'));
    t.anh.forEach((a, i) => {
      const fig = el('figure');
      const img = el('img');
      img.src = safeImage(a.duong_dan);
      img.alt = `Ảnh thư viện ${i + 1}`;
      img.loading = 'lazy';
      fig.appendChild(img);
      if (Admin.isAdmin()) {
        const del = el('button', 'btn btn-sm btn-danger', '×');
        del.type = 'button';
        del.setAttribute('aria-label', `Xóa ảnh ${i + 1}`);
        del.addEventListener('click', () => removeImage(a));
        fig.appendChild(del);
      }
      gallery.appendChild(fig);
    });
  }

  // Gửi ảnh dạng multipart (api() chỉ gửi JSON nên dùng fetch trực tiếp)
  async function uploadImage(input, loai) {
    const file = input.files[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      Admin.notify('Chỉ nhận ảnh JPG, PNG hoặc WEBP', 'danger');
      input.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      Admin.notify('Ảnh quá lớn, tối đa 2 MB', 'danger');
      input.value = '';
      return;
    }
    const fd = new FormData();
    fd.append('anh', file);
    input.disabled = true;
    try {
      const res = await fetch(`/api/admin/tours/${tourId}/images?loai=${loai}`, {
        method: 'POST', body: fd, credentials: 'same-origin', headers: { Accept: 'application/json' },
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json || !json.success) throw new Error((json && json.message) || 'Không tải được ảnh');
      Admin.notify(loai === 'dai_dien' ? 'Đã đổi ảnh đại diện.' : 'Đã thêm ảnh vào thư viện.');
      await loadTour();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    } finally {
      input.disabled = false;
      input.value = '';
    }
  }

  async function removeImage(image) {
    if (!(await Admin.confirm('Xóa ảnh này khỏi thư viện?', 'Xóa ảnh', true))) return;
    try {
      await api(`/api/admin/tours/${tourId}/images/${image.id}`, { method: 'DELETE', body: {} });
      Admin.notify('Đã xóa ảnh.');
      await loadTour();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    }
  }

  /* ---------- Tải / lưu ---------- */
  async function loadTour() {
    current = await api('/api/admin/tours/' + tourId);
    $('page-title').textContent = (Admin.isAdmin() ? 'Sửa tour: ' : 'Tour: ') + current.ten_tour;
    document.title = current.ten_tour + ' | Quản trị Trekaholic';
    $('view-link').href = '/tour-chi-tiet?slug=' + encodeURIComponent(current.slug);
    $('view-link').hidden = current.trang_thai !== 'hien';
    $('dep-link').href = '/quan-tri/lich-khoi-hanh?tour_id=' + encodeURIComponent(current.id);
    $('dep-link').hidden = false;
    fillForm(current);
    renderImages(current);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('save-btn');
    btn.disabled = true;
    Admin.showFieldErrors(form, null);
    try {
      const saved = await api(tourId ? '/api/admin/tours/' + tourId : '/api/admin/tours', {
        method: tourId ? 'PUT' : 'POST', body: readForm(),
      });
      if (!tourId) {
        // Tạo xong → chuyển sang trang sửa để tải ảnh
        location.href = '/quan-tri/tour-sua?id=' + encodeURIComponent(saved.id) + '&moi=1';
        return;
      }
      Admin.notify(`Đã lưu tour. Cấp độ theo BR-05: ${LABELS.cap_do[saved.cap_do]}.`);
      current = saved;
      fillForm(saved);
    } catch (err) {
      Admin.showFieldErrors(form, err.errors, 't-');
      Admin.notify(err.message, 'danger');
      const first = form.querySelector('.is-invalid');
      if (first) first.focus();
    } finally {
      btn.disabled = false;
    }
  });

  $('t-quang_duong_km').addEventListener('input', previewLevel);
  $('t-do_cao_tich_luy_m').addEventListener('input', previewLevel);
  $('t-thoi_luong').addEventListener('change', () => renderDays());
  $('cover-file').addEventListener('change', (e) => uploadImage(e.target, 'dai_dien'));
  $('gallery-file').addEventListener('change', (e) => uploadImage(e.target, 'thu_vien'));

  Admin.ready.then(async () => {
    if (!Admin.isAdmin()) {
      $('tour-fieldset').disabled = true;
      $('readonly-note').hidden = false;
      if (!tourId) { location.href = '/quan-tri/tour'; return; }
    }
    if (!tourId) {
      $('page-title').textContent = 'Thêm tour';
      renderDays();
      return;
    }
    $('status-col').hidden = true; // tour đã có: ẩn/hiện ở trang danh sách
    try {
      await loadTour();
      if (params.get('moi') === '1') Admin.notify('Đã tạo tour. Bạn có thể tải ảnh đại diện và ảnh thư viện ở cuối trang, rồi thêm đợt khởi hành.');
    } catch (err) {
      Admin.notify(err.message, 'danger');
      form.hidden = true;
    }
  });
})();
