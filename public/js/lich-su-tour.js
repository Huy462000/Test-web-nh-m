/* =========================================================
   lich-su-tour.js – lịch sử tour (/lich-su-tour) – F13, BR-06
   - GET /api/account/trips: các đơn "Hoàn thành" của người đang đăng nhập + tổng số chuyến.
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
    card.appendChild(body);
    return card;
  }

  (async function init() {
    await requireLogin(); // chưa đăng nhập → đăng nhập rồi quay lại /lich-su-tour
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
  })();
})();
