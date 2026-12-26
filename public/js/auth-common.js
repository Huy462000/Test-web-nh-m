/* =========================================================
   auth-common.js – hàm dùng chung cho 4 trang tài khoản
   (dang-nhap, dang-ky, quen-mat-khau, dat-lai-mat-khau). Chỉ để HIỂN THỊ;
   mọi kiểm tra thật do API làm lại ở server.
   ========================================================= */

/**
 * Đường dẫn chuyển về sau đăng nhập (BR-09): lấy ?next= trên URL,
 * chỉ nhận đường dẫn nội bộ bắt đầu bằng "/" (không "//", không "/\"); sai thì về trang chủ.
 */
function getSafeNext() {
  const next = new URLSearchParams(location.search).get('next') || '';
  const ok = next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') && !/[\r\n]/.test(next);
  return ok ? next : '/';
}

/** Nút "Hiện/Ẩn" cho mọi ô mật khẩu có [data-pw-toggle]. */
function setupPasswordToggles(root = document) {
  root.querySelectorAll('[data-pw-toggle]').forEach((button) => {
    const input = button.parentElement.querySelector('input');
    button.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.textContent = show ? 'Ẩn' : 'Hiện';
      button.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
    });
  });
}

/** Xóa hết lỗi cũ trên form. */
function clearFormErrors(form) {
  form.querySelectorAll('.is-invalid').forEach((input) => {
    input.classList.remove('is-invalid');
    input.removeAttribute('aria-invalid');
  });
  form.querySelectorAll('.field-error').forEach((box) => { box.textContent = ''; });
}

/**
 * Hiện lỗi từng ô. errors = { ten_o: 'câu báo lỗi' } (tên ô = name của input).
 * Câu lỗi gán bằng textContent (không dùng innerHTML).
 */
function showFieldErrors(form, errors) {
  if (!errors) return;
  Object.keys(errors).forEach((name) => {
    const input = form.elements[name];
    const box = form.querySelector(`[data-error-for="${name}"]`);
    if (input) {
      input.classList.add('is-invalid');
      input.setAttribute('aria-invalid', 'true');
    }
    if (box) box.textContent = errors[name];
  });
  // Đưa con trỏ tới ô lỗi đầu tiên
  const first = form.querySelector('.is-invalid');
  if (first) first.focus();
}

/** Khóa/mở nút gửi trong lúc chờ API (tránh bấm 2 lần). */
function setBusy(button, busy, busyText) {
  if (!button.dataset.label) button.dataset.label = button.textContent;
  button.disabled = busy;
  button.textContent = busy ? busyText : button.dataset.label;
}

/** Kiểm tra mật khẩu sơ bộ giống server: ≥ 8 ký tự, có chữ và số. */
function isStrongPasswordClient(value) {
  return value.length >= 8 && /\p{L}/u.test(value) && /\d/.test(value);
}

/** Đã đăng nhập rồi thì không cần ở trang đăng nhập/đăng ký: chuyển đi luôn. */
function redirectIfLoggedIn() {
  api('/api/auth/me').then((user) => {
    if (redirectIfMustChangePassword(user, getSafeNext())) return; // còn mật khẩu tạm (F17)
    location.replace(getSafeNext());
  }).catch(() => {});
}
