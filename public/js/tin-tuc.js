/* =========================================================
   tin-tuc.js – danh sách bài viết (/tin-tuc) – F34, F04
   - GET /api/posts?page= : chỉ bài đang hiện, mới nhất trước, 6 bài/trang.
   - Mỗi thẻ dẫn sang /tin-tuc-chi-tiet?slug=...
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';
  const safeImage = (path) => (typeof path === 'string' && /^\/[\w\-./]+$/.test(path) ? path : FALLBACK_IMAGE);
  let page = Number(new URLSearchParams(location.search).get('page')) || 1;

  function postCard(p) {
    const col = el('div', 'col-12 col-md-6 col-lg-4');
    const href = '/tin-tuc-chi-tiet?slug=' + encodeURIComponent(p.slug);
    const card = el('article', 'post-card');

    const img = el('a', 'post-img');
    img.href = href;
    img.style.backgroundImage = `url("${safeImage(p.anh_dai_dien)}")`;
    img.setAttribute('aria-label', 'Ảnh bài viết: ' + p.tieu_de);
    card.appendChild(img);

    const body = el('div', 'post-body');
    body.appendChild(el('span', 'post-tag', p.chuyen_muc));
    const h2 = el('h2');
    const link = el('a', null, p.tieu_de);
    link.href = href;
    h2.appendChild(link);
    body.appendChild(h2);
    body.appendChild(el('p', 'post-date', formatDate(p.ngay_tao)));
    body.appendChild(el('p', 'post-sum', p.tom_tat));
    const more = el('a', 'post-more', 'Đọc bài →');
    more.href = href;
    more.setAttribute('aria-label', 'Đọc bài: ' + p.tieu_de);
    body.appendChild(more);
    card.appendChild(body);
    col.appendChild(card);
    return col;
  }

  async function load() {
    const list = $('posts-list');
    try {
      const data = await api('/api/posts?page=' + page);
      list.textContent = '';
      if (!data.items.length) {
        list.appendChild(el('p', 'text-secondary', 'Chưa có bài viết nào. Bạn quay lại sau nhé!'));
      }
      data.items.forEach((p) => list.appendChild(postCard(p)));
      // Phân trang (chỉ hiện khi có từ 2 trang)
      $('posts-pager').hidden = data.total_pages <= 1;
      $('posts-page').textContent = `Trang ${data.page}/${data.total_pages}`;
      $('posts-prev').disabled = data.page <= 1;
      $('posts-next').disabled = data.page >= data.total_pages;
    } catch (error) {
      showAlert($('posts-alert'), error.message);
    } finally {
      $('posts-loading').hidden = true;
    }
  }

  function go(n) {
    page = n;
    history.pushState(null, '', n > 1 ? '?page=' + n : location.pathname);
    load();
    window.scrollTo({ top: 0 });
  }
  $('posts-prev').addEventListener('click', () => go(page - 1));
  $('posts-next').addEventListener('click', () => go(page + 1));
  window.addEventListener('popstate', () => { page = Number(new URLSearchParams(location.search).get('page')) || 1; load(); });

  load();
})();
