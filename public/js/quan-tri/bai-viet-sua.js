/* =========================================================
   quan-tri/bai-viet-sua.js – viết / sửa bài (/quan-tri/bai-viet-sua[?id=]) – F34
   - GET  /api/admin/posts/:id             (sửa)
   - POST /api/admin/posts                 (thêm – bài ở trạng thái ẩn) → chuyển sang ?id=
   - PUT  /api/admin/posts/:id
   - PATCH /api/admin/posts/:id/status     (đăng / ẩn)
   - POST /api/admin/posts/:id/image       (ảnh đại diện, multipart) – chỉ khi bài đã có id
   Xem trước nội dung bằng renderPostContent() (post-content.js) – giống trang khách.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const form = $('post-form');
  const FIELDS = ['tieu_de', 'chuyen_muc', 'slug', 'tom_tat', 'noi_dung'];
  let postId = Number(new URLSearchParams(location.search).get('id')) || null;
  let post = null;

  function renderPreview() {
    const box = $('preview');
    const text = $('p-noi_dung').value;
    if (!text.trim()) {
      box.textContent = '';
      box.appendChild(el('p', 'ad-muted', 'Nội dung sẽ hiện ở đây khi bạn gõ.'));
      return;
    }
    renderPostContent(box, text);
  }

  function fill(p) {
    post = p;
    $('page-title').textContent = 'Sửa bài viết';
    document.title = 'Sửa: ' + p.tieu_de + ' | Quản trị Trekaholic';
    FIELDS.forEach((f) => { $('p-' + f).value = p[f] || ''; });
    renderPreview();

    const view = $('view-link');
    view.href = '/tin-tuc-chi-tiet?slug=' + encodeURIComponent(p.slug);
    view.hidden = p.trang_thai !== 'hien'; // bài ẩn thì trang khách báo không tìm thấy
    const btn = $('status-button');
    btn.hidden = false;
    btn.textContent = p.trang_thai === 'hien' ? 'Ẩn bài' : 'Đăng bài (hiện)';
    btn.className = 'btn ' + (p.trang_thai === 'hien' ? 'btn-outline-danger' : 'btn-success');

    $('image-file').disabled = false;
    $('image-note').textContent = p.trang_thai === 'hien' ? 'Bài đang hiện trên trang Tin tức.' : 'Bài đang ẩn (nháp) – khách chưa thấy.';
    const img = $('post-image');
    if (p.anh_dai_dien) { img.src = p.anh_dai_dien; img.hidden = false; } else { img.hidden = true; }
  }

  async function load() {
    if (!postId) return;
    try {
      fill(await api('/api/admin/posts/' + encodeURIComponent(postId)));
    } catch (err) {
      Admin.notify(err.message, 'danger');
      $('save-button').disabled = true;
    }
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    Admin.showFieldErrors(form, null);
    $('post-form-alert').textContent = '';
    const body = {};
    FIELDS.forEach((f) => { body[f] = $('p-' + f).value; });
    const btn = $('save-button');
    btn.disabled = true;
    try {
      if (postId) {
        fill(await api('/api/admin/posts/' + encodeURIComponent(postId), { method: 'PUT', body }));
        Admin.notify('Đã lưu bài viết.');
      } else {
        const saved = await api('/api/admin/posts', { method: 'POST', body });
        // Có id rồi → mở trang sửa để tải ảnh và đăng bài
        location.href = '/quan-tri/bai-viet-sua?id=' + encodeURIComponent(saved.id) + '&moi=1';
      }
    } catch (err) {
      Admin.showFieldErrors(form, err.errors, 'p-');
      showAlert($('post-form-alert'), err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('status-button').addEventListener('click', async () => {
    if (!post) return;
    const to = post.trang_thai === 'hien' ? 'an' : 'hien';
    const msg = to === 'hien' ? 'Đăng bài này lên trang Tin tức? (Nhớ lưu các thay đổi trước.)' : 'Ẩn bài này khỏi trang Tin tức?';
    if (!(await Admin.confirm(msg, to === 'hien' ? 'Đăng bài' : 'Ẩn bài', to === 'an'))) return;
    try {
      fill(await api(`/api/admin/posts/${encodeURIComponent(postId)}/status`, { method: 'PATCH', body: { trang_thai: to } }));
      Admin.notify(to === 'hien' ? 'Đã đăng bài viết.' : 'Đã ẩn bài viết.');
    } catch (err) {
      Admin.notify(err.message, 'danger');
    }
  });

  $('image-file').addEventListener('change', async (e) => {
    const input = e.target;
    input.disabled = true;
    try {
      await Admin.upload(`/api/admin/posts/${encodeURIComponent(postId)}/image`, input.files[0]);
      Admin.notify('Đã đổi ảnh đại diện.');
      await load();
    } catch (err) {
      Admin.notify(err.message, 'danger');
    } finally {
      input.disabled = false;
      input.value = '';
    }
  });

  $('p-noi_dung').addEventListener('input', renderPreview);

  Admin.ready.then(async () => {
    await load();
    if (new URLSearchParams(location.search).get('moi')) {
      Admin.notify('Đã tạo bài ở trạng thái ẩn. Tải ảnh đại diện rồi bấm "Đăng bài" khi sẵn sàng.');
    }
  });
})();
