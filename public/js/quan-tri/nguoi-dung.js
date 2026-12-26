/* =========================================================
   quan-tri/nguoi-dung.js – người dùng (/quan-tri/nguoi-dung) – F17, F24 – CHỈ Quản trị
   - GET /api/admin/users?q=&vai_tro=&trang_thai=&page=
   - PATCH /api/admin/users/:id/status { trang_thai } ; PATCH /api/admin/users/:id/role { vai_tro }
   - Dòng của chính mình (la_toi) bị tắt nút; server cũng tự chặn (403).
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('filter-form');
  const rows = $('user-rows');
  const FIELDS = ['q', 'vai_tro', 'trang_thai'];
  const ROLE = (v) => Admin.LABELS.vai_tro[v] || v;

  async function changeRole(u, select) {
    const to = select.value;
    const ok = await Admin.confirm(`Đổi vai trò của ${u.ho_ten} từ "${ROLE(u.vai_tro)}" sang "${ROLE(to)}"? Có hiệu lực ngay ở lần thao tác tiếp theo của người này.`, 'Đổi vai trò', to === 'quan_tri');
    if (!ok) { select.value = u.vai_tro; return; }
    select.disabled = true;
    try {
      await api(`/api/admin/users/${u.id}/role`, { method: 'PATCH', body: { vai_tro: to } });
      Admin.notify(`Đã đổi vai trò của ${u.ho_ten} thành "${ROLE(to)}".`);
      load();
    } catch (err) {
      select.value = u.vai_tro;
      select.disabled = false;
      Admin.notify(err.message, 'danger');
    }
  }

  async function toggleLock(u, btn) {
    const lock = u.trang_thai === 'hoat_dong';
    const ask = lock
      ? `Khóa tài khoản ${u.ho_ten} (${u.email})? Người này bị đăng xuất ngay và không đăng nhập lại được cho tới khi mở khóa. Đơn đã đặt giữ nguyên.`
      : `Mở khóa tài khoản ${u.ho_ten}? Người này đăng nhập lại được.`;
    if (!(await Admin.confirm(ask, lock ? 'Khóa tài khoản' : 'Mở khóa', lock))) return;
    btn.disabled = true;
    try {
      await api(`/api/admin/users/${u.id}/status`, { method: 'PATCH', body: { trang_thai: lock ? 'khoa' : 'hoat_dong' } });
      Admin.notify(lock ? `Đã khóa tài khoản ${u.ho_ten}.` : `Đã mở khóa tài khoản ${u.ho_ten}.`);
      load();
    } catch (err) {
      btn.disabled = false;
      Admin.notify(err.message, 'danger');
    }
  }

  function renderRow(u) {
    const tr = el('tr');
    const nameTd = Admin.cell(u.ho_ten, u.la_toi ? '(bạn)' : '', 'fw-semibold');

    const roleTd = el('td');
    const select = el('select', 'form-select form-select-sm');
    select.setAttribute('aria-label', 'Vai trò của ' + u.ho_ten);
    Object.keys(Admin.LABELS.vai_tro).forEach((r) => {
      const opt = el('option', '', ROLE(r));
      opt.value = r;
      select.appendChild(opt);
    });
    select.value = u.vai_tro;
    select.disabled = u.la_toi;
    select.addEventListener('change', () => changeRole(u, select));
    roleTd.appendChild(select);

    const stTd = el('td');
    stTd.appendChild(Admin.badge(u.trang_thai, Admin.LABELS.trang_thai_tk[u.trang_thai] || u.trang_thai));

    const actTd = el('td', 'text-end');
    const lock = u.trang_thai === 'hoat_dong';
    const btn = el('button', 'btn btn-sm ' + (lock ? 'btn-outline-danger' : 'btn-outline-success'), lock ? 'Khóa' : 'Mở khóa');
    btn.type = 'button';
    btn.disabled = u.la_toi;
    btn.setAttribute('aria-label', (lock ? 'Khóa tài khoản ' : 'Mở khóa tài khoản ') + u.ho_ten);
    btn.addEventListener('click', () => toggleLock(u, btn));
    actTd.appendChild(btn);

    tr.append(
      nameTd,
      Admin.cell(u.email, u.so_dien_thoai, 'ad-clip'),
      roleTd, stTd,
      el('td', '', String(u.so_don)),
      el('td', 'text-nowrap', formatDate(u.ngay_tao)),
      actTd
    );
    return tr;
  }

  async function load() {
    const p = Admin.readFilters(form, FIELDS);
    Admin.messageRow(rows, 'Đang tải…', 7);
    try {
      const data = await api('/api/admin/users?' + p.toString());
      rows.textContent = '';
      if (!data.items.length) Admin.messageRow(rows, 'Không có tài khoản nào khớp bộ lọc.', 7);
      data.items.forEach((u) => rows.appendChild(renderRow(u)));
      Admin.pager($('user-pager'), data, p, load);
    } catch (err) {
      Admin.messageRow(rows, err.status === 403 ? 'Chỉ Quản trị hệ thống được xem mục này.' : 'Không tải được danh sách người dùng.', 7);
      Admin.notify(err.message, 'danger');
    }
  }

  Admin.bindFilters(form, FIELDS, load);
  Admin.ready.then(load);
})();
