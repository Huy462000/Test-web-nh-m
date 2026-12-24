/* quen-mat-khau.js – trang /quen-mat-khau: gửi link đặt lại mật khẩu (F06).
   Server luôn trả cùng một câu, không cho biết email có tồn tại hay không. */
(function () {
  const form = document.getElementById('forgot-form');
  const feedback = document.getElementById('forgot-feedback');
  const submit = form.querySelector('[type="submit"]');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(form);
    feedback.textContent = '';

    const email = form.elements.email.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return showFieldErrors(form, { email: 'Email không hợp lệ' });
    }

    setBusy(submit, true, 'Đang gửi…');
    try {
      const data = await api('/api/auth/forgot-password', { method: 'POST', body: { email } });
      showAlert(feedback, data.message, 'success');
      form.reset();
    } catch (error) {
      showAlert(feedback, error.message);
      showFieldErrors(form, error.errors);
    }
    setBusy(submit, false);
  });
})();
