/* =========================================================
   layout.js – chèn header và footer dùng chung vào mọi trang
   Trang cần có: <div id="site-header"></div> và <div id="site-footer"></div>
   Bố cục và class lấy theo Frontend-final/index.html (CSS trong css/header.css, css/style.css).
   Khung HTML dưới đây là chuỗi CỐ ĐỊNH do nhóm viết nên được dùng innerHTML;
   dữ liệu từ API (ví dụ tên người dùng) luôn gán bằng textContent.
   ========================================================= */
(function () {
  // Icon SVG dùng lại nhiều lần
  const ICON_SEARCH = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.7"></circle><path d="m16 16 4.5 4.5"></path></svg>';
  const ICON_CART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.1 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 2-1.6L21 8H6"></path><circle cx="10" cy="20" r="1"></circle><circle cx="18" cy="20" r="1"></circle></svg>';
  const ICON_MENU = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"></path></svg>';

  // Menu chính: [đường dẫn, tên hiển thị]
  const NAV_LINKS = [
    ['/', 'Trang chủ'],
    ['/tours', 'Tour'],
    ['/cung-duong', 'Cung đường'],
    ['/gioi-thieu', 'Giới thiệu'],
    ['/tin-tuc', 'Tin tức'],
    ['/tu-van', 'Tư vấn'],
    ['/chinh-sach', 'Chính sách'],
  ];

  // 3 cột của menu Tour xổ xuống: giá trị loai_hinh trong CSDL, tên hiển thị
  const TOUR_GROUPS = [['trekking', 'Trekking'], ['hiking', 'Hiking'], ['camping', 'Cắm trại']];

  // Mục "Tour" trên máy tính: nút mở bảng 3 cột; các mục khác là link thường
  const desktopItem = ([href, text]) => (href === '/tours'
    ? `<div class="site-tour"><button class="site-tour-trigger" type="button" data-nav="/tours" aria-expanded="false" aria-controls="tour-dropdown">Tour <span class="chevron" aria-hidden="true">⌄</span></button><div class="site-tour-dropdown" id="tour-dropdown" data-tour-menu="desktop"></div></div>`
    : `<a href="${href}" data-nav="${href}">${text}</a>`);
  // Mục "Tour" trong menu điện thoại: <details> bấm để mở
  const mobileItem = ([href, text]) => (href === '/tours'
    ? '<details class="site-tour-mobile"><summary data-nav="/tours">Tour <span class="chevron" aria-hidden="true">⌄</span></summary><div class="mobile-tour-list" data-tour-menu="mobile"></div></details>'
    : `<a href="${href}" data-nav="${href}">${text}</a>`);

  const HEADER_HTML = `
<header class="site-header">
 <div class="site-header-inner">
  <a class="site-brand" href="/"><img src="/images/logo.jpg" alt="" width="40" height="40">TREKAHOLIC</a>
  <nav class="site-nav" aria-label="Điều hướng chính">
   ${NAV_LINKS.map(desktopItem).join('')}
  </nav>
  <div class="site-actions">
   <button class="site-icon-button" type="button" data-search-toggle aria-label="Tìm kiếm" aria-expanded="false">${ICON_SEARCH}</button>
   <a class="site-icon-link" href="/gio-hang" aria-label="Giỏ hàng">${ICON_CART}<span class="site-badge" data-cart-count>0</span></a>
   <div class="site-account">
    <button class="site-account-trigger" type="button" aria-expanded="false"><span data-account-name>Tài khoản</span> <span aria-hidden="true">⌄</span></button>
    <div class="site-account-menu" data-account-menu></div>
   </div>
   <a class="site-cta" href="/tours">Đặt tour</a>
  </div>
  <button class="site-hamburger" type="button" aria-label="Mở menu" aria-expanded="false" aria-controls="site-drawer">${ICON_MENU}</button>
 </div>
 <div class="site-drawer" id="site-drawer"><div class="site-drawer-inner">
  <nav class="site-drawer-nav" aria-label="Điều hướng di động">
   ${NAV_LINKS.map(mobileItem).join('')}
  </nav>
  <div class="site-mobile-actions">
   <button type="button" data-search-toggle>${ICON_SEARCH}Tìm kiếm</button>
   <a href="/gio-hang">${ICON_CART}Giỏ hàng <span class="site-badge" data-cart-count>0</span></a>
  </div>
  <div class="site-mobile-account" data-account-menu></div>
  <a class="site-cta site-mobile-cta" href="/tours">Đặt tour</a>
 </div></div>
 <div class="site-search-panel">
  <form class="site-search-form" action="/tours" method="get" role="search">
   <input type="search" name="q" aria-label="Tìm tour" placeholder="Tìm tên tour hoặc địa điểm…" maxlength="100">
   <button class="site-cta" type="submit">Tìm</button>
  </form>
 </div>
</header>`;

  const FOOTER_HTML = `
<img class="trail-divider" src="/images/trail-divider.svg" alt="" aria-hidden="true">
<footer><div class="wrap">
 <div class="row">
  <div class="col-12 col-md-6 col-lg-3">
   <a class="logo" href="/"><img src="/images/logo.jpg" alt="" width="36" height="36">TREKAHOLIC</a>
   <p style="color:#A7F0DD">Tour trekking, hiking và cắm trại nhóm nhỏ khắp ba miền Việt Nam. Thông tin cung đường rõ ràng để bạn chọn đúng sức mình.</p>
  </div>
  <div class="col-6 col-md-6 col-lg-3"><h4>Khám phá</h4><a href="/tours">Tất cả tour</a><a href="/cung-duong">Cung đường và lịch khởi hành</a><a href="/tours?cap_do=de">Tour cho người mới</a><a href="/tours?cap_do=kho">Tour thử thách</a><a href="/gioi-thieu">Về Trekaholic</a><a href="/tin-tuc">Tin tức và kinh nghiệm</a></div>
  <div class="col-6 col-md-6 col-lg-3"><h4>Hỗ trợ</h4><a href="/chinh-sach#huy-doi">Chính sách hủy và dời tour</a><a href="/chinh-sach#bao-mat">Chính sách bảo mật</a><a href="/cau-hoi-thuong-gap">Câu hỏi thường gặp</a><a href="/tu-van">Gửi yêu cầu tư vấn</a></div>
  <div class="col-12 col-md-6 col-lg-3"><h4>Liên hệ</h4><a href="tel:0900000000">0900 000 000</a><a href="mailto:lienhe@trekaholic.local">lienhe@trekaholic.local</a><span class="footer-text">TP. Hồ Chí Minh, Việt Nam</span></div>
 </div>
 <div class="bot"><span>© 2026 Trekaholic.</span><span>Website phục vụ đồ án học phần Phát triển ứng dụng Web/TMĐT – UEH, Nhóm 2.</span></div>
</div></footer>`;

  // ---------- 1. Chèn header, footer ----------
  const headerSlot = document.getElementById('site-header');
  const footerSlot = document.getElementById('site-footer');
  if (headerSlot) headerSlot.innerHTML = HEADER_HTML;
  if (footerSlot) footerSlot.innerHTML = FOOTER_HTML;

  const header = headerSlot && headerSlot.querySelector('.site-header');
  if (!header) return;

  // ---------- 2. Tô màu mục menu của trang đang mở ----------
  const path = location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/') || '/';
  header.querySelectorAll('[data-nav]').forEach((link) => {
    const href = link.dataset.nav;
    // Trang chi tiết tour và đọc bài viết cũng tô màu mục cha
    const parent = { '/tour-chi-tiet': '/tours', '/tin-tuc-chi-tiet': '/tin-tuc' }[path] || path;
    const active = href === '/' ? path === '/' : parent === href;
    if (active) {
      link.classList.add('current');
      if (link.tagName === 'A') link.setAttribute('aria-current', 'page');
    }
  });

  // ---------- 3. Menu Tài khoản: khách / đã đăng nhập ----------
  // Tạo link bằng createElement để không dùng innerHTML với dữ liệu
  function fillAccountMenus(user) {
    header.querySelectorAll('[data-account-menu]').forEach((menu) => {
      menu.textContent = '';
      // Link Đăng nhập/Đăng ký kèm ?next= để đăng nhập xong quay lại đúng trang đang xem
      // (không gắn khi đang ở chính các trang tài khoản)
      const here = location.pathname + location.search;
      const onAuthPage = /^\/(dang-nhap|dang-ky|quen-mat-khau|dat-lai-mat-khau|doi-mat-khau)(\.html)?$/.test(location.pathname);
      const nextQuery = onAuthPage || here === '/' ? '' : '?next=' + encodeURIComponent(here);
      const items = user
        ? [['/tai-khoan', 'Hồ sơ cá nhân'], ['/don-hang', 'Đơn hàng của tôi'], ['/lich-su-tour', 'Lịch sử tour']]
        : [['/dang-nhap' + nextQuery, 'Đăng nhập'], ['/dang-ky' + nextQuery, 'Đăng ký']];
      if (user && ['quan_tri', 'dieu_hanh', 'marketing'].includes(user.vai_tro)) {
        items.push(['/quan-tri/', 'Trang quản trị']);
      }
      items.forEach(([href, text]) => {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = text;
        menu.appendChild(a);
      });
      if (user) {
        const logout = document.createElement('button');
        logout.type = 'button';
        logout.textContent = 'Đăng xuất';
        logout.addEventListener('click', async () => {
          try { await api('/api/auth/logout', { method: 'POST', body: {} }); } catch { /* bỏ qua */ }
          location.href = '/';
        });
        menu.appendChild(logout);
      }
    });
    const nameEl = header.querySelector('[data-account-name]');
    if (nameEl) nameEl.textContent = user ? user.ho_ten : 'Tài khoản';
  }
  fillAccountMenus(null);

  // Hỏi server xem đã đăng nhập chưa (GET /api/auth/me).
  // Chưa đăng nhập server trả 401 (đúng thiết kế – ARCHITECTURE.md 9.4) → giữ menu khách.
  if (typeof api === 'function') {
    api('/api/auth/me').then((user) => {
      // Còn mật khẩu tạm (F17) → sang trang đổi mật khẩu trước
      if (redirectIfMustChangePassword(user)) return;
      fillAccountMenus(user);
    }).catch(() => {});
  }

  // ---------- 3b. Số tour trong giỏ trên icon giỏ hàng (BR-08: giỏ có 0 hoặc 1 tour) ----------
  // Trang khác gọi window.setCartCount(n) sau khi thêm/xóa giỏ để cập nhật ngay.
  window.setCartCount = function (n) {
    header.querySelectorAll('[data-cart-count]').forEach((badge) => {
      badge.textContent = String(Number(n) || 0);
    });
  };
  if (typeof api === 'function') {
    api('/api/cart/count').then((d) => window.setCartCount(d.so_luong)).catch(() => {});
  }

  // ---------- 3c. Menu Tour xổ xuống: tên tour thật từ GET /api/tours ----------
  // Chỉ gọi API ở lần mở đầu tiên để trang không phải tải thêm khi khách không dùng menu.
  function drawTourMenus(groups) {
    header.querySelectorAll('[data-tour-menu]').forEach((box) => {
      const mobile = box.dataset.tourMenu === 'mobile';
      box.textContent = '';
      TOUR_GROUPS.forEach(([loai, ten]) => {
        const listUrl = '/tours?loai_hinh=' + loai;
        const section = el('section');
        const title = el(mobile ? 'h4' : 'h3', null, ten);
        section.appendChild(title);
        (groups[loai] || []).forEach((tour) => {
          const a = el('a', null, tour.ten_tour);
          a.href = '/tour-chi-tiet?slug=' + encodeURIComponent(tour.slug);
          section.appendChild(a);
        });
        const all = el('a', 'tour-menu-all', 'Xem tất cả ' + ten.toLowerCase() + ' →');
        all.href = listUrl;
        section.appendChild(all);
        box.appendChild(section);
      });
    });
  }
  let tourMenuLoaded = false;
  async function loadTourMenus() {
    if (tourMenuLoaded || typeof api !== 'function') return;
    tourMenuLoaded = true;
    try {
      const results = await Promise.all(TOUR_GROUPS.map(([loai]) => api('/api/tours?moi_trang=6&loai_hinh=' + loai)));
      const groups = {};
      TOUR_GROUPS.forEach(([loai], i) => { groups[loai] = results[i].tours; });
      drawTourMenus(groups);
    } catch {
      tourMenuLoaded = false; // lỗi mạng: vẫn còn link "Xem tất cả", lần mở sau thử lại
    }
  }
  if (typeof el === 'function') drawTourMenus({});

  const tourBox = header.querySelector('.site-tour');
  const tourTrigger = header.querySelector('.site-tour-trigger');
  function setTour(open) {
    tourBox.classList.toggle('open', open);
    tourTrigger.setAttribute('aria-expanded', String(open));
    if (open) loadTourMenus();
  }
  tourTrigger.addEventListener('click', () => setTour(!tourBox.classList.contains('open')));
  tourBox.addEventListener('mouseenter', loadTourMenus); // rê chuột cũng mở (CSS :hover)
  // Dùng phím Tab đi ra khỏi menu thì tự đóng
  tourBox.addEventListener('focusout', (e) => { if (e.relatedTarget && !tourBox.contains(e.relatedTarget)) setTour(false); });
  header.querySelector('.site-tour-mobile').addEventListener('toggle', loadTourMenus);

  // ---------- 4. Mở/đóng menu điện thoại, menu tài khoản, ô tìm kiếm ----------
  const hamburger = header.querySelector('.site-hamburger');
  const drawer = header.querySelector('.site-drawer');
  const account = header.querySelector('.site-account');
  const accountTrigger = header.querySelector('.site-account-trigger');
  const searchPanel = header.querySelector('.site-search-panel');

  function setDrawer(open) {
    drawer.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', String(open));
    hamburger.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  }
  function setAccount(open) {
    account.classList.toggle('open', open);
    accountTrigger.setAttribute('aria-expanded', String(open));
  }
  function setSearch(open) {
    searchPanel.classList.toggle('open', open);
    header.querySelectorAll('[data-search-toggle]').forEach((b) => b.setAttribute('aria-expanded', String(open)));
    if (open) {
      setDrawer(false);
      searchPanel.querySelector('input').focus();
    }
  }

  hamburger.addEventListener('click', () => setDrawer(!drawer.classList.contains('open')));
  accountTrigger.addEventListener('click', (e) => {
    e.stopPropagation();
    setAccount(!account.classList.contains('open'));
  });
  header.querySelectorAll('[data-search-toggle]').forEach((button) => {
    button.addEventListener('click', () => setSearch(!searchPanel.classList.contains('open')));
  });

  // Bấm ra ngoài thì đóng menu tài khoản; bấm Esc thì đóng tất cả
  document.addEventListener('click', (e) => {
    if (!account.contains(e.target)) setAccount(false);
    if (!tourBox.contains(e.target)) setTour(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      setAccount(false);
      setTour(false);
      setSearch(false);
      setDrawer(false);
    }
  });
})();
