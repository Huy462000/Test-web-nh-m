/* =========================================================
   tai-khoan.js – trang hồ sơ cá nhân (/tai-khoan) – F08
   - GET /api/account/profile để điền form; PUT /api/account/profile để lưu (email không đổi được).
   - PUT /api/account/password để đổi mật khẩu (phải nhập mật khẩu hiện tại).
   - Kiểm tra ở đây chỉ để tiện cho người dùng; server kiểm tra lại toàn bộ.
   Dùng hàm chung trong auth-common.js: setupPasswordToggles, clearFormErrors, showFieldErrors, setBusy.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const profileForm = $('profile-form');
  const passwordForm = $('password-form');

  function fillProfile(p) {
    profileForm.elements.ho_ten.value = p.ho_ten || '';
    profileForm.elements.email.value = p.email || '';
    profileForm.elements.so_dien_thoai.value = p.so_dien_thoai || '';
    profileForm.elements.lien_he_khan_cap.value = p.lien_he_khan_cap || '';
    $('hello-name').textContent = p.ho_ten || 'bạn';
  }

  // Đổi tên trên header ngay sau khi lưu (không cần tải lại trang)
  function updateHeaderName(name) {
    document.querySelectorAll('[data-account-name]').forEach((node) => { node.textContent = name; });
  }

  // ---------- Lưu hồ sơ ----------
  profileForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(profileForm);
    $('profile-feedback').textContent = '';

    const body = {
      ho_ten: profileForm.elements.ho_ten.value.trim(),
      so_dien_thoai: profileForm.elements.so_dien_thoai.value.trim(),
      lien_he_khan_cap: profileForm.elements.lien_he_khan_cap.value.trim(),
    };
    // Kiểm tra sơ bộ (giống server)
    const errors = {};
    if (body.ho_ten.length < 2) errors.ho_ten = 'Họ tên cần từ 2 đến 100 ký tự';
    if (!/^0\d{9}$/.test(body.so_dien_thoai.replace(/[\s.]/g, ''))) errors.so_dien_thoai = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
    if (Object.keys(errors).length) return showFieldErrors(profileForm, errors);

    const button = profileForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Đang lưu…');
    try {
      const profile = await api('/api/account/profile', { method: 'PUT', body });
      fillProfile(profile);
      updateHeaderName(profile.ho_ten);
      showAlert($('profile-feedback'), 'Đã lưu hồ sơ.', 'success');
    } catch (error) {
      showAlert($('profile-feedback'), error.message);
      showFieldErrors(profileForm, error.errors);
    } finally {
      setBusy(button, false);
    }
  });

  // ---------- Đổi mật khẩu ----------
  passwordForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFormErrors(passwordForm);
    $('password-feedback').textContent = '';

    const oldPw = passwordForm.elements.mat_khau_cu.value;
    const newPw = passwordForm.elements.mat_khau_moi.value;
    const again = passwordForm.elements.nhap_lai.value;
    const errors = {};
    if (!oldPw) errors.mat_khau_cu = 'Vui lòng nhập mật khẩu hiện tại';
    if (!isStrongPasswordClient(newPw)) errors.mat_khau_moi = 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số';
    else if (newPw === oldPw) errors.mat_khau_moi = 'Mật khẩu mới phải khác mật khẩu hiện tại';
    if (again !== newPw) errors.nhap_lai = 'Mật khẩu nhập lại chưa khớp';
    if (Object.keys(errors).length) return showFieldErrors(passwordForm, errors);

    const button = passwordForm.querySelector('button[type="submit"]');
    setBusy(button, true, 'Đang đổi…');
    try {
      await api('/api/account/password', { method: 'PUT', body: { mat_khau_cu: oldPw, mat_khau_moi: newPw } });
      passwordForm.reset();
      showAlert($('password-feedback'), 'Đã đổi mật khẩu. Lần đăng nhập sau hãy dùng mật khẩu mới.', 'success');
    } catch (error) {
      showAlert($('password-feedback'), error.message);
      showFieldErrors(passwordForm, error.errors);
    } finally {
      setBusy(button, false);
    }
  });

  setupPasswordToggles(passwordForm);

  // ---------- Đăng xuất (cùng API với nút Đăng xuất trên menu) ----------
  $('logout-button').addEventListener('click', async () => {
    const button = $('logout-button');
    setBusy(button, true, 'Đang đăng xuất…');
    try {
      await api('/api/auth/logout', { method: 'POST', body: {} });
      location.href = '/';
    } catch (error) {
      setBusy(button, false);
      showAlert($('page-error'), error.message);
    }
  });

  (async function init() {
    await requireLogin(); // chưa đăng nhập → /dang-nhap?next=/tai-khoan
    try {
      fillProfile(await api('/api/account/profile'));
      $('page-content').hidden = false;
    } catch (error) {
      showAlert($('page-error'), error.message);
    } finally {
      $('page-loading').hidden = true;
    }
  })();
})();
