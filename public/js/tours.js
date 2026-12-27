/* =========================================================
   tours.js – trang danh sách tour (/tours) – F01, F03
   - Bộ lọc lưu trên URL (?cap_do=de,kho&mien=bac&trang=2) để bấm "Quay lại" hay gửi link vẫn giữ kết quả.
   - Lựa chọn của bộ lọc lấy từ GET /api/filters; danh sách lấy từ GET /api/tours.
   - Dữ liệu từ API luôn hiển thị bằng el()/textContent (không dùng innerHTML).
   ========================================================= */
(function () {
  // Các tham số URL được gửi sang API (trùng tên tham số của GET /api/tours)
  const LIST_KEYS = ['loai_hinh', 'mien', 'cap_do', 'so_ngay']; // nhóm checkbox, nhiều giá trị
  const PER_PAGE = 9;

  const $ = (id) => document.getElementById(id);
  const grid = $('tour-results-grid');
  const keyword = $('tour-keyword');
  const sortSelect = $('tour-sort');
  const tinhSelect = $('filter-tinh');
  const tuNgay = $('filter-tu-ngay');
  const denNgay = $('filter-den-ngay');

  let filterOptions = null; // dữ liệu từ /api/filters, dùng để lấy nhãn cho chip
  let requestId = 0;        // bỏ qua kết quả cũ nếu người dùng đổi bộ lọc liên tục

  // ---------- 1. Dựng các ô lọc từ /api/filters ----------
  function buildOptions(data) {
    LIST_KEYS.forEach((key) => {
      const box = document.querySelector(`[data-options="${key}"]`);
      box.textContent = '';
      data[key].forEach((opt) => {
        const label = el('label');
        const input = el('input');
        input.type = 'checkbox';
        input.value = String(opt.gia_tri);
        input.dataset.filter = key;
        label.append(input, el('span', null, opt.nhan), el('small', null, opt.so_tour));
        box.appendChild(label);
      });
    });
    data.tinh.forEach((t) => {
      const option = el('option', null, `${t.nhan} (${t.so_tour})`);
      option.value = t.gia_tri;
      tinhSelect.appendChild(option);
    });
  }

  // ---------- 2. URL ↔ các ô lọc ----------
  // Đọc URL hiện tại → đánh dấu các ô lọc tương ứng
  function applyUrlToInputs() {
    const params = new URLSearchParams(location.search);
    LIST_KEYS.forEach((key) => {
      const values = (params.get(key) || '').split(',');
      document.querySelectorAll(`[data-filter="${key}"]`).forEach((box) => {
        box.checked = values.includes(box.value);
      });
    });
    tinhSelect.value = params.get('tinh') || '';
    if (tinhSelect.value !== (params.get('tinh') || '')) tinhSelect.value = ''; // tỉnh không có trong danh sách
    keyword.value = params.get('q') || '';
    sortSelect.value = params.get('sap_xep') || 'noi_bat';
    if (!sortSelect.value) sortSelect.value = 'noi_bat';
    tuNgay.value = params.get('tu_ngay') || '';
    denNgay.value = params.get('den_ngay') || '';
    const gia = (params.get('gia_min') || '') + '-' + (params.get('gia_max') || '');
    const radio = document.querySelector(`input[name="gia"][value="${gia === '-' ? '' : CSS.escape(gia)}"]`);
    (radio || document.querySelector('input[name="gia"][value=""]')).checked = true;
  }

  // Đọc các ô lọc → tạo URLSearchParams (bỏ ô trống)
  function readInputs(page) {
    const params = new URLSearchParams();
    const q = keyword.value.trim();
    if (q) params.set('q', q);
    LIST_KEYS.forEach((key) => {
      const values = [...document.querySelectorAll(`[data-filter="${key}"]:checked`)].map((b) => b.value);
      if (values.length) params.set(key, values.join(','));
    });
    if (tinhSelect.value) params.set('tinh', tinhSelect.value);
    const gia = document.querySelector('input[name="gia"]:checked');
    if (gia && gia.value) {
      const [min, max] = gia.value.split('-');
      if (min) params.set('gia_min', min);
      if (max) params.set('gia_max', max);
    }
    if (tuNgay.value) params.set('tu_ngay', tuNgay.value);
    if (denNgay.value) params.set('den_ngay', denNgay.value);
    if (sortSelect.value !== 'noi_bat') params.set('sap_xep', sortSelect.value);
    if (page > 1) params.set('trang', String(page));
    return params;
  }

  // Đổi bộ lọc → ghi lên URL rồi tải lại kết quả (về trang 1, trừ khi bấm phân trang)
  function updateFilters(page = 1) {
    const params = readInputs(page);
    const query = params.toString();
    history.pushState(null, '', '/tours' + (query ? '?' + query : ''));
    loadTours();
  }

  // ---------- 3. Gọi API và hiển thị ----------
  async function loadTours() {
    const current = ++requestId;
    const params = new URLSearchParams(location.search);
    params.set('moi_trang', String(PER_PAGE));

    $('results-loading').hidden = false;
    $('results-alert').textContent = '';
    renderChips();

    try {
      const data = await api('/api/tours?' + params.toString());
      if (current !== requestId) return; // đã có yêu cầu mới hơn
      renderResults(data);
    } catch (error) {
      if (current !== requestId) return;
      grid.textContent = '';
      $('no-results').hidden = true;
      $('tour-pagination').textContent = '';
      $('result-count').textContent = '0';
      showAlert($('results-alert'), error.message);
    } finally {
      if (current === requestId) $('results-loading').hidden = true;
    }
  }

  function renderResults(data) {
    $('result-count').textContent = data.tong;
    grid.textContent = '';
    data.tours.forEach((tour) => grid.appendChild(createCard(tour)));
    $('no-results').hidden = data.tours.length > 0;
    renderPagination(data.trang, data.so_trang);
  }

  // Một thẻ tour – bố cục .catalog-card của Frontend-draft/tours.html
  function createCard(tour) {
    const href = '/tour-chi-tiet?slug=' + encodeURIComponent(tour.slug);
    const col = el('article', 'col');
    const card = el('div', 'catalog-card');

    const photo = el('a', 'catalog-photo');
    photo.href = href;
    photo.setAttribute('aria-label', 'Xem tour ' + tour.ten_tour);
    const img = el('img');
    img.src = tour.anh_dai_dien || '/images/tours/trekking.svg';
    img.alt = tour.ten_tour;
    img.loading = 'lazy';
    photo.appendChild(img);

    const body = el('div', 'catalog-body');
    const top = el('div', 'catalog-topline');
    top.append(
      el('span', 'catalog-category', LABELS.loai_hinh[tour.loai_hinh] || tour.loai_hinh),
      el('span', 'catalog-level', 'Cấp độ: ' + (LABELS.cap_do[tour.cap_do] || tour.cap_do))
    );

    const title = el('h3');
    const titleLink = el('a', null, tour.ten_tour);
    titleLink.href = href;
    title.appendChild(titleLink);

    const specs = el('div', 'catalog-specs');
    specs.append(
      el('span', null, formatNumber(tour.quang_duong_km) + ' km'),
      el('span', null, '↑ ' + formatNumber(tour.do_cao_tich_luy_m) + ' m'),
      el('span', null, tour.thoi_luong)
    );

    // Đợt gần nhất còn chỗ (server đã tính theo BR-01)
    const stock = tour.dot_gan_nhat
      ? el('span', 'catalog-stock', `Còn ${tour.dot_gan_nhat.so_cho_trong} chỗ · khởi hành ${formatDate(tour.dot_gan_nhat.ngay_di, true)}`)
      : el('span', 'catalog-stock is-empty', 'Chưa có đợt còn chỗ');

    const price = el('div', 'catalog-price');
    price.append(el('small', null, 'Giá từ'), el('strong', null, formatVND(tour.gia_tu)));

    const actions = el('div', 'catalog-actions');
    const detail = el('a', 'catalog-detail', 'Xem chi tiết & lịch khởi hành');
    detail.href = href;
    actions.appendChild(detail);

    body.append(top, title, el('p', 'catalog-location', tour.tinh + ' · ' + (LABELS.mien[tour.mien] || '')),
      el('p', 'catalog-desc', tour.mo_ta_ngan), specs);
    const rating = tourRating(tour, 'catalog-rating');
    if (rating) body.appendChild(rating);
    body.append(stock, price, actions);
    card.append(photo, body);
    col.appendChild(card);
    return col;
  }

  // Nút trang: « 1 2 3 4 »
  function renderPagination(page, totalPages) {
    const nav = $('tour-pagination');
    nav.textContent = '';
    if (totalPages <= 1) return;
    const addButton = (text, target, { current = false, disabled = false, label } = {}) => {
      const b = el('button', current ? 'is-current' : '', text);
      b.type = 'button';
      b.disabled = disabled || current;
      if (label) b.setAttribute('aria-label', label);
      if (current) b.setAttribute('aria-current', 'page');
      b.addEventListener('click', () => {
        updateFilters(target);
        $('results-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      nav.appendChild(b);
    };
    addButton('‹', page - 1, { disabled: page <= 1, label: 'Trang trước' });
    for (let i = 1; i <= totalPages; i++) addButton(String(i), i, { current: i === page, label: 'Trang ' + i });
    addButton('›', page + 1, { disabled: page >= totalPages, label: 'Trang sau' });
  }

  // Chip "bộ lọc đang chọn" – bấm × để bỏ từng điều kiện
  function renderChips() {
    const box = $('active-filters');
    box.textContent = '';
    const params = new URLSearchParams(location.search);
    const chips = [];

    const labelOf = (key, value) => {
      const list = filterOptions && filterOptions[key];
      const found = list && list.find((o) => String(o.gia_tri) === value);
      return found ? found.nhan : value;
    };
    LIST_KEYS.forEach((key) => {
      (params.get(key) || '').split(',').filter(Boolean).forEach((value) => {
        chips.push({ text: labelOf(key, value), remove: () => {
          const box2 = document.querySelector(`[data-filter="${key}"][value="${CSS.escape(value)}"]`);
          if (box2) box2.checked = false;
        } });
      });
    });
    if (params.get('q')) chips.push({ text: '“' + params.get('q') + '”', remove: () => { keyword.value = ''; } });
    if (params.get('tinh')) chips.push({ text: params.get('tinh'), remove: () => { tinhSelect.value = ''; } });
    if (params.get('gia_min') || params.get('gia_max')) {
      const radio = document.querySelector('input[name="gia"]:checked');
      const text = radio && radio.value ? radio.parentElement.textContent : 'Khoảng giá';
      chips.push({ text, remove: () => { document.querySelector('input[name="gia"][value=""]').checked = true; } });
    }
    if (params.get('tu_ngay')) chips.push({ text: 'Từ ' + formatDate(params.get('tu_ngay')), remove: () => { tuNgay.value = ''; } });
    if (params.get('den_ngay')) chips.push({ text: 'Đến ' + formatDate(params.get('den_ngay')), remove: () => { denNgay.value = ''; } });

    chips.forEach((chip) => {
      const span = el('span', 'filter-chip', chip.text);
      const x = el('button', null, '×');
      x.type = 'button';
      x.setAttribute('aria-label', 'Bỏ lọc ' + chip.text);
      x.addEventListener('click', () => { chip.remove(); updateFilters(); });
      span.appendChild(x);
      box.appendChild(span);
    });
    $('mobile-filter-count').textContent = chips.length;
  }

  function clearFilters() {
    document.querySelectorAll('[data-filter]').forEach((b) => { b.checked = false; });
    tinhSelect.value = '';
    keyword.value = '';
    tuNgay.value = '';
    denNgay.value = '';
    sortSelect.value = 'noi_bat';
    document.querySelector('input[name="gia"][value=""]').checked = true;
    updateFilters();
    closeMobileFilters();
  }

  // ---------- 4. Ngăn kéo bộ lọc trên điện thoại (giữ hành vi của bản nháp) ----------
  const panel = $('tour-filter-panel');
  const backdrop = $('filter-backdrop');
  const openButton = $('open-filters');
  function openMobileFilters() {
    panel.classList.add('is-open');
    backdrop.classList.add('is-open');
    openButton.setAttribute('aria-expanded', 'true');
    document.body.classList.add('filters-open');
  }
  function closeMobileFilters() {
    panel.classList.remove('is-open');
    backdrop.classList.remove('is-open');
    openButton.setAttribute('aria-expanded', 'false');
    document.body.classList.remove('filters-open');
  }
  openButton.addEventListener('click', openMobileFilters);
  $('close-filters').addEventListener('click', closeMobileFilters);
  backdrop.addEventListener('click', closeMobileFilters);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMobileFilters(); });

  // ---------- 5. Sự kiện ----------
  // Mọi ô lọc trong panel: đổi là lọc ngay
  panel.addEventListener('change', () => updateFilters());
  sortSelect.addEventListener('change', () => updateFilters());
  $('apply-filters').addEventListener('click', closeMobileFilters);
  $('clear-filters').addEventListener('click', clearFilters);
  document.querySelector('[data-reset-filters]').addEventListener('click', clearFilters);

  // Ô tìm: chờ người dùng ngừng gõ 400ms mới gọi API; Enter thì tìm ngay
  let typingTimer;
  keyword.addEventListener('input', () => {
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => updateFilters(), 400);
  });
  $('search-form').addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(typingTimer);
    updateFilters();
  });
  $('clear-keyword').addEventListener('click', () => {
    keyword.value = '';
    keyword.focus();
    updateFilters();
  });

  // Bấm Quay lại / Tiến tới của trình duyệt → đọc lại URL
  window.addEventListener('popstate', () => {
    applyUrlToInputs();
    loadTours();
  });

  // ---------- 6. Khởi động ----------
  (async function init() {
    try {
      filterOptions = await api('/api/filters');
      buildOptions(filterOptions);
    } catch (error) {
      showAlert($('results-alert'), 'Không tải được bộ lọc: ' + error.message, 'warning');
    }
    applyUrlToInputs();
    loadTours();
  })();
})();
