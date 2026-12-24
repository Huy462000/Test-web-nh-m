/* dang-ky.js – trang /dang-ky: tạo tài khoản khách (F05). Đăng ký xong được đăng nhập luôn. */
(function () {
  const form = document.getElementById('register-form');
  const feedback = document.getElementById('register-feedback');
  const submit = form.querySelector('[type="submit"]');

  setupPasswordToggles(form);
  redirectIfLoggedIn();

  const next = getSafeNext();
  if (next !== '/') {
    document.querySelectorAll('[data-keep-next]').forEach((a) => {
      a.href = a.getAttribute('href') + '?next=' + encodeURIComponent(next);
    });
  }

  // Kiểm tra sơ bộ cho tiện người dùng (server kiểm tra lại toàn bộ)
  function validate(data) {
    const errors = {};
    if (data.ho_ten.length < 2) errors.ho_ten = 'Vui lòng nhập họ và tên';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) errors.email = 'Email không hợp lệ';
    if (!/^0\d{9}$/.test(data.so_dien_thoai)) errors.so_dien_thoai = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
    if (!isStrongPasswordClient(data.mat_khau)) errors.mat_khau = 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số';
    if (data.nhap_lai !== data.mat_khau) errors.nhap_lai = 'Mật khẩu nhập lại chưa khớp';
    return errors;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    feedback.textContent = '';

    const data = {
      ho_ten: form.elements.ho_ten.value.trim(),
      email: form.elements.email.value.trim(),
      so_dien_thoai: form.elements.so_dien_thoai.value.replace(/[\s.]/g, ''),
      mat_khau: form.elements.mat_khau.value,
      nhap_lai: form.elements.nhap_lai.value,
    };
    const errors = validate(data);
    if (Object.keys(errors).length) return showFieldErrors(form, errors);

    setBusy(submit, true, 'Đang tạo tài khoản…');
    try {
      // Không gửi ô "nhập lại" lên server
      const { nhap_lai, ...body } = data;
      await api('/api/auth/register', { method: 'POST', body });
      showAlert(feedback, 'Tạo tài khoản thành công. Đang chuyển trang…', 'success');
      location.href = next;
    } catch (error) {
      showAlert(feedback, error.message);
      showFieldErrors(form, error.errors);
      setBusy(submit, false);
    }
  });
})();
