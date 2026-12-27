/* =========================================================
   quan-tri/banner.js – banner trang chủ (/quan-tri/banner) – F35
   - GET    /api/admin/banners                 (kèm hien_thi: dang_hien / tat / thieu_anh / chua_toi / het_han)
   - POST   /api/admin/banners, PUT /api/admin/banners/:id
   - PATCH  /api/admin/banners/:id/status { trang_thai: 'bat'|'tat' }   (bật cần có ảnh)
   - POST   /api/admin/banners/:id/image (multipart)
   - DELETE /api/admin/banners/:id
   Quyền do API kiểm tra (Quản trị + Marketing); trang chỉ hiển thị.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const list = $('banner-list');
  const modalEl = $('bn-modal');
  const form = $('bn-form');
  const FIELDS = ['tieu_de', 'phu_de', 'mo_ta', 'lien_ket', 'chu_nut', 'thu_tu', 'hien_tu', 'hien_den'];
  const STATE = {
    dang_hien: ['Đang hiện ở trang chủ', 'is-hien'],
    tat: ['Đang tắt', 'is-an'],
    thieu_anh: ['Chưa có ảnh', 'is-an'],
    chua_toi: ['Chưa tới giờ hiện', 'is-cho_xu_ly'],
    het_han: ['Đã hết thời gian hiện', 'is-an'],
  };
  const safeImage = (path) => typeof path === 'string' && /^\/[\w\-./]+$/.test(path);
  // '2027-01-09 08:00' → '08:00 09/01/2027'
  const showTime = (v) => (v ? formatDateTime(v) : null);
  let editing = null; // banner đang sửa (null = thêm mới)

  function card(b) {
    const col = el('div', 'col-12 col-md-6 col-xl-4');
    const box = el('article', 'ad-card ad-banner h-100');

    const pic = el('div', 'ad-banner-img');
    if (safeImage(b.anh)) pic.style.backgroundImage = `url("${b.anh}")`;
    else pic.appendChild(el('span', 'ad-muted', 'Chưa có ảnh'));
    box.appendChild(pic);

    const [label, cls] = STATE[b.hien_thi] || [b.hien_thi, ''];
    const badge = el('span', 'ad-status ' + cls, label);
    const head = el('div', 'd-flex justify-content-between align-items-start gap-2 mt-2');
    head.append(el('span', 'ad-muted small', 'Thứ tự ' + b.thu_tu), badge);
    box.appendChild(head);
    if (b.phu_de) box.appendChild(el('div', 'ad-muted small mt-1', b.phu_de));
    box.appendChild(el('h2', 'h6 fw-bold mt-1 mb-1', b.tieu_de));
    if (b.mo_ta) box.appendChild(el('p', 'small mb-1', b.mo_ta));
    box.appendChild(el('div', 'small', `Nút "${b.chu_nut}" → ${b.lien_ket}`));
    const time = [showTime(b.hien_tu) ? 'từ ' + showTime(b.hien_tu) : '', showTime(b.hien_den) ? 'đến ' + showTime(b.hien_den) : ''].filter(Boolean).join(' ');
    box.appendChild(el('div', 'ad-muted small mb-2', 'Thời gian hiện: ' + (time || 'không giới hạn')));

    const actions = el('div', 'd-flex flex-wrap gap-2 mt-auto');
    const upload = el('label', 'btn btn-sm btn-outline-secondary mb-0', b.anh ? 'Đổi ảnh' : 'Tải ảnh');
    const file = el('input');
    file.type = 'file';
    file.accept = 'image/jpeg,image/png,image/webp';
    file.className = 'visually-hidden';
    file.setAttribute('aria-label', 'Chọn ảnh cho banner ' + b.tieu_de);
    file.addEventListener('change', () => uploadImage(b, file));
    upload.appendChild(file);

    const editBtn = el('button', 'btn btn-sm btn-outline-secondary', 'Sửa');
    editBtn.type = 'button';
    editBtn.addEventListener('click', () => openForm(b));

    const on = b.trang_thai === 'bat';
    const toggle = el('button', 'btn btn-sm ' + (on ? 'btn-outline-warning' : 'btn-outline-primary'), on ? 'Tắt' : 'Bật');
    toggle.type = 'button';
    toggle.disabled = !on && !b.anh;
    toggle.title = toggle.disabled ? 'Tải ảnh trước khi bật' : '';
    toggle.addEventListener('click', () => setStatus(b, on ? 'tat' : 'bat'));

    const del = el('button', 'btn btn-sm btn-outline-danger', 'Xóa');
    del.type = 'button';
    del.addEventListener('click', () => removeBanner(b));

    [editBtn, toggle, del].forEach((btn) => btn.setAttribute('aria-label', `${btn.textContent} banner ${b.tieu_de}`));
    actions.append(upload, editBtn, toggle, del);
    box.appendChild(actions);
    col.appendChild(box);
    return col;
  }

  async function load() {
    try {
      const data = await api('/api/admin/banners');
      list.textContent = '';
      $('banner-note').textContent = `Trang chủ hiện tối đa ${data.toi_da_trang_chu} banner đang bật (thứ tự nhỏ trước). `
        + 'Không có banner nào đang hiện thì trang chủ dùng 3 slide giới thiệu mặc định.';
      if (!data.items.length) list.appendChild(el('div', 'col-12 ad-muted', 'Chưa có banner nào.'));
      data.items.forEach((b) => list.appendChild(card(b)));
    } catch (err) {
      list.textContent = '';
      list.appendChild(el('div', 'col-12 ad-muted', 'Không tải được danh sách banner.'));
      Admin.notify(err.message, 'danger');
    }
  }

  // 'YYYY-MM-DD HH:MM' → giá trị ô datetime-local 'YYYY-MM-DDTHH:MM'
  const toInput = (v) => (v ? v.replace(' ', 'T').slice(0, 16) : '');

  function openForm(b) {
    editing = b || null;
    form.reset();
    Admin.showFieldErrors(form, null);
    $('bn-form-alert').textContent = '';
    $('bn-modal-title').textContent = b ? 'Sửa banner' : 'Thêm banner';
    $('bn-image-hint').hidden = !!b;
    if (b) {
      FIELDS.forEach((f) => { $('b-' + f).value = f.startsWith('hien_') ? toInput(b[f]) : (b[f] ?? ''); });
    } else {
      $('b-thu_tu').value = '0';
    }
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    Admin.showFieldErrors(form, null);
    $('bn-form-alert').textContent = '';
    const body = {};
    FIELDS.forEach((f) => { body[f] = $('b-' + f).value; });
    const btn = $('bn-save');
    btn.disabled = true;
    try {
      if (editing) await api('/api/admin/banners/' + encodeURIComponent(editing.id), { method: 'PUT', body });
      else await api('/api/admin/banners', { method: 'POST', body });
      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
      Admin.notify(editing ? 'Đã lưu banner.' : 'Đã thêm banner (đang tắt). Hãy tải ảnh rồi bấm "Bật".');
      load();
    } catch (err) {
      Admin.showFieldErrors(form, err.errors, 'b-');
      showAlert($('bn-form-alert'), err.message);
    } finally {
      btn.disabled = false;
    }
  });

  async function uploadImage(b, input) {
    try {
      await Admin.upload(`/api/admin/banners/${encodeURIComponent(b.id)}/image`, input.files[0]);
      Admin.notify('Đã cập nhật ảnh banner.');
      load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    } finally {
      input.value = '';
    }
  }

  async function setStatus(b, to) {
    try {
      await api(`/api/admin/banners/${encodeURIComponent(b.id)}/status`, { method: 'PATCH', body: { trang_thai: to } });
      Admin.notify(to === 'bat' ? 'Đã bật banner.' : 'Đã tắt banner.');
      load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    }
  }

  async function removeBanner(b) {
    if (!(await Admin.confirm(`Xóa hẳn banner "${b.tieu_de}"? Không khôi phục được.`, 'Xóa banner', true))) return;
    try {
      await api('/api/admin/banners/' + encodeURIComponent(b.id), { method: 'DELETE', body: {} });
      Admin.notify('Đã xóa banner.');
      load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    }
  }

  $('add-button').addEventListener('click', () => openForm(null));
  Admin.ready.then(load);
})();
