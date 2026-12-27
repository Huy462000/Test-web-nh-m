/* =========================================================
   quan-tri/layout.js – khung dùng chung cho mọi trang quản trị (public/quan-tri/)
   - Chèn thanh trên (tên + vai trò người đăng nhập, Xem website, Đăng xuất) và thanh bên.
   - Kiểm tra đăng nhập: chưa đăng nhập → /dang-nhap?next=...; là khách → báo "không có quyền".
     Đây chỉ để HIỂN THỊ; quyền thật do API /api/admin kiểm tra (401/403).
   - Hàm dùng chung cho các trang: Admin.ready, Admin.confirm, Admin.notify, Admin.renderPager…
   Trang cần có: <header id="ad-top">, <nav id="ad-side">, <main id="ad-main" hidden>, và
   <body data-page="..."> để tô đậm mục đang mở trên thanh bên.
   ========================================================= */
(function () {
  const ROLE_LABEL = { quan_tri: 'Quản trị hệ thống', dieu_hanh: 'Điều hành & tư vấn', marketing: 'Marketing' };
  const STAFF = ['quan_tri', 'dieu_hanh', 'marketing']; // vai trò nhân viên được vào khu quản trị

  // Vai trò thấy từng nhóm mục (REQUIREMENTS mục 3; Marketing thêm 2026-12-27):
  const OPS = ['quan_tri', 'dieu_hanh'];       // vận hành
  const CONTENT = ['quan_tri', 'marketing'];   // nội dung: bài viết F34, banner F35, đánh giá F38
  const ADMIN = ['quan_tri'];                  // chỉ Quản trị: F17, F24, F25
  // Ẩn mục / chặn trang chỉ để gọn giao diện – quyền thật do API kiểm tra (403).
  const NAV = [
    { key: 'tong-quan', href: '/quan-tri/', text: 'Tổng quan', roles: OPS },
    { title: 'Vận hành', roles: OPS },
    { key: 'tour', href: '/quan-tri/tour', text: 'Tour', roles: OPS },
    { key: 'lich-khoi-hanh', href: '/quan-tri/lich-khoi-hanh', text: 'Đợt khởi hành', roles: OPS },
    { key: 'don-hang', href: '/quan-tri/don-hang', text: 'Đơn hàng', roles: OPS },
    { key: 'yeu-cau', href: '/quan-tri/yeu-cau', text: 'Yêu cầu hủy/dời', roles: OPS },
    { key: 'tu-van', href: '/quan-tri/tu-van', text: 'Tư vấn', roles: OPS },
    { title: 'Nội dung', roles: CONTENT },
    { key: 'bai-viet', href: '/quan-tri/bai-viet', text: 'Bài viết', roles: CONTENT },
    { key: 'banner', href: '/quan-tri/banner', text: 'Banner trang chủ', roles: CONTENT },
    { key: 'danh-gia', href: '/quan-tri/danh-gia', text: 'Đánh giá', roles: CONTENT },
    { title: 'Quản trị', roles: ADMIN },
    { key: 'nguoi-dung', href: '/quan-tri/nguoi-dung', text: 'Người dùng', roles: ADMIN },
    { key: 'thong-ke', href: '/quan-tri/thong-ke', text: 'Thống kê', roles: ADMIN },
  ];
  // Trang đầu tiên của mỗi vai trò khi vào /quan-tri/
  const HOME_OF = { quan_tri: '/quan-tri/', dieu_hanh: '/quan-tri/', marketing: '/quan-tri/bai-viet' };

  // Khung HTML cố định do nhóm viết (không chứa dữ liệu từ API) → được dùng innerHTML
  const TOP_HTML = `
    <button class="btn btn-outline-secondary ad-menu-btn d-lg-none" type="button"
            data-bs-toggle="offcanvas" data-bs-target="#ad-side" aria-controls="ad-side" aria-label="Mở menu">☰</button>
    <a class="ad-brand" href="/quan-tri/"><img src="/images/logo.jpg" alt=""><span class="d-none d-sm-inline">TREKAHOLIC</span> <small>Quản trị</small></a>
    <div class="ad-user">
      <span class="name d-none d-md-inline" id="ad-user-name"></span>
      <span class="ad-role" id="ad-user-role"></span>
      <a class="btn btn-sm btn-outline-secondary d-none d-md-inline-flex" href="/" target="_blank" rel="noopener">Xem website</a>
      <button class="btn btn-sm btn-outline-danger" type="button" id="ad-logout">Đăng xuất</button>
    </div>`;

  const CONFIRM_HTML = `
    <div class="modal fade" id="ad-confirm" tabindex="-1" aria-labelledby="ad-confirm-title" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header"><h2 class="modal-title fs-5" id="ad-confirm-title">Xác nhận</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Đóng"></button></div>
          <div class="modal-body"><p class="mb-0" id="ad-confirm-text"></p></div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Không</button>
            <button type="button" class="btn btn-primary" id="ad-confirm-ok">Đồng ý</button>
          </div>
        </div>
      </div>
    </div>`;

  function buildTopBar(user) {
    const top = document.getElementById('ad-top');
    top.innerHTML = TOP_HTML;
    document.getElementById('ad-user-name').textContent = user.ho_ten;
    const role = document.getElementById('ad-user-role');
    role.textContent = ROLE_LABEL[user.vai_tro] || user.vai_tro;
    role.classList.add('is-' + user.vai_tro);
    document.getElementById('ad-logout').addEventListener('click', async () => {
      try { await api('/api/auth/logout', { method: 'POST', body: {} }); } catch { /* bỏ qua */ }
      location.href = '/dang-nhap';
    });
  }

  // Hộp thoại xác nhận có ô nhập lý do (hủy đợt, đánh dấu hoàn thành…)
  const PROMPT_HTML = `
    <div class="modal fade" id="ad-prompt" tabindex="-1" aria-labelledby="ad-prompt-title" aria-hidden="true">
      <div class="modal-dialog modal-dialog-centered">
        <form class="modal-content" id="ad-prompt-form" novalidate>
          <div class="modal-header"><h2 class="modal-title fs-5" id="ad-prompt-title">Xác nhận</h2>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Đóng"></button></div>
          <div class="modal-body">
            <p id="ad-prompt-text"></p>
            <label class="form-label" for="ad-prompt-input" id="ad-prompt-label">Lý do *</label>
            <textarea class="form-control" id="ad-prompt-input" rows="3"></textarea>
            <div class="invalid-feedback" id="ad-prompt-error"></div>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Không</button>
            <button type="submit" class="btn btn-primary" id="ad-prompt-ok">Đồng ý</button>
          </div>
        </form>
      </div>
    </div>`;

  function buildSideBar(user) {
    const side = document.getElementById('ad-side');
    const current = document.body.dataset.page;
    side.classList.add('ad-side', 'offcanvas-lg', 'offcanvas-start');

    // Phần đầu offcanvas (chỉ hiện trên điện thoại/máy tính bảng)
    const head = el('div', 'offcanvas-header border-bottom');
    head.appendChild(el('h2', 'offcanvas-title fs-6 fw-bold', 'Menu quản trị'));
    const close = el('button', 'btn-close');
    close.type = 'button';
    close.setAttribute('data-bs-dismiss', 'offcanvas');
    close.setAttribute('data-bs-target', '#ad-side');
    close.setAttribute('aria-label', 'Đóng menu');
    head.appendChild(close);
    side.appendChild(head);

    const list = el('ul', 'ad-nav');
    NAV.filter((item) => item.roles.includes(user.vai_tro)).forEach((item) => {
      if (item.title) {
        list.appendChild(el('li', 'ad-nav-title', item.title));
        return;
      }
      const li = el('li');
      const a = el('a', item.key === current ? 'active' : '', item.text);
      a.href = item.href;
      if (item.key === current) a.setAttribute('aria-current', 'page');
      li.appendChild(a);
      list.appendChild(li);
    });
    const body = el('div', 'offcanvas-body p-0 d-block');
    body.appendChild(list);
    side.appendChild(body);
  }

  // Không có quyền: khách → về trang chủ; nhân viên mở trang không thuộc vai trò mình → về trang đầu của vai trò
  function showDenied(user, isStaff) {
    const main = document.getElementById('ad-main');
    main.textContent = '';
    const box = el('div', 'ad-denied ad-card');
    box.appendChild(el('h1', 'h4 fw-bold', 'Bạn không có quyền truy cập'));
    box.appendChild(el('p', 'text-secondary', isStaff
      ? `Trang này không dành cho vai trò "${ROLE_LABEL[user.vai_tro]}". Hãy chọn mục khác trên thanh menu.`
      : `Tài khoản ${user.ho_ten} là tài khoản khách hàng. Trang quản trị chỉ dành cho nhân viên Trekaholic.`));
    const back = el('a', 'btn btn-primary', isStaff ? 'Về trang của tôi' : 'Về trang chủ');
    back.href = isStaff ? HOME_OF[user.vai_tro] : '/';
    box.appendChild(back);
    main.appendChild(box);
    main.hidden = false;
    if (!isStaff) document.getElementById('ad-side').hidden = true;
  }

  /* ---------- Hàm dùng chung cho các trang quản trị ---------- */
  const Admin = {
    user: null,
    isAdmin: () => Admin.user && Admin.user.vai_tro === 'quan_tri',

    // Nhãn tiếng Việt riêng của trang quản trị (nhãn chung nằm trong LABELS ở api.js)
    LABELS: {
      vai_tro: { khach: 'Khách hàng', dieu_hanh: 'Điều hành & tư vấn', marketing: 'Marketing', quan_tri: 'Quản trị hệ thống' },
      trang_thai_tk: { hoat_dong: 'Hoạt động', khoa: 'Đã khóa' },
      trang_thai_tu_van: { moi: 'Mới', dang_xu_ly: 'Đang xử lý', da_xu_ly: 'Đã xong' },
      trang_thai_yeu_cau: { cho_xu_ly: 'Chờ xử lý', dong_y: 'Đã đồng ý', tu_choi: 'Đã từ chối' },
      loai_yeu_cau: { huy: 'Hủy đơn', doi: 'Dời ngày' },
      trang_thai_danh_gia: { hien: 'Đang hiện', an: 'Đã ẩn' },
      ket_qua_tt: { thanh_cong: 'Thành công', that_bai: 'Thất bại' },
    },

    /**
     * Hỏi xác nhận kèm ô nhập lý do. Trả Promise<string|null> (null = bấm Không / đóng).
     * opts: { title, label, okText, danger, min, max }
     * Ví dụ: const lyDo = await Admin.prompt('Hủy đợt này?', { okText: 'Hủy đợt', danger: true, min: 5, max: 200 });
     */
    prompt(message, opts = {}) {
      let box = document.getElementById('ad-prompt');
      if (!box) {
        document.body.insertAdjacentHTML('beforeend', PROMPT_HTML);
        box = document.getElementById('ad-prompt');
      }
      const min = opts.min || 0;
      const max = opts.max || 255;
      const form = document.getElementById('ad-prompt-form');
      const input = document.getElementById('ad-prompt-input');
      const error = document.getElementById('ad-prompt-error');
      const ok = document.getElementById('ad-prompt-ok');
      document.getElementById('ad-prompt-title').textContent = opts.title || 'Xác nhận';
      document.getElementById('ad-prompt-text').textContent = message;
      document.getElementById('ad-prompt-label').textContent = (opts.label || 'Lý do') + (min ? ' *' : '');
      input.value = '';
      input.maxLength = max;
      input.classList.remove('is-invalid');
      ok.textContent = opts.okText || 'Đồng ý';
      ok.className = 'btn ' + (opts.danger ? 'btn-danger' : 'btn-primary');
      const modal = bootstrap.Modal.getOrCreateInstance(box);
      return new Promise((resolve) => {
        let answer = null;
        const onSubmit = (e) => {
          e.preventDefault();
          const text = input.value.trim();
          if (text.length < min || text.length > max) {
            error.textContent = `Vui lòng nhập từ ${min} đến ${max} ký tự`;
            input.classList.add('is-invalid');
            input.focus();
            return;
          }
          answer = text;
          modal.hide();
        };
        form.addEventListener('submit', onSubmit);
        box.addEventListener('shown.bs.modal', () => input.focus(), { once: true });
        box.addEventListener('hidden.bs.modal', () => {
          form.removeEventListener('submit', onSubmit);
          resolve(answer);
        }, { once: true });
        modal.show();
      });
    },

    /** Ô bảng có nhiều dòng chữ: Admin.cell('Tên', 'dòng phụ'). */
    cell(main, sub, cls = '') {
      const td = el('td', cls);
      td.appendChild(el('div', '', main));
      if (sub) td.appendChild(el('div', 'ad-muted', sub));
      return td;
    },

    /** Dòng thông báo chiếm cả bảng ("Đang tải…", "Không có dữ liệu"). */
    messageRow(tbody, text, colSpan) {
      tbody.textContent = '';
      const tr = el('tr');
      const td = el('td', 'ad-empty', text);
      td.colSpan = colSpan;
      tr.appendChild(td);
      tbody.appendChild(tr);
    },

    /** Đọc bộ lọc từ địa chỉ trang vào form; trả URLSearchParams. */
    readFilters(form, fields) {
      const p = new URLSearchParams(location.search);
      fields.forEach((f) => { if (form.elements[f]) form.elements[f].value = p.get(f) || ''; });
      return p;
    },

    /** Form lọc: bấm Lọc → ghi bộ lọc lên địa chỉ trang rồi gọi load(). Nút Back cũng tải lại. */
    bindFilters(form, fields, load) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const p = new URLSearchParams();
        fields.forEach((f) => { const v = form.elements[f].value.trim(); if (v) p.set(f, v); });
        history.pushState(null, '', '?' + p.toString());
        load();
      });
      window.addEventListener('popstate', load);
    },

    /** Phân trang gắn với địa chỉ trang. */
    pager(container, data, params, load) {
      Admin.renderPager(container, data.page, data.total_pages, (page) => {
        params.set('page', page);
        history.pushState(null, '', '?' + params.toString());
        load();
      });
    },

    /**
     * Hỏi xác nhận bằng hộp thoại Bootstrap. Trả về Promise<boolean>.
     * Ví dụ: if (await Admin.confirm('Ẩn tour này?', 'Ẩn tour', true)) {...}
     */
    confirm(message, okText = 'Đồng ý', danger = false) {
      let box = document.getElementById('ad-confirm');
      if (!box) {
        document.body.insertAdjacentHTML('beforeend', CONFIRM_HTML);
        box = document.getElementById('ad-confirm');
      }
      document.getElementById('ad-confirm-text').textContent = message;
      const ok = document.getElementById('ad-confirm-ok');
      ok.textContent = okText;
      ok.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');
      const modal = bootstrap.Modal.getOrCreateInstance(box);
      return new Promise((resolve) => {
        let answered = false;
        const onOk = () => { answered = true; modal.hide(); };
        ok.addEventListener('click', onOk, { once: true });
        box.addEventListener('hidden.bs.modal', () => {
          ok.removeEventListener('click', onOk);
          resolve(answered);
        }, { once: true });
        modal.show();
      });
    },

    /** Hiện thông báo (alert Bootstrap) ở đầu trang. type: success | danger | warning | info */
    notify(message, type = 'success') {
      const box = document.getElementById('ad-alert');
      if (!box) return;
      box.textContent = '';
      const alert = el('div', `alert alert-${type} alert-dismissible fade show`, message);
      alert.setAttribute('role', type === 'danger' ? 'alert' : 'status');
      const close = el('button', 'btn-close');
      close.type = 'button';
      close.setAttribute('data-bs-dismiss', 'alert');
      close.setAttribute('aria-label', 'Đóng');
      alert.appendChild(close);
      box.appendChild(alert);
      box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    },

    /** Nhãn trạng thái màu: Admin.badge('mo_ban', 'Mở bán') */
    badge(value, text) {
      return el('span', 'ad-status is-' + value, text);
    },

    /** Phân trang "‹ Trang 2/5 ›" – onGo(page) được gọi khi bấm. */
    renderPager(container, page, totalPages, onGo) {
      container.textContent = '';
      if (totalPages <= 1) return;
      const prev = el('button', 'btn btn-outline-secondary', '‹');
      prev.type = 'button';
      prev.disabled = page <= 1;
      prev.setAttribute('aria-label', 'Trang trước');
      prev.addEventListener('click', () => onGo(page - 1));
      const next = el('button', 'btn btn-outline-secondary', '›');
      next.type = 'button';
      next.disabled = page >= totalPages;
      next.setAttribute('aria-label', 'Trang sau');
      next.addEventListener('click', () => onGo(page + 1));
      container.append(prev, el('span', 'ad-muted', `Trang ${page}/${totalPages}`), next);
    },

    /** Hiện lỗi theo từng ô form (errors từ API: { ten_o: 'câu lỗi' }). Ô có id = prefix + tên ô. */
    /**
     * Tải 1 ảnh (ô "anh", multipart) lên url. Kiểm tra sơ bộ loại + dung lượng cho tiện người dùng;
     * server kiểm tra lại. Thành công → data của API; lỗi → ném Error có message tiếng Việt.
     * Dùng cho ảnh bài viết (F34), banner (F35).
     */
    async upload(url, file) {
      if (!file) throw new Error('Vui lòng chọn ảnh');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Chỉ nhận ảnh JPG, PNG hoặc WEBP');
      if (file.size > 2 * 1024 * 1024) throw new Error('Ảnh quá lớn, tối đa 2 MB');
      const fd = new FormData();
      fd.append('anh', file);
      const res = await fetch(url, { method: 'POST', body: fd, credentials: 'same-origin', headers: { Accept: 'application/json' } });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json || !json.success) throw new Error((json && json.message) || 'Không tải được ảnh');
      return json.data;
    },

    showFieldErrors(form, errors, prefix = '') {
      form.querySelectorAll('.is-invalid').forEach((i) => i.classList.remove('is-invalid'));
      form.querySelectorAll('.invalid-feedback[data-auto]').forEach((n) => n.remove());
      if (!errors) return;
      Object.entries(errors).forEach(([name, message]) => {
        const input = form.querySelector('#' + prefix + name);
        if (!input) return;
        input.classList.add('is-invalid');
        const fb = el('div', 'invalid-feedback', message);
        fb.dataset.auto = '1';
        input.insertAdjacentElement('afterend', fb);
      });
    },
  };
  window.Admin = Admin;

  // Kiểm tra đăng nhập rồi dựng khung. Các trang chờ Admin.ready trước khi gọi API.
  Admin.ready = (async () => {
    const user = await requireLogin(); // chưa đăng nhập → tự chuyển sang /dang-nhap?next=...
    // Còn mật khẩu tạm (F17) → đổi mật khẩu trước, xong quay lại trang này
    if (redirectIfMustChangePassword(user)) return new Promise(() => {});
    Admin.user = user;
    buildTopBar(user);
    if (!STAFF.includes(user.vai_tro)) {
      showDenied(user, false);
      return new Promise(() => {}); // dừng: trang không tải dữ liệu
    }
    // Trang này có dành cho vai trò của người dùng không (theo NAV)?
    const page = NAV.find((item) => item.key === document.body.dataset.page);
    if (page && !page.roles.includes(user.vai_tro)) {
      if (page.key === 'tong-quan') { // Marketing vào /quan-tri/ → sang trang Bài viết
        location.replace(HOME_OF[user.vai_tro]);
        return new Promise(() => {});
      }
      buildSideBar(user);
      showDenied(user, true);
      return new Promise(() => {});
    }
    buildSideBar(user);
    document.body.classList.add('role-' + user.vai_tro);
    document.getElementById('ad-main').hidden = false;
    return user;
  })().catch((err) => {
    const main = document.getElementById('ad-main');
    main.hidden = false;
    showAlert(main, err.message || 'Không tải được trang quản trị');
    return new Promise(() => {});
  });
})();
