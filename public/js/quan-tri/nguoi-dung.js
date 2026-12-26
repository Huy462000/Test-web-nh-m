/* =========================================================
   quan-tri/nguoi-dung.js – người dùng (/quan-tri/nguoi-dung) – F17, F24 – CHỈ Quản trị
   - GET /api/admin/users?q=&vai_tro=&trang_thai=&page=
   - POST /api/admin/users { ho_ten, email, so_dien_thoai, vai_tro } → mat_khau_tam (chỉ hiện 1 lần)
   - PATCH /api/admin/users/:id/status { trang_thai, ly_do (bắt buộc khi khóa) }
   - PATCH /api/admin/users/:id/role { vai_tro }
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
    const body = { trang_thai: lock ? 'khoa' : 'hoat_dong' };
    if (lock) {
      // Khóa: bắt buộc nhập lý do (5–255 ký tự), lý do được lưu và hiện trong bảng
      const lyDo = await Admin.prompt(
        `Khóa tài khoản ${u.ho_ten} (${u.email})? Người này bị đăng xuất ngay và không đăng nhập lại được cho tới khi mở khóa. Đơn đã đặt giữ nguyên.`,
        { title: 'Khóa tài khoản', label: 'Lý do khóa', okText: 'Khóa tài khoản', danger: true, min: 5, max: 255 }
      );
      if (lyDo === null) return;
      body.ly_do = lyDo;
    } else if (!(await Admin.confirm(`Mở khóa tài khoản ${u.ho_ten}? Người này đăng nhập lại được.`, 'Mở khóa'))) {
      return;
    }
    btn.disabled = true;
    try {
      await api(`/api/admin/users/${u.id}/status`, { method: 'PATCH', body });
      Admin.notify(lock ? `Đã khóa tài khoản ${u.ho_ten}.` : `Đã mở khóa tài khoản ${u.ho_ten}.`);
      load();
    } catch (err) {
      btn.disabled = false;
      Admin.notify(err.message, 'danger');
    }
  }

  // Ô trạng thái: nhãn + lý do khóa (đang khóa) hoặc lần khóa gần nhất (đã mở khóa)
  function statusCell(u) {
    const td = el('td', 'ad-st-cell');
    td.appendChild(Admin.badge(u.trang_thai, Admin.LABELS.trang_thai_tk[u.trang_thai] || u.trang_thai));
    if (u.ly_do_khoa) {
      const who = u.nguoi_khoa || 'không rõ';
      const when = u.khoa_luc ? formatDateTime(u.khoa_luc) : '';
      const text = u.trang_thai === 'khoa'
        ? `Khóa ${when} bởi ${who}: ${u.ly_do_khoa}`
        : `Lần khóa gần nhất (${when}, ${who}): ${u.ly_do_khoa}`;
      td.appendChild(el('div', 'ad-lock-reason' + (u.trang_thai === 'khoa' ? ' is-locked' : ''), text));
    }
    return td;
  }

  function renderRow(u) {
    const tr = el('tr');
    const nameTd = Admin.cell(u.ho_ten, u.la_toi ? '(bạn)' : '', 'fw-semibold');
    if (u.phai_doi_mat_khau) {
      const wrapBadge = el('div', 'mt-1');
      wrapBadge.appendChild(Admin.badge('mk_tam', 'Chưa đổi mật khẩu tạm'));
      nameTd.appendChild(wrapBadge);
    }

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

    const stTd = statusCell(u);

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

  /* ---------- Tạo tài khoản nhân viên (F17) ---------- */
  const staffForm = $('staff-form');
  const staffModal = $('staff-modal');
  const tempModal = $('temp-modal');
  const STAFF_FIELDS = ['ho_ten', 'email', 'so_dien_thoai', 'vai_tro'];

  $('btn-new-staff').addEventListener('click', () => {
    staffForm.reset();
    $('staff-form-alert').textContent = '';
    Admin.showFieldErrors(staffForm, null);
    bootstrap.Modal.getOrCreateInstance(staffModal).show();
  });
  staffModal.addEventListener('shown.bs.modal', () => $('s-ho_ten').focus());

  // Kiểm tra sơ bộ cho tiện người dùng; server kiểm tra lại toàn bộ
  function checkStaff(data) {
    const errors = {};
    if (data.ho_ten.length < 2) errors.ho_ten = 'Họ tên cần từ 2 đến 100 ký tự';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Email không hợp lệ';
    if (!/^0\d{9}$/.test(data.so_dien_thoai.replace(/[\s.]/g, ''))) errors.so_dien_thoai = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
    return errors;
  }

  staffForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = {};
    STAFF_FIELDS.forEach((f) => { data[f] = $('s-' + f).value.trim(); });
    const errors = checkStaff(data);
    Admin.showFieldErrors(staffForm, errors, 's-');
    $('staff-form-alert').textContent = '';
    if (Object.keys(errors).length) return;

    const btn = $('staff-save');
    btn.disabled = true;
    try {
      const user = await api('/api/admin/users', { method: 'POST', body: data });
      bootstrap.Modal.getOrCreateInstance(staffModal).hide();
      showTempPassword(user);
      load();
    } catch (err) {
      Admin.showFieldErrors(staffForm, err.errors, 's-');
      showAlert($('staff-form-alert'), err.message);
    } finally {
      btn.disabled = false;
    }
  });

  // Hiện mật khẩu tạm đúng 1 lần; đóng hộp thoại thì xóa khỏi trang
  function showTempPassword(user) {
    const info = $('temp-info');
    info.textContent = '';
    [['Họ tên', user.ho_ten], ['Email', user.email], ['Vai trò', ROLE(user.vai_tro)]].forEach(([k, v]) => {
      info.append(el('dt', '', k), el('dd', '', v));
    });
    $('temp-password').value = user.mat_khau_tam;
    $('temp-copy').textContent = 'Sao chép';
    bootstrap.Modal.getOrCreateInstance(tempModal).show();
  }
  tempModal.addEventListener('shown.bs.modal', () => $('temp-password').select());
  tempModal.addEventListener('hidden.bs.modal', () => { $('temp-password').value = ''; });

  $('temp-copy').addEventListener('click', async () => {
    const input = $('temp-password');
    try {
      await navigator.clipboard.writeText(input.value);
    } catch {
      // Trình duyệt chặn clipboard (không phải HTTPS…) → chọn sẵn chữ để người dùng tự Ctrl+C
      input.select();
      $('temp-copy').textContent = 'Nhấn Ctrl+C';
      return;
    }
    $('temp-copy').textContent = 'Đã sao chép';
  });

  Admin.bindFilters(form, FIELDS, load);
  Admin.ready.then(load);
})();
