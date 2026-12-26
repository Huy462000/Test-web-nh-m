/* =========================================================
   dat-tour.js – nhập thông tin người đi và xác nhận đặt tour (/dat-tour) – F10, F11, F40
   - Bắt buộc đăng nhập: requireLogin() tự chuyển sang /dang-nhap?next=/dat-tour rồi quay lại.
   - Đợt, số người, trang bị, giá đều lấy từ giỏ ở server; trang chỉ gửi người đi + đồng ý miễn trừ.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const FIELDS = [
    // [tên cột, nhãn, kiểu input, bắt buộc, thuộc tính thêm]
    ['ho_ten', 'Họ và tên', 'text', true, { maxlength: 100, autocomplete: 'name' }],
    ['nam_sinh', 'Năm sinh', 'number', true, { min: 1930, max: new Date().getFullYear(), inputmode: 'numeric' }],
    ['so_dien_thoai', 'Số điện thoại (không bắt buộc)', 'tel', false, { maxlength: 15, inputmode: 'tel', autocomplete: 'tel' }],
    ['lien_he_khan_cap', 'Liên hệ khẩn cấp (không bắt buộc)', 'text', false, { maxlength: 150, placeholder: 'Họ tên + SĐT người thân' }],
  ];

  let cart = null;

  // ---------- Tóm tắt giỏ (số liệu từ server) ----------
  function renderSummary() {
    $('sum-tour').textContent = cart.tour.ten_tour;
    $('sum-info').textContent = `${formatDate(cart.dot.ngay_di)} – ${formatDate(cart.dot.ngay_ve)} · `
      + (cart.hang_ve === 'tu_tuc' ? 'Tự túc di chuyển' : 'Trọn gói') + ` · ${cart.so_nguoi} người`;
    $('sum-ticket-text').textContent = `${formatVND(cart.don_gia_ve)} × ${cart.so_nguoi} người`;
    $('sum-ticket').textContent = formatVND(cart.tien_ve);

    const gearBox = $('sum-gear-list');
    gearBox.textContent = '';
    cart.trang_bi.forEach((g) => {
      const row = el('div', 'bk-row');
      row.append(el('span', null, `${g.ten} × ${g.so_luong}`), el('span', null, formatVND(g.thanh_tien)));
      gearBox.appendChild(row);
    });

    $('sum-discount-row').hidden = !cart.giam_gia;
    $('sum-discount-text').textContent = `Ưu đãi khách cũ (${cart.phan_tram_uu_dai}% tiền vé)`;
    $('sum-discount').textContent = '−' + formatVND(cart.giam_gia);
    $('sum-total').textContent = formatVND(cart.tong_tien);
    $('agree-level').textContent = LABELS.cap_do[cart.tour.cap_do] || cart.tour.cap_do;
  }

  // ---------- Mỗi người đi một khối ----------
  function renderTravelers(user) {
    const list = $('traveler-list');
    list.textContent = '';
    for (let i = 0; i < cart.so_nguoi; i++) {
      const card = el('section', 'bk-card bk-traveler');
      card.appendChild(el('h2', 'bk-sub', i === 0 ? 'Người đi 1 (người đặt)' : `Người đi ${i + 1}`));
      const grid = el('div', 'row g-3');
      FIELDS.forEach(([name, label, type, required, attrs]) => {
        const col = el('div', 'col-12 col-md-6');
        const lab = el('label', 'bk-input');
        lab.appendChild(document.createTextNode(label));
        const input = el('input');
        input.type = type;
        input.name = `nguoi_di.${i}.${name}`;
        if (required) input.required = true;
        Object.entries(attrs).forEach(([k, v]) => input.setAttribute(k, String(v)));
        if (i === 0 && name === 'ho_ten' && user) input.value = user.ho_ten; // điền sẵn tên tài khoản
        lab.appendChild(input);
        col.append(lab, el('div', 'field-error', ''));
        col.lastChild.dataset.errorFor = input.name;
        grid.appendChild(col);
      });
      card.appendChild(grid);
      list.appendChild(card);
    }
  }

  // ---------- Lỗi từng ô ----------
  function clearErrors() {
    document.querySelectorAll('[data-error-for]').forEach((e) => { e.textContent = ''; });
    document.querySelectorAll('.is-invalid').forEach((e) => e.classList.remove('is-invalid'));
    $('form-alert').textContent = '';
  }
  function showErrors(errors) {
    let first = null;
    Object.entries(errors).forEach(([field, message]) => {
      const box = document.querySelector(`[data-error-for="${CSS.escape(field)}"]`);
      if (box) box.textContent = message;
      const input = document.querySelector(`[name="${CSS.escape(field)}"]`);
      if (input) {
        input.classList.add('is-invalid');
        if (!first) first = input;
      }
    });
    if (first) first.focus();
  }

  // Kiểm tra sơ bộ ở trình duyệt cho tiện (server vẫn kiểm tra lại)
  function quickCheck(travelers) {
    const errors = {};
    const year = new Date().getFullYear();
    travelers.forEach((t, i) => {
      if (t.ho_ten.trim().length < 2) errors[`nguoi_di.${i}.ho_ten`] = 'Vui lòng nhập họ tên';
      const y = Number(t.nam_sinh);
      if (!Number.isInteger(y) || y < 1930 || y > year) errors[`nguoi_di.${i}.nam_sinh`] = `Năm sinh từ 1930 đến ${year}`;
      if (t.so_dien_thoai && !/^0\d{9}$/.test(t.so_dien_thoai.replace(/[\s.]/g, ''))) {
        errors[`nguoi_di.${i}.so_dien_thoai`] = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
      }
    });
    return errors;
  }

  function collectTravelers() {
    const value = (i, name) => document.querySelector(`[name="nguoi_di.${i}.${name}"]`).value;
    return Array.from({ length: cart.so_nguoi }, (_, i) => ({
      ho_ten: value(i, 'ho_ten'),
      nam_sinh: value(i, 'nam_sinh'),
      so_dien_thoai: value(i, 'so_dien_thoai'),
      lien_he_khan_cap: value(i, 'lien_he_khan_cap'),
    }));
  }

  async function onSubmit(e) {
    e.preventDefault();
    clearErrors();
    const travelers = collectTravelers();
    const errors = quickCheck(travelers);
    if (Object.keys(errors).length) return showErrors(errors);

    const button = $('submit-button');
    button.disabled = true;
    button.textContent = 'Đang giữ chỗ…';
    try {
      const result = await api('/api/bookings', {
        method: 'POST',
        body: { nguoi_di: travelers, dong_y_mien_tru: $('agree').checked },
      });
      if (window.setCartCount) window.setCartCount(0);
      location.href = '/xac-nhan-don?ma_don=' + encodeURIComponent(result.ma_don);
    } catch (error) {
      if (error.status === 401) return requireLogin(); // phiên hết hạn → đăng nhập lại
      showAlert($('form-alert'), error.message);
      if (error.errors) showErrors(error.errors);
      $('form-alert').scrollIntoView({ behavior: 'smooth', block: 'center' });
      button.disabled = !$('agree').checked;
      button.textContent = 'Xác nhận đặt tour';
    }
  }

  // ---------- Khởi động ----------
  (async function init() {
    const user = await requireLogin(); // chưa đăng nhập → chuyển đi, quay lại đây sau khi đăng nhập
    try {
      cart = await api('/api/cart');
    } catch (error) {
      $('page-loading').textContent = error.message;
      return;
    }
    if (!cart) {
      location.replace('/gio-hang');
      return;
    }
    renderSummary();
    renderTravelers(user);
    $('page-loading').hidden = true;
    $('booking-form').hidden = false;

    if (cart.canh_bao) {
      // Đợt đã đóng / không đủ chỗ → quay lại giỏ để chọn lại
      showAlert($('form-alert'), cart.canh_bao, 'warning');
      $('agree').disabled = true;
      return;
    }
    // F11: chưa tick đồng ý thì không bấm được nút
    $('agree').addEventListener('change', () => { $('submit-button').disabled = !$('agree').checked; });
    $('booking-form').addEventListener('submit', onSubmit);
  })();
})();
