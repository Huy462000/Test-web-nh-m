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
  const ROLE_LABEL = { quan_tri: 'Quản trị hệ thống', dieu_hanh: 'Điều hành & tư vấn' };

  // Mục thanh bên. ready = false → lần 2 mới làm, hiện nhãn "Đang xây dựng" và không bấm được.
  const NAV = [
    { key: 'tong-quan', href: '/quan-tri/', text: 'Tổng quan', ready: true },
    { key: 'tour', href: '/quan-tri/tour', text: 'Tour', ready: true },
    { key: 'lich-khoi-hanh', href: '/quan-tri/lich-khoi-hanh', text: 'Đợt khởi hành', ready: true },
    { key: 'don-hang', text: 'Đơn hàng', ready: false },
    { key: 'tu-van', text: 'Tư vấn', ready: false },
    { key: 'nguoi-dung', text: 'Người dùng', ready: false },
    { key: 'thong-ke', text: 'Thống kê', ready: false },
  ];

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

  function buildSideBar() {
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
    NAV.forEach((item, i) => {
      if (i === 3) list.appendChild(el('li', 'ad-nav-title', 'Lần 2 – sắp có'));
      const li = el('li');
      if (item.ready) {
        const a = el('a', item.key === current ? 'active' : '', item.text);
        a.href = item.href;
        if (item.key === current) a.setAttribute('aria-current', 'page');
        li.appendChild(a);
      } else {
        const span = el('span', 'soon', item.text);
        span.setAttribute('aria-disabled', 'true');
        span.appendChild(el('span', 'badge', 'Đang xây dựng'));
        li.appendChild(span);
      }
      list.appendChild(li);
    });
    const body = el('div', 'offcanvas-body p-0 d-block');
    body.appendChild(list);
    side.appendChild(body);
  }

  // Là khách: không hiện nội dung, chỉ báo không có quyền
  function showDenied(user) {
    const main = document.getElementById('ad-main');
    main.textContent = '';
    const box = el('div', 'ad-denied ad-card');
    box.appendChild(el('h1', 'h4 fw-bold', 'Bạn không có quyền truy cập'));
    box.appendChild(el('p', 'text-secondary', `Tài khoản ${user.ho_ten} là tài khoản khách hàng. Trang quản trị chỉ dành cho nhân viên Trekaholic.`));
    const back = el('a', 'btn btn-primary', 'Về trang chủ');
    back.href = '/';
    box.appendChild(back);
    main.appendChild(box);
    main.hidden = false;
    document.getElementById('ad-side').hidden = true;
  }

  /* ---------- Hàm dùng chung cho các trang quản trị ---------- */
  const Admin = {
    user: null,
    isAdmin: () => Admin.user && Admin.user.vai_tro === 'quan_tri',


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
    Admin.user = user;
    buildTopBar(user);
    if (user.vai_tro !== 'quan_tri' && user.vai_tro !== 'dieu_hanh') {
      showDenied(user);
      return new Promise(() => {}); // dừng: trang không tải dữ liệu
    }
    buildSideBar();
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
