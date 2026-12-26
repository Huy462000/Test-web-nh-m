/* =========================================================
   don-hang.js – danh sách đơn của khách (/don-hang?trang_thai=&page=) – F13
   - GET /api/account/orders: server chỉ trả đơn của người đang đăng nhập, 10 đơn/trang.
   - Đơn chờ thanh toán còn hạn (con_han do server tính) có nút "Tiếp tục thanh toán".
   - Mọi dữ liệu từ API gán bằng textContent / el() – không dùng innerHTML.
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const FALLBACK_IMAGE = '/images/tours/trekking.svg';
  // Chỉ nhận đường dẫn ảnh nội bộ (giống gio-hang.js)
  const safeImage = (path) => (typeof path === 'string' && /^\/[\w\-./]+$/.test(path) ? path : FALLBACK_IMAGE);

  // Chip lọc: '' = tất cả; còn lại là trạng thái đơn
  const FILTERS = [
    ['', 'Tất cả'],
    ['cho_thanh_toan', LABELS.trang_thai_don.cho_thanh_toan],
    ['da_xac_nhan', LABELS.trang_thai_don.da_xac_nhan],
    ['hoan_thanh', LABELS.trang_thai_don.hoan_thanh],
    ['yeu_cau_huy_doi', LABELS.trang_thai_don.yeu_cau_huy_doi],
    ['can_hoan_tien', LABELS.trang_thai_don.can_hoan_tien],
    ['da_hoan_tien', LABELS.trang_thai_don.da_hoan_tien],
    ['het_han', LABELS.trang_thai_don.het_han],
    ['da_huy', LABELS.trang_thai_don.da_huy],
  ];

  const params = new URLSearchParams(location.search);
  const state = {
    trangThai: FILTERS.some(([v]) => v && v === params.get('trang_thai')) ? params.get('trang_thai') : '',
    page: Math.max(1, parseInt(params.get('page'), 10) || 1),
  };

  // Ghi bộ lọc lên URL để bấm F5 / quay lại vẫn đúng trang đang xem
  function syncUrl() {
    const q = new URLSearchParams();
    if (state.trangThai) q.set('trang_thai', state.trangThai);
    if (state.page > 1) q.set('page', String(state.page));
    const qs = q.toString();
    history.replaceState(null, '', '/don-hang' + (qs ? '?' + qs : ''));
  }

  function renderFilters() {
    const box = $('status-filters');
    box.textContent = '';
    FILTERS.forEach(([value, text]) => {
      const chip = el('button', 'acc-chip' + (value === state.trangThai ? ' is-active' : ''), text);
      chip.type = 'button';
      chip.setAttribute('aria-pressed', String(value === state.trangThai));
      chip.addEventListener('click', () => {
        if (value === state.trangThai) return;
        state.trangThai = value;
        state.page = 1;
        renderFilters();
        load();
      });
      box.appendChild(chip);
    });
  }

  function statusBadge(trangThai) {
    return el('span', 'acc-status is-' + trangThai, LABELS.trang_thai_don[trangThai] || trangThai);
  }

  function orderCard(o) {
    const card = el('article', 'acc-order');
    const detailHref = '/don-hang-chi-tiet?ma_don=' + encodeURIComponent(o.ma_don);

    const img = el('img', 'acc-thumb');
    img.src = safeImage(o.anh_dai_dien);
    img.alt = '';
    img.loading = 'lazy';
    card.appendChild(img);

    const body = el('div', 'acc-order-body');
    const top = el('div', 'acc-order-top');
    top.append(el('strong', null, o.ma_don), statusBadge(o.trang_thai));
    body.appendChild(top);

    const h3 = el('h3');
    const link = el('a', null, o.ten_tour);
    link.href = detailHref;
    h3.appendChild(link);
    body.appendChild(h3);
    body.appendChild(el('p', 'acc-meta',
      `Khởi hành ${formatDate(o.ngay_di)} – ${formatDate(o.ngay_ve)} · ${o.so_nguoi} người · đặt lúc ${formatDateTime(o.ngay_tao)}`));

    const foot = el('div', 'acc-order-foot');
    foot.appendChild(el('b', null, formatVND(o.tong_tien)));
    const actions = el('div', 'acc-actions');
    if (o.con_han) {
      const go = el('a', 'acc-btn', 'Tiếp tục thanh toán');
      go.href = '/xac-nhan-don?ma_don=' + encodeURIComponent(o.ma_don);
      actions.appendChild(go);
    }
    const view = el('a', 'acc-btn acc-btn-outline', 'Xem chi tiết');
    view.href = detailHref;
    actions.appendChild(view);
    foot.appendChild(actions);
    body.appendChild(foot);

    card.appendChild(body);
    return card;
  }

  function renderEmpty() {
    const box = el('div', 'acc-empty');
    if (state.trangThai) {
      box.appendChild(el('span', null, 'Không có đơn nào ở trạng thái này. '));
      const all = el('a', null, 'Xem tất cả đơn');
      all.href = '/don-hang';
      box.appendChild(all);
    } else {
      box.appendChild(el('span', null, 'Bạn chưa có đơn đặt tour nào. '));
      const tours = el('a', null, 'Chọn tour đầu tiên');
      tours.href = '/tours';
      box.appendChild(tours);
    }
    return box;
  }

  async function load() {
    syncUrl();
    const list = $('orders-list');
    $('orders-alert').textContent = '';
    $('orders-loading').hidden = false;
    const q = new URLSearchParams({ page: String(state.page) });
    if (state.trangThai) q.set('trang_thai', state.trangThai);

    let data;
    try {
      data = await api('/api/account/orders?' + q.toString());
    } catch (error) {
      list.textContent = '';
      $('orders-pager').hidden = true;
      showAlert($('orders-alert'), error.message);
      return;
    } finally {
      $('orders-loading').hidden = true;
    }

    state.page = data.page; // server có thể kéo về trang cuối nếu số trang vượt quá
    syncUrl();
    list.textContent = '';
    if (!data.items.length) list.appendChild(renderEmpty());
    data.items.forEach((o) => list.appendChild(orderCard(o)));

    $('orders-pager').hidden = data.total_pages <= 1;
    $('page-info').textContent = `Trang ${data.page}/${data.total_pages} · ${data.total} đơn`;
    $('page-prev').disabled = data.page <= 1;
    $('page-next').disabled = data.page >= data.total_pages;
  }

  $('page-prev').addEventListener('click', () => { state.page -= 1; load(); window.scrollTo(0, 0); });
  $('page-next').addEventListener('click', () => { state.page += 1; load(); window.scrollTo(0, 0); });

  (async function init() {
    await requireLogin(); // chưa đăng nhập → đăng nhập rồi quay lại /don-hang
    renderFilters();
    load();
  })();
})();
