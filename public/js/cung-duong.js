/* =========================================================
   cung-duong.js – trang Cung đường (cung-duong.html)
   Bố cục theo Frontend-final/cung-duong.html, nhưng tên tour, số liệu, giá, ngày đi và số chỗ
   đều lấy từ API có sẵn GET /api/tours/:slug (bản mẫu viết cứng số giả).
   Dữ liệu API luôn đưa lên trang bằng textContent (hàm el trong api.js).
   ========================================================= */
(function () {
  // Các cung đường hiện trên trang. Muốn thêm/bớt cung thì sửa ở đây.
  // CSDL không có tọa độ nên tọa độ (gần đúng, chỉ để chỉ khu vực) đặt tại đây.
  // anh: chỉ dùng khi ảnh của tour trong CSDL là hình vẽ .svg.
  const ROUTES = [
    { slug: 'fansipan-sin-chai', lat: 22.3033, lng: 103.775, zoom: 12, color: '#0b5d3b' },
    { slug: 'ta-nang-phan-dung', lat: 11.48, lng: 108.52, zoom: 10, color: '#e8590c' },
    { slug: 'lao-than-y-ty', lat: 22.6105, lng: 103.6864, zoom: 11, color: '#2b6cb0', anh: '/images/lao-than.jpg' },
    { slug: 'bach-moc-luong-tu', lat: 22.506, lng: 103.587, zoom: 11, color: '#8e44ad' },
    { slug: 'nhiu-co-san', lat: 22.584, lng: 103.583, zoom: 11, color: '#b98900' },
    { slug: 'bidoup-nui-ba', lat: 12.1, lng: 108.66, zoom: 10, color: '#c2255c' },
  ];
  const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const UPCOMING_LIMIT = 4; // số đợt hiện ở cột "Khởi hành sắp tới"

  const $ = (id) => document.getElementById(id);
  const smooth = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
  const pad = (n) => String(n).padStart(2, '0');

  let tours = [];        // [{ ...tour từ API, route: dòng trong ROUTES }]
  let departures = [];   // mọi đợt của các tour trên: [{ ...đợt, tour }], xếp theo ngày đi
  let filter = 'all';    // slug đang lọc trong lịch, 'all' = tất cả
  let selectedDay = null; // ngày đang chọn 'YYYY-MM-DD'

  // ---------- 1. Hero 3 cảnh ----------
  function initHero() {
    const hero = $('cd-hero');
    const slides = [...hero.querySelectorAll('.cd-slide')];
    const pills = [...hero.querySelectorAll('.cd-pill')];
    function show(index) {
      slides.forEach((s, i) => s.classList.toggle('is-active', i === index));
      pills.forEach((p, i) => {
        p.classList.toggle('is-active', i === index);
        p.setAttribute('aria-pressed', String(i === index));
      });
    }
    pills.forEach((pill, i) => {
      pill.addEventListener('click', () => show(i));
      // Vạch 6 giây dưới nút (CSS cdProgress) chạy hết → sang cảnh kế tiếp.
      // Bật giảm chuyển động thì CSS tắt vạch này nên trang không tự chuyển cảnh.
      pill.addEventListener('animationend', (e) => {
        if (e.animationName === 'cdProgress') show((i + 1) % slides.length);
      });
    });
    // Dừng khi rê chuột hoặc đang chọn bằng bàn phím
    const pause = (on) => hero.classList.toggle('is-paused', on);
    hero.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pause(true); });
    hero.addEventListener('pointerleave', () => pause(false));
    hero.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) pause(true); });
    hero.addEventListener('focusout', () => pause(false));
  }

  // ---------- 2. Thẻ cung đường ----------
  // "Giá từ": cách tính giống trang chi tiết tour – giá thấp nhất của các đợt đặt được
  function priceFrom(tour) {
    const prices = tour.lich_khoi_hanh.filter((d) => d.dat_duoc).flatMap((d) => [d.gia_tron_goi, d.gia_tu_tuc]);
    return Math.min(...(prices.length ? prices : [tour.gia_tron_goi, tour.gia_tu_tuc]));
  }

  function button(className, text, onClick) {
    const b = el('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  function createCard(tour) {
    const photo = el('div', 'cd-photo');
    const img = el('img');
    const isDrawing = !tour.anh_dai_dien || tour.anh_dai_dien.endsWith('.svg');
    img.src = (isDrawing && tour.route.anh) || tour.anh_dai_dien || '/images/tours/trekking.svg';
    img.alt = 'Cảnh cung đường ' + tour.ten_tour;
    img.loading = 'lazy';
    photo.append(img, el('span', null, LABELS.mien[tour.mien]));

    const title = el('h3');
    const link = el('a', null, tour.ten_tour);
    link.href = '/tour-chi-tiet?slug=' + encodeURIComponent(tour.slug);
    title.appendChild(link);

    const stats = el('div', 'cd-stats');
    [
      ['Quãng đường', Number(tour.quang_duong_km).toLocaleString('vi-VN') + ' km'],
      ['Cao nhất', formatNumber(tour.dinh_cao_nhat_m) + ' m'],
      ['Độ khó', LABELS.cap_do[tour.cap_do]],
      ['Giá từ', formatVND(priceFrom(tour))],
    ].forEach(([label, value]) => {
      const box = el('div', null, label);
      box.appendChild(el('b', null, value));
      stats.appendChild(box);
    });

    const actions = el('div', 'cd-acts');
    actions.append(
      button('btn cd-line', 'Xem trên bản đồ', () => {
        showOnMap(tour);
        document.querySelector('.cd-map').scrollIntoView({ behavior: smooth, block: 'start' });
      }),
      button('btn', 'Xem lịch', () => {
        setFilter(tour.slug);
        $('lich').scrollIntoView({ behavior: smooth, block: 'start' });
      })
    );

    const body = el('div', 'cd-body');
    body.append(title, el('div', 'cd-place', `${tour.tinh} · ${tour.thoi_luong}`), el('p', null, tour.mo_ta_ngan), stats, actions);
    const card = el('article', 'cd-card');
    card.append(photo, body);
    const col = el('div', 'col-12 col-md-6 col-lg-4');
    col.appendChild(card);
    return col;
  }

  // ---------- 3. Bản đồ ----------
  function renderMapList() {
    tours.forEach((tour) => {
      const b = button('', null, () => showOnMap(tour));
      b.dataset.slug = tour.slug;
      b.append(el('b', null, tour.ten_tour), el('small', null, `${tour.tinh} · ${Number(tour.quang_duong_km).toLocaleString('vi-VN')} km`));
      $('cd-map-list').appendChild(b);
    });
  }

  function showOnMap(tour) {
    const { lat, lng, zoom } = tour.route;
    $('cd-map-list').querySelectorAll('button').forEach((b) => {
      const on = b.dataset.slug === tour.slug;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    $('cd-map-link').href = `https://www.google.com/maps?q=${lat},${lng}&z=${zoom}`;
    // Tạo khung mới thay vì đổi src: đổi src làm nút Quay lại của trình duyệt phải bấm nhiều lần
    const frame = el('iframe');
    frame.loading = 'lazy'; // chỉ tải bản đồ khi khách cuộn tới gần
    frame.title = 'Bản đồ khu vực ' + tour.ten_tour;
    frame.src = `https://www.google.com/maps?q=${lat},${lng}&z=${zoom}&t=p&hl=vi&output=embed`;
    $('cd-map-frame').replaceChildren(frame);
  }

  // ---------- 4. Lịch khởi hành ----------
  const visibleDepartures = () => departures.filter((d) => filter === 'all' || d.tour.slug === filter);

  function setFilter(slug) {
    filter = slug;
    selectedDay = null;
    $('cd-chips').querySelectorAll('button').forEach((b) => {
      const on = b.dataset.slug === filter;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderMonths();
    renderSide();
  }

  function renderChips() {
    const addChip = (slug, name, color) => {
      const chip = button('cd-chip', null, () => setFilter(slug));
      chip.dataset.slug = slug;
      const dot = el('i');
      dot.style.background = color;
      chip.append(dot, document.createTextNode(name));
      $('cd-chips').appendChild(chip);
    };
    addChip('all', 'Tất cả cung đường', '#8a918c');
    tours.forEach((t) => addChip(t.slug, t.ten_tour, t.route.color));
  }

  // Các tháng từ đợt đầu tiên tới đợt cuối cùng, dạng [[2027, 1], [2027, 2]…]
  function monthRange() {
    if (!departures.length) return [];
    let [y, m] = departures[0].ngay_di.split('-').map(Number);
    const last = departures[departures.length - 1].ngay_di.slice(0, 7);
    const months = [];
    while (`${y}-${pad(m)}` <= last) {
      months.push([y, m]);
      m += 1;
      if (m > 12) { m = 1; y += 1; }
    }
    return months;
  }

  function renderMonths() {
    // Gom các đợt theo ngày: { '2027-01-09': [đợt, đợt] }
    const byDay = {};
    visibleDepartures().forEach((d) => { (byDay[d.ngay_di] = byDay[d.ngay_di] || []).push(d); });
    const now = new Date();
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    $('cd-months').replaceChildren(...monthRange().map(([y, m]) => createMonth(y, m, byDay, today)));
  }

  function createMonth(y, m, byDay, today) {
    const grid = el('div', 'cd-days');
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach((t) => grid.appendChild(el('b', null, t)));
    // Dùng Date.UTC để thứ trong tuần không bị lệch theo múi giờ của máy
    const blanks = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7; // tuần bắt đầu từ thứ Hai
    const dayCount = new Date(Date.UTC(y, m, 0)).getUTCDate();
    for (let i = 0; i < blanks; i += 1) grid.appendChild(el('span'));

    let total = 0;
    for (let d = 1; d <= dayCount; d += 1) {
      const day = `${y}-${pad(m)}-${pad(d)}`;
      const list = byDay[day];
      if (!list) {
        grid.appendChild(el('span', day < today ? 'is-past' : '', d));
        continue;
      }
      total += list.length;
      const b = button('', d, () => pickDay(day));
      b.dataset.day = day;
      b.setAttribute('aria-pressed', 'false');
      b.setAttribute('aria-label', `${longDay(day)}: ${list.map((x) => x.tour.ten_tour).join(', ')}`);
      const dots = el('em');
      list.forEach((x) => {
        const dot = el('i');
        dot.style.background = x.tour.route.color;
        dots.appendChild(dot);
      });
      b.appendChild(dots);
      grid.appendChild(b);
    }

    const title = el('h3', null, `Tháng ${m}/${y}`);
    title.appendChild(el('span', null, `${total} chuyến`));
    const box = el('div', 'cd-month');
    box.append(title, grid);
    return box;
  }

  function pickDay(day) {
    selectedDay = day;
    $('cd-months').querySelectorAll('button').forEach((b) => {
      const on = b.dataset.day === day;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
    });
    renderSide();
    // Màn hình nhỏ: danh sách đợt nằm dưới các tháng nên cuộn tới để khách thấy kết quả
    if (day && matchMedia('(max-width: 900px)').matches) $('cd-side').scrollIntoView({ behavior: smooth, block: 'start' });
  }

  // '2027-01-09' → 'Thứ Bảy, 09/01/2027'
  function longDay(day) {
    const [y, m, d] = day.split('-').map(Number);
    return `${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]}, ${formatDate(day)}`;
  }

  function createDeparture(dep) {
    const box = el('div', 'cd-dep');
    box.style.borderLeftColor = dep.tour.route.color;
    box.append(
      el('b', null, dep.tour.ten_tour),
      el('small', null, longDay(dep.ngay_di)),
      el('small', null, `Về ${formatDate(dep.ngay_ve)} · ${dep.tour.thoi_luong}`)
    );
    const price = el('small', null, `Từ ${formatVND(Math.min(dep.gia_tron_goi, dep.gia_tu_tuc))}/khách`);
    box.appendChild(price);
    if (dep.dat_duoc) {
      price.append(' · ', el('span', dep.so_cho_trong <= 4 ? 'cd-low' : '', `còn ${dep.so_cho_trong} chỗ`));
      const book = el('a', 'btn', 'Đặt chỗ');
      book.href = `/tour-chi-tiet?slug=${encodeURIComponent(dep.tour.slug)}&dot=${dep.id}`;
      book.setAttribute('aria-label', `Đặt chỗ ${dep.tour.ten_tour}, ${formatDate(dep.ngay_di)}`);
      box.appendChild(book);
    } else {
      // Đợt đóng/hoãn thì ghi trạng thái, còn lại là hết chỗ
      box.appendChild(el('span', 'cd-off', dep.trang_thai === 'mo_ban' ? 'Hết chỗ' : LABELS.trang_thai_dot[dep.trang_thai]));
    }
    return box;
  }

  function renderSide() {
    const side = $('cd-side');
    side.replaceChildren(el('h3', null, selectedDay ? 'Ngày đã chọn' : 'Khởi hành sắp tới'));
    if (selectedDay) {
      visibleDepartures().filter((d) => d.ngay_di === selectedDay).forEach((d) => side.appendChild(createDeparture(d)));
      side.appendChild(button('btn cd-line', 'Bỏ chọn ngày', () => pickDay(null)));
      return;
    }
    const upcoming = visibleDepartures().filter((d) => d.dat_duoc).slice(0, UPCOMING_LIMIT);
    upcoming.forEach((d) => side.appendChild(createDeparture(d)));
    const note = el('p', 'cd-note', upcoming.length
      ? 'Cần đổi kế hoạch sau khi đặt? Xem '
      : 'Hiện chưa có đợt nào còn chỗ. Bạn có thể ');
    const link = el('a', null, upcoming.length ? 'chính sách hủy và dời tour' : 'gửi yêu cầu tư vấn');
    link.href = upcoming.length ? '/chinh-sach#huy-doi' : '/tu-van';
    note.append(link, '.');
    side.appendChild(note);
  }

  // ---------- 5. Tải dữ liệu ----------
  async function load() {
    $('cd-state').replaceChildren(el('p', null, 'Đang tải các cung đường…'));
    // Gọi song song; 1 tour lỗi không làm hỏng các tour còn lại
    const results = await Promise.allSettled(ROUTES.map((r) => api('/api/tours/' + encodeURIComponent(r.slug))));
    tours = [];
    let failed = 0;
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') tours.push({ ...r.value, route: ROUTES[i] });
      else if (r.reason.status !== 404) failed += 1; // 404 = tour đã ẩn → bỏ qua, không báo lỗi
    });

    if (!tours.length) {
      const box = [el('p', null, failed ? 'Không tải được danh sách cung đường. Vui lòng thử lại.' : 'Hiện chưa có cung đường nào đang mở.')];
      if (failed) box.push(button('btn', 'Thử lại', load));
      $('cd-state').replaceChildren(...box);
      return;
    }
    if (failed) showAlert($('cd-alert'), `Có ${failed} cung đường chưa tải được. Tải lại trang để xem đầy đủ.`, 'warning');

    departures = tours
      .flatMap((t) => t.lich_khoi_hanh.map((d) => ({ ...d, tour: t })))
      .sort((a, b) => a.ngay_di.localeCompare(b.ngay_di) || a.id - b.id);

    $('cd-cards').replaceChildren(...tours.map(createCard));
    renderMapList();
    showOnMap(tours[0]);
    renderChips();
    setFilter('all');
    $('cd-state').hidden = true;
    $('cd-content').hidden = false;
    // Mở thẳng /cung-duong#lich hoặc #ban-do: nội dung vừa hiện nên phải tự cuộn tới
    const target = ['#lich', '#ban-do'].includes(location.hash) && document.querySelector(location.hash);
    if (target) target.scrollIntoView({ block: 'start' });
  }

  initHero();
  load();
})();
