/* dat-lai-mat-khau.js – trang /dat-lai-mat-khau?token=...: đặt mật khẩu mới (F06).
   Link chỉ dùng được 1 lần, hết hạn sau 30 phút (server kiểm tra). */
(function () {
  const form = document.getElementById('reset-form');
  const feedback = document.getElementById('reset-feedback');
  const links = document.getElementById('reset-links');
  const linkLogin = document.getElementById('link-login');
  const linkForgot = document.getElementById('link-forgot');
  const submit = form.querySelector('[type="submit"]');

  setupPasswordToggles(form);

  // Lấy token rồi xóa khỏi thanh địa chỉ (tránh lộ khi chia sẻ màn hình / lịch sử trình duyệt)
  const token = new URLSearchParams(location.search).get('token') || '';
  history.replaceState(null, '', location.pathname);

  // Hiện link phía dưới: sau khi đổi xong → Đăng nhập; link hỏng → Gửi lại yêu cầu
  function showLinks(success) {
    form.hidden = true;
    links.hidden = false;
    linkLogin.hidden = !success;
    linkForgot.hidden = success;
  }

  if (!/^[a-f0-9]{64}$/.test(token)) {
    showAlert(feedback, 'Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.');
    showLinks(false);
    return;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    feedback.textContent = '';

    const matKhau = form.elements.mat_khau.value;
    const errors = {};
    if (!isStrongPasswordClient(matKhau)) errors.mat_khau = 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số';
    if (form.elements.nhap_lai.value !== matKhau) errors.nhap_lai = 'Mật khẩu nhập lại chưa khớp';
    if (Object.keys(errors).length) return showFieldErrors(form, errors);

    setBusy(submit, true, 'Đang lưu…');
    try {
      const data = await api('/api/auth/reset-password', { method: 'POST', body: { token, mat_khau: matKhau } });
      showAlert(feedback, data.message, 'success');
      showLinks(true);
    } catch (error) {
      showAlert(feedback, error.message);
      if (error.errors) {
        showFieldErrors(form, error.errors);
        setBusy(submit, false);
      } else {
        showLinks(false); // token sai / hết hạn / đã dùng
      }
    }
  });
})();
