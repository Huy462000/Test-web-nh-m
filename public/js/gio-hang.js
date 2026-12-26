/* =========================================================
   gio-hang.js – trang giỏ hàng (/gio-hang) – F39, BR-08
   - Giỏ chỉ có 1 tour. Mọi số tiền lấy từ API (GET/PUT /api/cart), trang chỉ hiển thị.
   - Đổi hạng vé / số người / trang bị → gửi PUT /api/cart ngay, server kiểm tra rồi trả giỏ mới.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';
  const safeImage = (path) => (typeof path === 'string' && /^\/[\w\-./]+$/.test(path) ? path : FALLBACK_IMAGE);

  let cart = null;     // dữ liệu giỏ từ API
  let busy = false;    // đang gửi PUT → khóa các nút

  function showEmpty() {
    $('cart-loading').hidden = true;
    $('cart-content').hidden = true;
    $('cart-empty').hidden = false;
    if (window.setCartCount) window.setCartCount(0);
  }

  function setBusy(value) {
    busy = value;
    document.querySelectorAll('#cart-content button, #cart-content select').forEach((b) => { b.disabled = value; });
    if (!value && cart) render(); // bật lại nút theo giới hạn
  }

  // Số lượng trang bị đang chọn trong giỏ
  const gearQtyOf = (id) => {
    const item = cart.trang_bi.find((g) => g.trang_bi_id === id);
    return item ? item.so_luong : 0;
  };

  // Gửi lựa chọn mới lên server; lỗi thì hiện thông báo và giữ giỏ cũ
  async function save(changes) {
    if (busy) return;
    const next = {
      lich_khoi_hanh_id: cart.lich_khoi_hanh_id,
      hang_ve: cart.hang_ve,
      so_nguoi: cart.so_nguoi,
      trang_bi: cart.trang_bi.map((g) => ({ trang_bi_id: g.trang_bi_id, so_luong: g.so_luong })),
      ...changes,
    };
    // Bớt người thì số lượng trang bị không được vượt số người (server cũng kiểm tra)
    next.trang_bi = next.trang_bi
      .map((g) => ({ ...g, so_luong: Math.min(g.so_luong, next.so_nguoi) }))
      .filter((g) => g.so_luong > 0);

    $('cart-alert').textContent = '';
    setBusy(true);
    try {
      cart = await api('/api/cart', { method: 'PUT', body: next });
    } catch (error) {
      showAlert($('cart-alert'), error.message);
    }
    setBusy(false);
  }

  function setGear(id, qty) {
    const list = cart.trang_bi.filter((g) => g.trang_bi_id !== id).map((g) => ({ trang_bi_id: g.trang_bi_id, so_luong: g.so_luong }));
    if (qty > 0) list.push({ trang_bi_id: id, so_luong: qty });
    save({ trang_bi: list });
  }

  // Ô − số + dùng chung
  function qtyControl(value, min, max, label, onChange) {
    const box = el('div', 'bk-qty bk-qty-sm');
    const minus = el('button', null, '−');
    const plus = el('button', null, '+');
    minus.type = plus.type = 'button';
    minus.setAttribute('aria-label', 'Bớt 1 ' + label);
    plus.setAttribute('aria-label', 'Thêm 1 ' + label);
    minus.disabled = busy || value <= min;
    plus.disabled = busy || value >= max;
    minus.addEventListener('click', () => onChange(value - 1));
    plus.addEventListener('click', () => onChange(value + 1));
    box.append(minus, el('b', null, String(value)), plus);
    return box;
  }

  function render() {
    const { tour, dot } = cart;
    $('cart-img').src = safeImage(tour.anh_dai_dien);
    $('cart-img').alt = tour.ten_tour;
    $('cart-tour-link').textContent = tour.ten_tour;
    $('cart-tour-link').href = '/tour-chi-tiet?slug=' + encodeURIComponent(tour.slug);
    $('cart-tour-meta').textContent = `${tour.tinh} · ${tour.thoi_luong} · Cấp độ ${LABELS.cap_do[tour.cap_do] || tour.cap_do}`;
    $('cart-dates').textContent = `Khởi hành ${formatDate(dot.ngay_di)} – về ${formatDate(dot.ngay_ve)}`;
    $('cart-seats').textContent = dot.so_cho_trong > 0 ? `Đợt này còn ${dot.so_cho_trong} chỗ` : 'Đợt này đã hết chỗ';

    $('cart-class').value = cart.hang_ve;

    // Số người: 1 … số chỗ trống của đợt (F09)
    const maxGuests = Math.max(1, dot.so_cho_trong);
    $('guests-value').textContent = String(cart.so_nguoi);
    $('guests-minus').disabled = busy || cart.so_nguoi <= 1;
    $('guests-plus').disabled = busy || cart.so_nguoi >= maxGuests;

    // Trang bị
    const gearBox = $('cart-gear');
    gearBox.textContent = '';
    cart.trang_bi_co_the_thue.forEach((g) => {
      const qty = gearQtyOf(g.id);
      const row = el('div', 'bk-gear-row' + (qty > 0 ? ' is-on' : ''));
      const info = el('div', 'bk-gear-info');
      info.appendChild(el('b', null, g.ten));
      info.appendChild(el('small', null, formatVND(g.gia_thue) + (g.mo_ta ? ' · ' + g.mo_ta : '')));
      row.append(info, qtyControl(qty, 0, cart.so_nguoi, g.ten, (n) => setGear(g.id, n)));
      gearBox.appendChild(row);
    });

    // Tóm tắt giá (từ server)
    $('sum-ticket-text').textContent = `${formatVND(cart.don_gia_ve)} × ${cart.so_nguoi} người`;
    $('sum-ticket').textContent = formatVND(cart.tien_ve);
    $('sum-gear').textContent = formatVND(cart.tien_thue);
    $('sum-discount-row').hidden = !cart.giam_gia;
    $('sum-discount-text').textContent = `Ưu đãi khách cũ (${cart.phan_tram_uu_dai}% tiền vé)`;
    $('sum-discount').textContent = '−' + formatVND(cart.giam_gia);
    $('sum-total').textContent = formatVND(cart.tong_tien);

    // Cảnh báo từ server (đợt đã đóng, không đủ chỗ…) → không cho đi tiếp
    const next = $('cart-next');
    if (cart.canh_bao) {
      showAlert($('cart-alert'), cart.canh_bao, 'warning');
      next.classList.add('is-disabled');
      next.setAttribute('aria-disabled', 'true');
    } else {
      next.classList.remove('is-disabled');
      next.removeAttribute('aria-disabled');
    }
  }

  // ---------- Sự kiện ----------
  $('cart-class').addEventListener('change', (e) => save({ hang_ve: e.target.value }));
  $('guests-minus').addEventListener('click', () => save({ so_nguoi: cart.so_nguoi - 1 }));
  $('guests-plus').addEventListener('click', () => save({ so_nguoi: cart.so_nguoi + 1 }));
  $('cart-remove').addEventListener('click', async () => {
    if (!window.confirm('Xóa tour này khỏi giỏ hàng?')) return;
    try {
      await api('/api/cart', { method: 'DELETE', body: {} });
      cart = null;
      showEmpty();
    } catch (error) {
      showAlert($('cart-alert'), error.message);
    }
  });
  // Có cảnh báo thì không cho sang bước nhập người đi
  $('cart-next').addEventListener('click', (e) => {
    if (!cart || !cart.dat_duoc || busy) e.preventDefault();
  });

  // ---------- Khởi động ----------
  (async function init() {
    try {
      cart = await api('/api/cart');
    } catch (error) {
      $('cart-loading').hidden = true;
      showAlert($('cart-alert'), error.message);
      return;
    }
    if (!cart) return showEmpty();
    $('cart-loading').hidden = true;
    $('cart-content').hidden = false;
    render();
    // Chưa đăng nhập → nhắc trước (trang /dat-tour sẽ chuyển sang đăng nhập rồi quay lại)
    api('/api/auth/me').catch((err) => { if (err.status === 401) $('login-hint').hidden = false; });
  })();
})();
