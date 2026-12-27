/* =========================================================
   quan-tri/bai-viet.js – danh sách bài viết (/quan-tri/bai-viet) – F34
   - GET   /api/admin/posts?trang_thai=&q=&page=
   - PATCH /api/admin/posts/:id/status { trang_thai: 'hien'|'an' }
   Quyền do API kiểm tra (Quản trị + Marketing); trang chỉ hiển thị.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('filter-form');
  const rows = $('post-rows');
  const FIELDS = ['q', 'trang_thai'];
  const ST = { hien: 'Đang hiện', an: 'Đang ẩn' };
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';
  const safeImage = (path) => (typeof path === 'string' && /^\/[\w\-./]+$/.test(path) ? path : FALLBACK_IMAGE);

  function renderRow(p) {
    const tr = el('tr');
    const imgTd = el('td');
    const img = el('img', 'ad-thumb');
    img.src = safeImage(p.anh_dai_dien);
    img.alt = '';
    img.loading = 'lazy';
    imgTd.appendChild(img);

    const titleTd = el('td', 'ad-clip');
    const edit = el('a', 'fw-semibold', p.tieu_de);
    edit.href = '/quan-tri/bai-viet-sua?id=' + encodeURIComponent(p.id);
    titleTd.appendChild(edit);
    titleTd.appendChild(el('div', 'ad-muted', '/tin-tuc-chi-tiet?slug=' + p.slug));

    const actTd = el('td', 'text-end text-nowrap');
    const editBtn = el('a', 'btn btn-sm btn-outline-secondary me-1', 'Sửa');
    editBtn.href = edit.href;
    editBtn.setAttribute('aria-label', 'Sửa bài ' + p.tieu_de);
    const show = p.trang_thai === 'an';
    const toggle = el('button', 'btn btn-sm ' + (show ? 'btn-outline-primary' : 'btn-outline-danger'), show ? 'Hiện' : 'Ẩn');
    toggle.type = 'button';
    toggle.setAttribute('aria-label', `${show ? 'Hiện' : 'Ẩn'} bài ${p.tieu_de}`);
    toggle.addEventListener('click', () => setStatus(p, show ? 'hien' : 'an'));
    actTd.append(editBtn, toggle);

    const stTd = el('td');
    stTd.appendChild(Admin.badge(p.trang_thai, ST[p.trang_thai]));
    tr.append(imgTd, titleTd, el('td', '', p.chuyen_muc), el('td', 'text-nowrap', formatDate(p.ngay_tao)), stTd, actTd);
    return tr;
  }

  async function setStatus(p, to) {
    const msg = to === 'hien'
      ? `Đăng bài "${p.tieu_de}" lên trang Tin tức?`
      : `Ẩn bài "${p.tieu_de}"? Khách sẽ không xem được bài này nữa.`;
    if (!(await Admin.confirm(msg, to === 'hien' ? 'Hiện bài' : 'Ẩn bài', to === 'an'))) return;
    try {
      await api(`/api/admin/posts/${encodeURIComponent(p.id)}/status`, { method: 'PATCH', body: { trang_thai: to } });
      Admin.notify(to === 'hien' ? 'Đã đăng bài viết.' : 'Đã ẩn bài viết.');
      load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    }
  }

  async function load() {
    const p = Admin.readFilters(form, FIELDS);
    Admin.messageRow(rows, 'Đang tải…', 6);
    try {
      const data = await api('/api/admin/posts?' + p.toString());
      rows.textContent = '';
      if (!data.items.length) Admin.messageRow(rows, 'Chưa có bài viết nào khớp bộ lọc.', 6);
      data.items.forEach((post) => rows.appendChild(renderRow(post)));
      Admin.pager($('post-pager'), data, p, load);
    } catch (err) {
      Admin.messageRow(rows, 'Không tải được danh sách bài viết.', 6);
      Admin.notify(err.message, 'danger');
    }
  }

  Admin.bindFilters(form, FIELDS, load);
  Admin.ready.then(load);
})();
