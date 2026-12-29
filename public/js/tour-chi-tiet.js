/* =========================================================
   tour-chi-tiet.js – trang chi tiết tour (/tour-chi-tiet?slug=...) – F02
   - Gọi GET /api/tours/:slug rồi điền dữ liệu bằng el()/textContent (không dùng innerHTML).
   - Số chỗ trống và việc đợt nào đặt được (dat_duoc) do SERVER quyết định (BR-01);
     trang chỉ hiển thị. Tổng tiền ở khung đặt tour chỉ là tạm tính để xem trước.
   - Đánh giá (F15, BR-11): điểm trung bình lấy từ API; danh sách tải theo trang qua
     GET /api/tours/:slug/reviews?page= (nút "Xem thêm").
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';

  let tour = null;
  let bookable = [];   // các đợt đặt được
  let guests = 1;
  let cameWithDeparture = false; // mở từ trang Cung đường kèm ?dot= và đợt đó còn đặt được
  let gearList = [];   // trang bị cho thuê (GET /api/gear)
  const gearQty = {};  // { trang_bi_id: số lượng } khách chọn

  // ---------- Tiện ích nhỏ ----------
  // Chỉ nhận đường dẫn ảnh nội bộ đơn giản (vd. /images/tours/a.svg) để gắn vào thẻ <img> an toàn
  const safeImage = (path) => (typeof path === 'string' && /^\/[\w\-./]+$/.test(path) ? path : FALLBACK_IMAGE);

  // '2027-01-09' → 'Thứ Bảy, 09/01/2027'
  function longDate(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    return WEEKDAYS[new Date(y, m - 1, d).getDay()] + ', ' + formatDate(iso);
  }

  function showError(title, message) {
    $('state-loading').hidden = true;
    $('tour-content').hidden = true;
    $('state-error').hidden = false;
    $('error-title').textContent = title;
    $('error-message').textContent = message;
  }

  // Điền một danh sách chữ vào khung: mỗi phần tử một thẻ `tag`
  function fillList(container, items, tag) {
    container.textContent = '';
    items.forEach((text) => container.appendChild(el(tag, null, text)));
  }

  // ---------- 1. Phần thông tin ----------
  function renderInfo() {
    document.title = tour.ten_tour + ' | Trekaholic';
    $('tour-image').src = safeImage(tour.anh_dai_dien);
    $('tour-image').alt = tour.ten_tour;
    $('hero-type').textContent = LABELS.loai_hinh[tour.loai_hinh] || tour.loai_hinh;
    $('bc-name').textContent = tour.ten_tour;
    $('tour-name').textContent = tour.ten_tour;
    $('tour-short').textContent = tour.mo_ta_ngan;

    const tags = $('hero-tags');
    tags.append(el('span', 'tag d', tour.tinh + ' · ' + (LABELS.mien[tour.mien] || '')));
    if (tour.noi_bat) tags.appendChild(el('span', 'tag', 'Nổi bật'));

    const level = LABELS.cap_do[tour.cap_do] || tour.cap_do;
    const meta = $('hero-meta');
    meta.append(
      el('span', null, tour.thoi_luong + ' (' + tour.so_ngay + ' ngày)'),
      el('span', null, 'Cấp độ: ' + level),
      el('span', null, formatNumber(tour.quang_duong_km) + ' km'),
      el('span', null, 'Đỉnh cao nhất ' + formatNumber(tour.dinh_cao_nhat_m) + ' m')
    );
    // Điểm đánh giá ở thẻ đầu trang – chỉ khi đã có đánh giá
    if (tour.so_danh_gia > 0) {
      $('hero-rating').textContent = '★ ' + formatScore(tour.diem_tb) + ' (' + tour.so_danh_gia + ' đánh giá)';
      $('hero-rating').hidden = false;
    }

    $('stat-km').textContent = formatNumber(tour.quang_duong_km) + ' km';
    $('stat-up').textContent = formatNumber(tour.do_cao_tich_luy_m) + ' m';
    $('stat-peak').textContent = formatNumber(tour.dinh_cao_nhat_m) + ' m';
    $('stat-level').textContent = level;

    $('tour-desc').textContent = tour.mo_ta;
    fillList($('tour-highlights'), tour.diem_noi_bat, 'div');

    // Thư viện ảnh: chỉ hiện khi có từ 2 ảnh trở lên (ảnh đầu đã dùng ở thẻ đầu trang)
    const gallery = $('tour-gallery');
    gallery.textContent = '';
    if (tour.anh.length > 1) {
      tour.anh.forEach((a, i) => {
        const img = el('img');
        img.src = safeImage(a.duong_dan);
        img.alt = tour.ten_tour + ' – ảnh ' + (i + 1);
        img.loading = 'lazy';
        gallery.appendChild(img);
      });
    } else {
      gallery.hidden = true;
    }

    renderDays();

    fillList($('inc-yes'), tour.bao_gom.length ? tour.bao_gom : ['Đang cập nhật'], 'li');
    fillList($('inc-no'), tour.khong_bao_gom.length ? tour.khong_bao_gom : ['Đang cập nhật'], 'li');
    if (tour.chuan_bi.length) fillList($('prepare-list'), tour.chuan_bi, 'span');
    else $('prepare-card').hidden = true;
  }

  // Lịch trình: mỗi ngày một khối mở/đóng như bản nháp; mặc định mở ngày 1
  function renderDays() {
    const list = $('day-list');
    list.textContent = '';
    $('itinerary-title').textContent = tour.lich_trinh.length + ' ngày trên cung đường';
    if (!tour.lich_trinh.length) {
      list.appendChild(el('p', null, 'Lịch trình chi tiết đang được cập nhật.'));
      return;
    }
    tour.lich_trinh.forEach((day, i) => {
      const box = el('div', 'day' + (i === 0 ? ' on' : ''));
      const button = el('button');
      button.type = 'button';
      button.setAttribute('aria-expanded', i === 0 ? 'true' : 'false');
      const textWrap = el('span');
      textWrap.append(el('b', null, day.tieu_de));
      button.append(el('span', 'n', 'N' + day.ngay_thu), textWrap, el('span', 'chev', '⌄'));
      const body = el('div', 'body', day.noi_dung);
      button.addEventListener('click', () => {
        const open = box.classList.toggle('on');
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      box.append(button, body);
      list.appendChild(box);
    });
  }

  // ---------- 2. Bảng lịch khởi hành ----------
  // Nhãn chỗ trống của một đợt (hiển thị theo dữ liệu server trả về)
  function seatBadge(dep) {
    if (dep.dat_duoc) {
      return el('span', 'seat' + (dep.so_cho_trong <= 3 ? ' low' : ''), 'Còn ' + dep.so_cho_trong + ' chỗ');
    }
    if (dep.trang_thai === 'dong') return el('span', 'seat off', 'Tạm đóng');
    if (dep.trang_thai === 'hoan') return el('span', 'seat off', 'Hoãn');
    if (dep.so_cho_trong <= 0) return el('span', 'seat off', 'Hết chỗ');
    return el('span', 'seat off', 'Ngừng nhận khách');
  }

  function renderDepartures() {
    const rows = $('dep-rows');
    rows.textContent = '';
    if (!tour.lich_khoi_hanh.length) {
      const tr = el('tr');
      const td = el('td', null, 'Hiện chưa có lịch khởi hành. Gửi yêu cầu tư vấn để được báo khi có đợt mới.');
      td.colSpan = 5;
      tr.appendChild(td);
      rows.appendChild(tr);
      return;
    }
    tour.lich_khoi_hanh.forEach((dep) => {
      const tr = el('tr', dep.dat_duoc ? '' : 'is-off');
      const cell = (text, label) => {
        const td = el('td', null, text);
        if (label) td.setAttribute('data-label', label);
        return td;
      };
      const dateCell = el('td');
      dateCell.append(el('b', null, formatDate(dep.ngay_di)), document.createTextNode(' – ' + formatDate(dep.ngay_ve)));

      const seatCell = el('td');
      seatCell.appendChild(seatBadge(dep));

      const pickCell = el('td');
      if (dep.dat_duoc) {
        const pick = el('button', 'dep-pick', 'Chọn');
        pick.type = 'button';
        pick.setAttribute('aria-label', 'Chọn đợt ' + formatDate(dep.ngay_di));
        pick.addEventListener('click', () => {
          $('book-departure').value = String(dep.id);
          onDepartureChange();
          $('dat-tour').scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        pickCell.appendChild(pick);
      }
      // Thứ tự cột: ngày, giá trọn gói, giá tự túc, chỗ trống, nút chọn (khớp thead)
      tr.append(dateCell, cell(formatVND(dep.gia_tron_goi), 'Trọn gói'), cell(formatVND(dep.gia_tu_tuc), 'Tự túc'), seatCell, pickCell);
      rows.appendChild(tr);
    });
  }

  // ---------- 3. Khung đặt tour (xem trước) ----------
  function renderBookingBox() {
    bookable = tour.lich_khoi_hanh.filter((d) => d.dat_duoc);

    // "Giá từ": giá thấp nhất trong các đợt đặt được, không có thì giá gốc của tour
    const prices = bookable.flatMap((d) => [d.gia_tron_goi, d.gia_tu_tuc]);
    const priceFrom = prices.length ? Math.min(...prices) : Math.min(tour.gia_tron_goi, tour.gia_tu_tuc);
    $('book-price-from').textContent = formatVND(priceFrom);
    $('hero-price').textContent = formatVND(priceFrom);

    if (!bookable.length) {
      $('book-form').hidden = true;
      $('book-warn').hidden = false;
      $('book-warn').textContent = 'Hiện chưa có đợt khởi hành còn chỗ. Bạn có thể gửi yêu cầu tư vấn.';
      $('cta-title').textContent = 'Chưa có đợt còn chỗ – để lại yêu cầu tư vấn';
      return;
    }

    const select = $('book-departure');
    select.textContent = '';
    bookable.forEach((d) => {
      const option = el('option', null, `${longDate(d.ngay_di)} – còn ${d.so_cho_trong} chỗ`);
      option.value = String(d.id);
      select.appendChild(option);
    });
    // Trang Cung đường mở trang này kèm ?dot=<id đợt> → chọn sẵn đợt đó nếu còn đặt được
    const wantedId = new URLSearchParams(location.search).get('dot');
    if (wantedId) {
      cameWithDeparture = bookable.some((d) => String(d.id) === wantedId);
      if (cameWithDeparture) select.value = wantedId;
      else showAlert($('book-alert'), 'Đợt bạn chọn không còn đặt được. Mời bạn chọn đợt khác.', 'warning');
    }
    $('cta-title').textContent = `Còn ${bookable[0].so_cho_trong} chỗ cho khởi hành ${formatDate(bookable[0].ngay_di)}`;

    select.addEventListener('change', onDepartureChange);
    $('book-class').addEventListener('change', updateSummary);
    $('qty-minus').addEventListener('click', () => { guests -= 1; updateSummary(); });
    $('qty-plus').addEventListener('click', () => { guests += 1; updateSummary(); });
    renderGear();
    $('book-button').disabled = false;
    $('book-button').addEventListener('click', addToCart);
    onDepartureChange();
  }

  // Danh sách trang bị thuê: mỗi món 1 dòng có nút − / + (0 … số khách)
  function renderGear() {
    if (!gearList.length) return;
    const list = $('gear-list');
    list.textContent = '';
    gearList.forEach((g) => {
      gearQty[g.id] = 0;
      const row = el('div', 'gear-row');
      const name = el('div', 'gear-name', g.ten);
      name.appendChild(el('small', null, formatVND(g.gia_thue)));
      const box = el('div', 'mini-qty');
      const minus = el('button', null, '−');
      const plus = el('button', null, '+');
      const value = el('b', null, '0');
      minus.type = plus.type = 'button';
      minus.setAttribute('aria-label', 'Bớt 1 ' + g.ten);
      plus.setAttribute('aria-label', 'Thêm 1 ' + g.ten);
      value.dataset.gearValue = String(g.id);
      minus.dataset.gearMinus = plus.dataset.gearPlus = String(g.id);
      minus.addEventListener('click', () => { gearQty[g.id] -= 1; updateSummary(); });
      plus.addEventListener('click', () => { gearQty[g.id] += 1; updateSummary(); });
      box.append(minus, value, plus);
      row.append(name, box);
      list.appendChild(row);
    });
    $('gear-box').hidden = false;
  }

  const selectedDeparture = () => bookable.find((d) => String(d.id) === $('book-departure').value) || bookable[0];

  function onDepartureChange() {
    const dep = selectedDeparture();
    const warn = $('book-warn');
    warn.hidden = dep.so_cho_trong > 3;
    warn.textContent = `Chỉ còn ${dep.so_cho_trong} chỗ cho khởi hành ${formatDate(dep.ngay_di)}`;
    updateSummary();
  }

  // Số khách luôn trong khoảng 1 … số chỗ trống của đợt (F09); tạm tính = giá hạng vé × số khách
  function updateSummary() {
    const dep = selectedDeparture();
    guests = Math.min(Math.max(1, guests), dep.so_cho_trong);
    const price = $('book-class').value === 'tu_tuc' ? dep.gia_tu_tuc : dep.gia_tron_goi;

    $('qty-value').textContent = guests + ' khách';
    $('qty-minus').disabled = guests <= 1;
    $('qty-plus').disabled = guests >= dep.so_cho_trong;

    const booked = dep.so_cho - dep.so_cho_trong;
    $('seat-bar').style.width = Math.round((booked / dep.so_cho) * 100) + '%';
    $('seat-note').textContent = `Đã đặt ${booked}/${dep.so_cho} chỗ`;

    // Trang bị: số lượng mỗi món trong khoảng 0 … số khách (giống kiểm tra ở server)
    let gearTotal = 0;
    gearList.forEach((g) => {
      gearQty[g.id] = Math.min(Math.max(0, gearQty[g.id] || 0), guests);
      gearTotal += g.gia_thue * gearQty[g.id];
      const value = document.querySelector(`[data-gear-value="${g.id}"]`);
      if (value) value.textContent = String(gearQty[g.id]);
      const minus = document.querySelector(`[data-gear-minus="${g.id}"]`);
      const plus = document.querySelector(`[data-gear-plus="${g.id}"]`);
      if (minus) minus.disabled = gearQty[g.id] <= 0;
      if (plus) plus.disabled = gearQty[g.id] >= guests;
    });
    $('calc-gear-row').hidden = gearTotal === 0;
    $('calc-gear').textContent = formatVND(gearTotal);

    $('calc-text').textContent = formatVND(price) + ' × ' + guests + ' khách';
    $('calc-sub').textContent = formatVND(price * guests);
    $('calc-total').textContent = formatVND(price * guests + gearTotal);
  }

  // Bấm "Đặt tour": lưu lựa chọn vào giỏ (PUT /api/cart) rồi sang trang giỏ hàng.
  // Giỏ chỉ có 1 tour (BR-08): giỏ đang có đợt khác thì hỏi khách trước khi thay.
  async function addToCart() {
    const button = $('book-button');
    const alertBox = $('book-alert');
    alertBox.textContent = '';
    const dep = selectedDeparture();
    button.disabled = true;
    try {
      const current = await api('/api/cart');
      if (current && current.lich_khoi_hanh_id !== dep.id) {
        const ok = window.confirm(`Giỏ hàng đang có tour "${current.tour.ten_tour}" (khởi hành ${formatDate(current.dot.ngay_di)}). `
          + 'Mỗi lần chỉ đặt được 1 tour – thay bằng lựa chọn này?');
        if (!ok) { button.disabled = false; return; }
      }
      await api('/api/cart', {
        method: 'PUT',
        body: {
          lich_khoi_hanh_id: dep.id,
          hang_ve: $('book-class').value,
          so_nguoi: guests,
          trang_bi: gearList.filter((g) => gearQty[g.id] > 0).map((g) => ({ trang_bi_id: g.id, so_luong: gearQty[g.id] })),
        },
      });
      if (window.setCartCount) window.setCartCount(1);
      location.href = '/gio-hang';
    } catch (error) {
      showAlert(alertBox, error.message);
      button.disabled = false;
    }
  }

  // ---------- 3b. Đánh giá ----------
  // 4.8 → "4,8" (dấu phẩy kiểu Việt Nam)
  const formatScore = (n) => Number(n).toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const starText = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
  let reviewPage = 0;

  function reviewItem(r) {
    const item = el('article', 't-card rv-item');
    const head = el('div', 'rv-head');
    const stars = el('span', 'rv-stars', starText(r.so_sao));
    stars.setAttribute('aria-label', r.so_sao + ' trên 5 sao');
    head.append(el('strong', null, r.ten_hien_thi), stars);
    item.appendChild(head);
    item.appendChild(el('small', 'rv-date', 'Đi ngày ' + formatDate(r.ngay_di) + ' · viết ngày ' + formatDate(r.ngay_tao)));
    if (r.noi_dung) item.appendChild(el('p', 'rv-text', r.noi_dung));
    return item;
  }

  function renderReviewSummary() {
    const has = tour.so_danh_gia > 0;
    $('rv-score').textContent = has ? formatScore(tour.diem_tb) : '–';
    $('rv-stars').textContent = has ? starText(Math.round(tour.diem_tb)) : '☆☆☆☆☆';
    $('rv-count').textContent = has ? tour.so_danh_gia + ' đánh giá' : 'Chưa có đánh giá';
  }

  async function loadReviews() {
    const button = $('rv-more');
    button.disabled = true;
    try {
      const data = await api('/api/tours/' + encodeURIComponent(tour.slug) + '/reviews?page=' + (reviewPage + 1));
      reviewPage = data.page;
      const list = $('rv-list');
      if (reviewPage === 1 && !data.items.length) {
        list.appendChild(el('p', 'rv-empty', 'Chưa có đánh giá nào cho tour này. Hãy là người đầu tiên chinh phục cung đường!'));
      }
      data.items.forEach((r) => list.appendChild(reviewItem(r)));
      button.hidden = reviewPage >= data.total_pages;
    } catch (error) {
      showAlert($('rv-alert'), 'Không tải được đánh giá: ' + error.message);
    } finally {
      button.disabled = false;
    }
  }
  $('rv-more').addEventListener('click', loadReviews);

  // ---------- 4. Tab đang xem (giữ hành vi của bản nháp) ----------
  function watchTabs() {
    const links = [...document.querySelectorAll('#tabs a')];
    const update = () => {
      let current = links[0];
      links.forEach((a) => {
        const section = document.querySelector(a.getAttribute('href'));
        if (section && section.getBoundingClientRect().top < 180) current = a;
      });
      links.forEach((a) => a.classList.toggle('on', a === current));
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
  }

  // ---------- 5. Khởi động ----------
  (async function init() {
    const slug = new URLSearchParams(location.search).get('slug');
    if (!slug) {
      showError('Không tìm thấy tour', 'Đường dẫn thiếu mã tour. Hãy chọn tour từ danh sách.');
      return;
    }
    try {
      // Danh sách trang bị lỗi thì vẫn hiện tour (chỉ không có phần thuê trang bị)
      [tour, gearList] = await Promise.all([
        api('/api/tours/' + encodeURIComponent(slug)),
        api('/api/gear').catch(() => []),
      ]);
    } catch (error) {
      if (error.status === 404) showError('Không tìm thấy tour', 'Tour có thể đã ngừng mở bán hoặc đường dẫn không đúng.');
      else showError('Không tải được tour', error.message);
      return;
    }
    renderInfo();
    renderDepartures();
    renderBookingBox();
    renderReviewSummary();
    loadReviews(); // không chờ: danh sách đánh giá tải sau, không làm chậm phần đặt tour
    // Nút "Cần tư vấn" mở trang tư vấn và chọn sẵn tour này (F07)
    $('consult-link').href = '/tu-van?tour=' + encodeURIComponent(tour.slug);
    $('hero-consult').href = $('consult-link').href;
    $('state-loading').hidden = true;
    $('tour-content').hidden = false;
    watchTabs();
    if (cameWithDeparture) $('dat-tour').scrollIntoView({ block: 'start' });
  })();
})();
