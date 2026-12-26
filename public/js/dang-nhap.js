/* dang-nhap.js – trang /dang-nhap: đăng nhập bằng email hoặc số điện thoại (F06) */
(function () {
  const form = document.getElementById('login-form');
  const feedback = document.getElementById('login-feedback');
  const submit = form.querySelector('[type="submit"]');

  setupPasswordToggles(form);
  redirectIfLoggedIn();

  // Giữ ?next= khi bấm sang tab Đăng ký
  const next = getSafeNext();
  if (next !== '/') {
    document.querySelectorAll('[data-keep-next]').forEach((a) => {
      a.href = a.getAttribute('href') + '?next=' + encodeURIComponent(next);
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    feedback.textContent = '';

    const taiKhoan = form.elements.tai_khoan.value.trim();
    const matKhau = form.elements.mat_khau.value;
    const errors = {};
    if (!taiKhoan) errors.tai_khoan = 'Vui lòng nhập email hoặc số điện thoại';
    if (!matKhau) errors.mat_khau = 'Vui lòng nhập mật khẩu';
    if (Object.keys(errors).length) return showFieldErrors(form, errors);

    setBusy(submit, true, 'Đang đăng nhập…');
    try {
      const user = await api('/api/auth/login', { method: 'POST', body: { tai_khoan: taiKhoan, mat_khau: matKhau } });
      showAlert(feedback, 'Đăng nhập thành công. Đang chuyển trang…', 'success');
      // Tài khoản nhân viên mới dùng mật khẩu tạm (F17) → đổi mật khẩu trước rồi mới tới trang cần đến
      if (redirectIfMustChangePassword(user, getSafeNext())) return;
      location.href = getSafeNext();
    } catch (error) {
      // Sai mật khẩu, bị khóa 15 phút… – hiện đúng câu tiếng Việt server trả về
      showAlert(feedback, error.message);
      showFieldErrors(form, error.errors);
      form.elements.mat_khau.value = '';
      setBusy(submit, false);
    }
  });
})();
