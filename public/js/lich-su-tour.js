/* =========================================================
   lich-su-tour.js – lịch sử tour (/lich-su-tour) – F13, BR-06
   - GET /api/account/trips: các đơn "Hoàn thành" của người đang đăng nhập + tổng số chuyến.
   - F15 (BR-11): mỗi chuyến chưa đánh giá có nút "Đánh giá chuyến đi" → modal 5 sao + nhận xét
     → POST /api/account/orders/:maDon/review. Đã đánh giá thì hiện lại đánh giá của mình
     (bị ẩn thì ghi "Đã bị ẩn" kèm lý do). Quyền đánh giá do server kiểm tra.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';
  const safeImage = (path) => (typeof path === 'string' && /^\/[\w\-./]+$/.test(path) ? path : FALLBACK_IMAGE);

  function tripCard(t) {
    const card = el('article', 'acc-order');
    const img = el('img', 'acc-thumb');
    img.src = safeImage(t.anh_dai_dien);
    img.alt = '';
    img.loading = 'lazy';
    card.appendChild(img);

    const body = el('div', 'acc-order-body');
    const top = el('div', 'acc-order-top');
    top.append(el('strong', null, formatDate(t.ngay_di) + ' – ' + formatDate(t.ngay_ve)),
      el('span', 'acc-status is-hoan_thanh', LABELS.trang_thai_don.hoan_thanh));
    body.appendChild(top);

    const h3 = el('h3');
    const link = el('a', null, t.ten_tour);
    link.href = '/tour-chi-tiet?slug=' + encodeURIComponent(t.slug);
    h3.appendChild(link);
    body.appendChild(h3);
    body.appendChild(el('p', 'acc-meta', `${t.tinh} · ${t.thoi_luong} · ${t.so_nguoi} người · mã ${t.ma_don}`));

    const tags = el('div', 'acc-tags');
    tags.append(
      el('span', 'acc-tag', 'Cấp độ ' + (LABELS.cap_do[t.cap_do] || t.cap_do)),
      el('span', 'acc-tag', formatNumber(t.quang_duong_km) + ' km'),
      el('span', 'acc-tag', '↑ ' + formatNumber(t.do_cao_tich_luy_m) + ' m')
    );
    body.appendChild(tags);
    body.appendChild(reviewBlock(t));
    card.appendChild(body);
    return card;
  }

  // Chuỗi ★★★★☆ cho số sao (chỉ để hiển thị)
  const starText = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);

  // Khối đánh giá dưới mỗi chuyến: nút đánh giá hoặc đánh giá đã gửi
  function reviewBlock(t) {
    const box = el('div', 'acc-review');
    const r = t.danh_gia;
    if (!r) {
      const btn = el('button', 'acc-btn acc-btn-sand', 'Đánh giá chuyến đi');
      btn.type = 'button';
      btn.addEventListener('click', () => openReview(t));
      box.appendChild(btn);
      return box;
    }
    const head = el('div', 'acc-review-head');
    const stars = el('span', 'acc-review-stars', starText(r.so_sao));
    stars.setAttribute('aria-label', r.so_sao + ' trên 5 sao');
    head.append(el('strong', null, 'Đánh giá của bạn'), stars, el('span', 'acc-muted', formatDate(r.ngay_tao)));
    box.appendChild(head);
    if (r.noi_dung) box.appendChild(el('p', 'acc-review-text', r.noi_dung));
    if (r.trang_thai === 'an') {
      box.appendChild(el('p', 'acc-review-hidden', 'Đánh giá này đã bị ẩn khỏi trang tour' + (r.ly_do_an ? ': ' + r.ly_do_an : '.')));
    }
    return box;
  }

  /* ---------- Modal đánh giá ---------- */
  const modalEl = $('review-modal');
  let currentTrip = null;

  function clearErrors() {
    $('review-error').textContent = '';
    $('err-so_sao').textContent = '';
    $('err-noi_dung').textContent = '';
    $('review-content').classList.remove('is-invalid');
  }

  // Tô màu n sao đầu tiên (n = 0 → không tô)
  const starLabels = [...document.querySelectorAll('#review-stars label')];
  function paintStars(n) {
    starLabels.forEach((label, i) => label.classList.toggle('is-on', i < n));
  }
  const checkedStars = () => {
    const c = document.querySelector('input[name="so_sao"]:checked');
    return c ? Number(c.value) : 0;
  };
  // Chọn bằng chuột hoặc phím mũi tên đều phát sự kiện change
  document.querySelectorAll('input[name="so_sao"]').forEach((input) => {
    input.addEventListener('change', () => {
      paintStars(Number(input.value));
      $('err-so_sao').textContent = ''; // đã chọn sao thì bỏ câu nhắc
    });
  });
  // Rê chuột: xem trước số sao; rời ra thì trở lại số sao đã chọn
  starLabels.forEach((label, i) => label.addEventListener('mouseenter', () => paintStars(i + 1)));
  $('review-stars').addEventListener('mouseleave', () => paintStars(checkedStars()));

  function openReview(t) {
    currentTrip = t;
    clearErrors();
    $('review-form').reset();
    paintStars(0);
    $('review-tour').textContent = `${t.ten_tour} · ${formatDate(t.ngay_di)} – ${formatDate(t.ngay_ve)} · mã ${t.ma_don}`;
    bootstrap.Modal.getOrCreateInstance(modalEl).show();
  }

  $('review-form').addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!currentTrip) return;
    clearErrors();
    const checked = document.querySelector('input[name="so_sao"]:checked');
    const content = $('review-content').value.trim();
    // Kiểm tra sơ bộ cho tiện người dùng; server kiểm tra lại
    if (!checked) { $('err-so_sao').textContent = 'Vui lòng chọn số sao'; return; }
    if (content.length > 1000) {
      $('err-noi_dung').textContent = 'Nhận xét tối đa 1.000 ký tự';
      $('review-content').classList.add('is-invalid');
      return;
    }
    const button = $('review-submit');
    button.disabled = true;
    try {
      await api('/api/account/orders/' + encodeURIComponent(currentTrip.ma_don) + '/review', {
        method: 'POST',
        body: { so_sao: Number(checked.value), noi_dung: content },
      });
      bootstrap.Modal.getOrCreateInstance(modalEl).hide();
      showAlert($('trips-alert'), 'Cảm ơn bạn đã đánh giá chuyến đi!', 'success');
      await loadTrips();
    } catch (error) {
      const errors = error.errors || {};
      if (errors.so_sao) $('err-so_sao').textContent = errors.so_sao;
      if (errors.noi_dung) { $('err-noi_dung').textContent = errors.noi_dung; $('review-content').classList.add('is-invalid'); }
      if (!errors.so_sao && !errors.noi_dung) showAlert($('review-error'), error.message);
    } finally {
      button.disabled = false;
    }
  });

  async function loadTrips() {
    let data;
    try {
      data = await api('/api/account/trips');
    } catch (error) {
      showAlert($('trips-alert'), error.message);
      return;
    } finally {
      $('trips-loading').hidden = true;
    }

    $('trip-count').textContent = String(data.tong_so_chuyen);
    const km = data.items.reduce((sum, t) => sum + t.quang_duong_km, 0);
    $('trip-summary').textContent = data.tong_so_chuyen
      ? `Bạn đã đi ${data.tong_so_chuyen} chuyến, tổng cộng khoảng ${formatNumber(Math.round(km * 10) / 10)} km đường núi.`
      : 'Bạn chưa hoàn thành chuyến nào. Chuyến đi xong sẽ hiện ở đây.';

    const list = $('trips-list');
    list.textContent = '';
    if (!data.items.length) {
      const empty = el('div', 'acc-empty');
      empty.appendChild(el('span', null, 'Chưa có chuyến nào. '));
      const a = el('a', null, 'Tìm tour đầu tiên');
      a.href = '/tours';
      empty.appendChild(a);
      list.appendChild(empty);
    }
    data.items.forEach((t) => list.appendChild(tripCard(t)));
    $('trips-content').hidden = false;
  }

  (async function init() {
    await requireLogin(); // chưa đăng nhập → đăng nhập rồi quay lại /lich-su-tour
    await loadTrips();
  })();
})();
