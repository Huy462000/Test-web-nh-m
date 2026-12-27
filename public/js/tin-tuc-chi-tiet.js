/* =========================================================
   tin-tuc-chi-tiet.js – đọc 1 bài viết (/tin-tuc-chi-tiet?slug=...) – F34
   - GET /api/posts/:slug → bài đang hiện + vài bài khác (bai_khac).
   - Nội dung dựng bằng renderPostContent() (post-content.js), không dùng innerHTML.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';
  const safeImage = (path) => (typeof path === 'string' && /^\/[\w\-./]+$/.test(path) ? path : FALLBACK_IMAGE);

  function showError(title, message) {
    $('post-loading').hidden = true;
    $('post-error').hidden = false;
    $('post-error-title').textContent = title;
    $('post-error-message').textContent = message;
  }

  function relatedCard(p) {
    const col = el('div', 'col-12 col-md-4');
    const href = '/tin-tuc-chi-tiet?slug=' + encodeURIComponent(p.slug);
    const card = el('article', 'post-card');
    const img = el('a', 'post-img');
    img.href = href;
    img.style.backgroundImage = `url("${safeImage(p.anh_dai_dien)}")`;
    img.setAttribute('aria-label', 'Ảnh bài viết: ' + p.tieu_de);
    const body = el('div', 'post-body');
    body.appendChild(el('span', 'post-tag', p.chuyen_muc));
    const h3 = el('h2');
    const link = el('a', null, p.tieu_de);
    link.href = href;
    h3.appendChild(link);
    body.appendChild(h3);
    body.appendChild(el('p', 'post-sum', p.tom_tat));
    card.append(img, body);
    col.appendChild(card);
    return col;
  }

  (async function init() {
    const slug = new URLSearchParams(location.search).get('slug');
    if (!slug) {
      showError('Không tìm thấy bài viết', 'Đường dẫn thiếu mã bài viết. Hãy chọn bài từ trang Tin tức.');
      return;
    }
    let post;
    try {
      post = await api('/api/posts/' + encodeURIComponent(slug));
    } catch (error) {
      if (error.status === 404) showError('Không tìm thấy bài viết', 'Bài viết có thể đã được gỡ hoặc đường dẫn không đúng.');
      else showError('Không tải được bài viết', error.message);
      return;
    }
    document.title = post.tieu_de + ' | Trekaholic';
    $('post-hero').style.backgroundImage = `linear-gradient(90deg,rgba(0,0,0,.62),rgba(0,0,0,.2)),url("${safeImage(post.anh_dai_dien)}")`;
    $('post-bc').textContent = post.tieu_de;
    $('post-tag').textContent = post.chuyen_muc;
    $('post-title').textContent = post.tieu_de;
    $('post-meta').textContent = 'Trekaholic · ' + formatDate(post.ngay_tao);
    $('post-lead').textContent = post.tom_tat;

    // Đoạn đầu nội dung thường trùng tóm tắt → bỏ đi cho khỏi lặp
    let text = post.noi_dung;
    if (text.startsWith(post.tom_tat)) text = text.slice(post.tom_tat.length);
    renderPostContent($('post-text'), text);

    const related = $('post-related');
    post.bai_khac.forEach((p) => related.appendChild(relatedCard(p)));
    $('post-related-box').hidden = !post.bai_khac.length;

    $('post-loading').hidden = true;
    $('post-content').hidden = false;
  })();
})();
