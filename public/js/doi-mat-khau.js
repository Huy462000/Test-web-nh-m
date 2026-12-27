/* doi-mat-khau.js – trang /doi-mat-khau?next=...: đổi MẬT KHẨU TẠM do quản trị cấp (F17).
   Server chặn mọi API quản trị/tài khoản cho tới khi đổi xong (requirePasswordChange),
   trang này chỉ hiển thị form và gọi PUT /api/account/password. */
(function () {
  const form = document.getElementById('pw-form');
  const feedback = document.getElementById('pw-feedback');
  const intro = document.getElementById('pw-intro');
  const submit = form.querySelector('[type="submit"]');

  setupPasswordToggles(form);

  // Đổi xong thì về ?next= (đường dẫn nội bộ an toàn); không có thì nhân viên về trang quản trị
  function nextUrl(user) {
    const next = getSafeNext();
    if (next !== '/') return next;
    if (user.vai_tro === 'marketing') return '/quan-tri/bai-viet';
    return user.vai_tro === 'quan_tri' || user.vai_tro === 'dieu_hanh' ? '/quan-tri/' : '/';
  }

  document.getElementById('pw-logout').addEventListener('click', async () => {
    try { await api('/api/auth/logout', { method: 'POST', body: {} }); } catch { /* bỏ qua */ }
    location.href = '/dang-nhap';
  });

  requireLogin().then((user) => {
    // Không còn mật khẩu tạm (đã đổi rồi) → không cần ở đây
    if (!user.phai_doi_mat_khau) {
      location.replace(nextUrl(user));
      return;
    }
    intro.textContent = 'Chào ' + user.ho_ten + ', bạn đang dùng mật khẩu tạm do quản trị viên cấp. '
      + 'Vui lòng đặt mật khẩu riêng trước khi tiếp tục.';
    form.hidden = false;
    form.elements.mat_khau_cu.focus();

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      clearFormErrors(form);
      feedback.textContent = '';

      const oldPw = form.elements.mat_khau_cu.value;
      const newPw = form.elements.mat_khau_moi.value;
      const errors = {};
      if (!oldPw) errors.mat_khau_cu = 'Vui lòng nhập mật khẩu tạm';
      if (!isStrongPasswordClient(newPw)) errors.mat_khau_moi = 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số';
      else if (newPw === oldPw) errors.mat_khau_moi = 'Mật khẩu mới phải khác mật khẩu tạm';
      if (form.elements.nhap_lai.value !== newPw) errors.nhap_lai = 'Mật khẩu nhập lại chưa khớp';
      if (Object.keys(errors).length) return showFieldErrors(form, errors);

      setBusy(submit, true, 'Đang lưu…');
      try {
        await api('/api/account/password', { method: 'PUT', body: { mat_khau_cu: oldPw, mat_khau_moi: newPw } });
        showAlert(feedback, 'Đã đổi mật khẩu. Đang chuyển trang…', 'success');
        form.hidden = true;
        setTimeout(() => location.replace(nextUrl(user)), 800);
      } catch (error) {
        // Server báo lỗi theo ô (mat_khau_cu sai…) – đổi tên ô mật khẩu cũ cho đúng nhãn trang này
        const fieldErrors = error.errors || {};
        if (fieldErrors.mat_khau_cu === 'Mật khẩu hiện tại không đúng') fieldErrors.mat_khau_cu = 'Mật khẩu tạm không đúng';
        showAlert(feedback, error.message === 'Mật khẩu hiện tại không đúng' ? 'Mật khẩu tạm không đúng' : error.message);
        showFieldErrors(form, fieldErrors);
        setBusy(submit, false);
      }
    });
  }).catch((error) => showAlert(feedback, error.message || 'Không tải được trang'));
})();
