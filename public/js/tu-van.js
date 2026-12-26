/* =========================================================
   tu-van.js – trang gửi yêu cầu tư vấn (/tu-van) – F07
   - Ô "Tour quan tâm" lấy từ GET /api/consultations/tours; ?tour=<slug> chọn sẵn tour.
   - Đã đăng nhập → điền sẵn họ tên, email, SĐT từ GET /api/account/profile (khách vẫn sửa được).
   - Gửi POST /api/consultations. Kiểm tra ở đây chỉ để báo lỗi sớm; server kiểm tra lại toàn bộ.
   - Dùng clearFormErrors / showFieldErrors / setBusy trong auth-common.js.
   - Dữ liệu từ API gán bằng textContent / value (không dùng innerHTML).
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('consult-form');
  const submitButton = $('consult-submit');
  const tourSelect = $('tour_slug');
  const wantedSlug = new URLSearchParams(location.search).get('tour') || '';

  // Ngày hôm nay dạng YYYY-MM-DD (giờ máy người dùng) – không cho chọn ngày đã qua
  function todayString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }
  $('ngay_du_kien').min = todayString();

  // ---------- 1. Danh sách tour cho ô chọn ----------
  async function loadTours() {
    try {
      const tours = await api('/api/consultations/tours');
      tours.forEach((t) => {
        const option = document.createElement('option');
        option.value = t.slug;
        option.textContent = t.ten_tour;
        tourSelect.appendChild(option);
      });
      // Từ trang chi tiết tour bấm "Cần tư vấn" → chọn sẵn tour đó (slug lạ thì bỏ qua)
      if (wantedSlug && tours.some((t) => t.slug === wantedSlug)) tourSelect.value = wantedSlug;
    } catch {
      // Không tải được danh sách: vẫn gửi được yêu cầu, chỉ không chọn tour
    }
  }

  // ---------- 2. Đã đăng nhập thì điền sẵn thông tin ----------
  async function prefillProfile() {
    try {
      const profile = await api('/api/account/profile');
      // Chỉ điền ô còn trống, không ghi đè thứ khách đã gõ
      if (!form.elements.ho_ten.value) form.elements.ho_ten.value = profile.ho_ten || '';
      if (!form.elements.email.value) form.elements.email.value = profile.email || '';
      if (!form.elements.so_dien_thoai.value) form.elements.so_dien_thoai.value = profile.so_dien_thoai || '';
      $('login-hint').hidden = true;
    } catch {
      // 401 = chưa đăng nhập → giữ form trống, vẫn gửi được
    }
  }

  // ---------- 3. Kiểm tra sơ bộ (giống quy tắc ở server) ----------
  function validate(data) {
    const errors = {};
    if (data.ho_ten.length < 2 || data.ho_ten.length > 100) errors.ho_ten = 'Họ tên cần từ 2 đến 100 ký tự';
    if (!/^0\d{9}$/.test(data.so_dien_thoai)) errors.so_dien_thoai = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
    if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Email không hợp lệ';
    if (data.ngay_du_kien && data.ngay_du_kien < todayString()) errors.ngay_du_kien = 'Ngày dự kiến phải từ hôm nay trở đi';
    if (!Number.isInteger(data.so_nguoi_du_kien) || data.so_nguoi_du_kien < 1 || data.so_nguoi_du_kien > 200) {
      errors.so_nguoi_du_kien = 'Số người cần từ 1 đến 200';
    }
    if (data.noi_dung.length < 10 || data.noi_dung.length > 2000) errors.noi_dung = 'Nội dung cần từ 10 đến 2.000 ký tự';
    return errors;
  }

  // ---------- 4. Gửi form ----------
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    $('form-alert').textContent = '';

    const f = form.elements;
    const data = {
      ho_ten: f.ho_ten.value.trim(),
      so_dien_thoai: f.so_dien_thoai.value.replace(/[\s.]/g, ''),
      email: f.email.value.trim(),
      tour_slug: f.tour_slug.value,
      ngay_du_kien: f.ngay_du_kien.value,
      so_nguoi_du_kien: Number(f.so_nguoi_du_kien.value),
      noi_dung: f.noi_dung.value.trim(),
      website: f.website.value, // ô bẫy chống spam – người thật để trống
    };

    const errors = validate(data);
    if (Object.keys(errors).length) {
      showFieldErrors(form, errors);
      return;
    }

    setBusy(submitButton, true, 'Đang gửi…');
    try {
      const result = await api('/api/consultations', { method: 'POST', body: data });
      // Thành công: ẩn form, hiện lời cảm ơn
      $('done-message').textContent = result.message;
      form.hidden = true;
      const done = $('consult-done');
      done.hidden = false;
      done.focus();
    } catch (error) {
      if (error.errors) showFieldErrors(form, error.errors);
      showAlert($('form-alert'), error.message);
    } finally {
      setBusy(submitButton, false);
    }
  });

  loadTours();
  prefillProfile();
})();
