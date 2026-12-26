/* =========================================================
   quan-tri/thong-ke.js – thống kê (/quan-tri/thong-ke?nam=2026) – F25 – CHỈ Quản trị
   - GET /api/admin/reports/summary?nam=
   - Biểu đồ = bảng + thanh ngang CSS (.ad-bar), không dùng thư viện (nhóm chốt 2026-12-26).
   ========================================================= */
(function () {
  const $ = (id) => document.getElementById(id);
  const yearSelect = $('f-nam');

  // Ô có thanh ngang: độ dài = value / max
  function barCell(value, max, cls = '') {
    const td = el('td', 'ad-bar-cell');
    const bar = el('div', 'ad-bar ' + cls);
    const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
    bar.setAttribute('role', 'img');
    bar.setAttribute('aria-label', `${Math.round(pct)}%`);
    const fill = el('span');
    fill.style.width = pct + '%';
    bar.appendChild(fill);
    td.appendChild(bar);
    return td;
  }

  function card(label, value, sub) {
    const box = el('div', 'ad-stat');
    box.append(el('span', 'ad-muted', label), el('span', 'v', value));
    if (sub) box.appendChild(el('span', 'ad-muted', sub));
    return box;
  }

  function tableRows(tbody, items, colSpan, emptyText, build) {
    tbody.textContent = '';
    if (!items.length) { Admin.messageRow(tbody, emptyText, colSpan); return; }
    items.forEach((item) => tbody.appendChild(build(item)));
  }

  function render(d) {
    // Ô chọn năm
    yearSelect.textContent = '';
    d.cac_nam.forEach((y) => {
      const opt = el('option', '', String(y));
      opt.value = String(y);
      yearSelect.appendChild(opt);
    });
    yearSelect.value = String(d.nam);

    const cards = $('st-cards');
    cards.textContent = '';
    cards.append(
      card(`Doanh thu ${d.nam}`, formatVND(d.tong_nam.doanh_thu)),
      card('Đơn đã thanh toán', formatNumber(d.tong_nam.so_don), `${formatNumber(d.tong_nam.so_khach)} khách`),
      card('Lấp đầy đợt sắp tới', `${d.lap_day.ti_le}%`, `${formatNumber(d.lap_day.tong_da_dat)}/${formatNumber(d.lap_day.tong_cho)} chỗ · ${d.lap_day.so_dot} đợt`),
      card('Tư vấn mới', formatNumber(d.so_tu_van_moi), 'chưa xử lý')
    );

    const maxMonth = Math.max(0, ...d.doanh_thu_theo_thang.map((m) => m.doanh_thu));
    tableRows($('st-months'), d.doanh_thu_theo_thang, 5, '', (m) => {
      const tr = el('tr');
      tr.append(
        el('td', 'text-nowrap', `Tháng ${m.thang}`),
        el('td', '', formatNumber(m.so_don)),
        el('td', '', formatNumber(m.so_khach)),
        el('td', 'text-nowrap fw-semibold', formatVND(m.doanh_thu)),
        barCell(m.doanh_thu, maxMonth)
      );
      return tr;
    });

    const maxStatus = Math.max(0, ...d.don_theo_trang_thai.map((s) => s.so_don));
    tableRows($('st-status'), d.don_theo_trang_thai, 3, '', (s) => {
      const tr = el('tr');
      const st = el('td');
      st.appendChild(Admin.badge(s.trang_thai, LABELS.trang_thai_don[s.trang_thai] || s.trang_thai));
      tr.append(st, el('td', '', formatNumber(s.so_don)), barCell(s.so_don, maxStatus, 'is-orange'));
      return tr;
    });

    const maxTop = Math.max(0, ...d.top_tour.map((t) => t.doanh_thu));
    tableRows($('st-top'), d.top_tour, 4, `Chưa có đơn đã thanh toán trong năm ${d.nam}.`, (t) => {
      const tr = el('tr');
      tr.append(
        el('td', 'ad-clip', t.ten_tour),
        el('td', '', formatNumber(t.so_khach)),
        el('td', 'text-nowrap fw-semibold', formatVND(t.doanh_thu)),
        barCell(t.doanh_thu, maxTop)
      );
      return tr;
    });

    $('st-fill-note').textContent = `10 đợt gần nhất trong ${d.lap_day.so_dot} đợt sắp tới. "Đã đặt" gồm chỗ đã thanh toán và chỗ đang giữ 15 phút.`;
    tableRows($('st-fill'), d.lap_day.dot_gan_nhat, 6, 'Chưa có đợt khởi hành sắp tới.', (x) => {
      const tr = el('tr');
      const st = el('td');
      st.appendChild(Admin.badge(x.trang_thai, LABELS.trang_thai_dot[x.trang_thai] || x.trang_thai));
      tr.append(
        el('td', 'ad-clip', x.ten_tour),
        el('td', 'text-nowrap', formatDate(x.ngay_di)),
        st,
        el('td', '', `${x.so_da_dat}/${x.so_cho}`),
        el('td', 'fw-semibold', `${x.ti_le}%`),
        barCell(x.so_da_dat, x.so_cho, x.so_da_dat >= x.so_cho ? 'is-full' : '')
      );
      return tr;
    });

    $('st-body').hidden = false;
  }

  async function load() {
    const p = new URLSearchParams(location.search);
    try {
      render(await api('/api/admin/reports/summary?' + p.toString()));
    } catch (err) {
      Admin.notify(err.status === 403 ? 'Chỉ Quản trị hệ thống được xem thống kê.' : err.message, 'danger');
    }
  }

  yearSelect.addEventListener('change', () => {
    history.pushState(null, '', '?nam=' + encodeURIComponent(yearSelect.value));
    load();
  });
  window.addEventListener('popstate', load);
  Admin.ready.then(load);
})();
