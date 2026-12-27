// Kiểm thử thao tác thật QUA HTTP như trình duyệt (Phần 4 – L21) – chạy tay, KHÔNG nằm trong npm test vì cần MySQL:
//   node scripts/test-e2e-http.js
// Cần: MySQL đang chạy, vừa "npm run db:reset" (đăng nhập bằng DEMO_PASSWORD trong .env – L13).
// Server chạy tạm trên cổng ngẫu nhiên. Script tự xóa tour/đợt/đơn thử khi chạy xong
// (tour thử có tên bắt đầu "Tour Thử Nghiệm E2E"; người đi tên "Người Thử Nghiệm").
// Kiểm tra:
//   1. Quản trị: tạo tour → tải ảnh JPG thật → ảnh có trong tour; file .txt đổi đuôi .jpg → 400; ảnh > 2 MB → 400;
//      Điều hành / khách / Marketing tạo tour → 403; tạo đợt 1 chỗ cho tour thử.
//   2. Đặt tour: khach2 thêm giỏ → tổng tiền do server tính → đặt (giữ chỗ) → đợt còn 0 chỗ;
//      khach1 thêm cùng đợt → 409; khach1 xem đơn của khach2 → 404; khach2 tự hủy → chỗ mở lại.
//   3. Tour đã có đơn → không xóa được (409), chỉ ẩn; tour ẩn không hiện ở /api/tours, chi tiết → 404.
//   4. Bảo mật: thiếu Origin → 403; không phải JSON → 400; header bảo mật có ở trang và API, không có X-Powered-By.
//   5. Quên mật khẩu (L09): 4 lần cùng email → chỉ 3 link được tạo, cả 4 lần cùng 1 câu trả lời;
//      lần thứ 6 từ cùng IP → 429.
//   6. Cookie phiên (L36): qua http → KHÔNG có cờ Secure (localhost vẫn đăng nhập được);
//      sau proxy đã tin (trust proxy) + X-Forwarded-Proto: https → có Secure; chưa tin proxy thì header giả bị bỏ qua.
//   7. Đăng nhập sai theo IP (L38): 20 lần sai (tài khoản không tồn tại, không khóa ai) → lần 21 bị 429,
//      kể cả mật khẩu đúng; giả X-Forwarded-For không vượt được khi chưa bật TRUST_PROXY.
// scripts/ là công cụ chạy tay nên được viết SQL trực tiếp.
const env = require('../src/config/env');
const { pool } = require('../src/config/db');
const app = require('../src/app');
const { store } = require('../src/config/session');
const { todayVN } = require('../src/services/tour.service');

let failed = 0;
function check(ok, message) {
  console.log((ok ? '  ĐẠT   ' : '  LỖI   ') + message);
  if (!ok) failed += 1;
}

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/* Gọi API như trình duyệt: giữ cookie phiên, gửi Origin đúng, body JSON */
function httpClient(base) {
  let cookie = '';
  async function call(method, path, body, extraHeaders = {}) {
    const headers = { Accept: 'application/json', Origin: env.appUrl, ...extraHeaders };
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined && !headers['Content-Type']) headers['Content-Type'] = 'application/json';
    const payload = body === undefined ? undefined : (typeof body === 'string' ? body : JSON.stringify(body));
    const res = await fetch(base + path, { method, headers, body: payload });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json() : await res.text();
    return { status: res.status, data, headers: res.headers };
  }
  // Tải 1 ảnh (multipart/form-data, ô "anh")
  call.upload = async (path, buffer, name, type) => {
    const fd = new FormData();
    fd.append('anh', new Blob([buffer], { type }), name);
    const res = await fetch(base + path, { method: 'POST', headers: { Accept: 'application/json', Origin: env.appUrl, Cookie: cookie }, body: fd });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return call;
}

// Ảnh JPG nhỏ hợp lệ về "chữ ký" đầu file (FF D8 FF) – server chỉ kiểm tra byte đầu
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]), Buffer.from('JFIF\0'), Buffer.alloc(200, 1), Buffer.from([0xff, 0xd9])]);

const TOUR_BODY = {
  ten_tour: 'Tour Thử Nghiệm E2E ' + Date.now(),
  tinh: 'Lâm Đồng',
  mien: 'nam',
  loai_hinh: 'hiking',
  thoi_luong: '1N',
  quang_duong_km: 8.5,
  do_cao_tich_luy_m: 400,
  dinh_cao_nhat_m: 1500,
  gia_tron_goi: 990000,
  gia_tu_tuc: 690000,
  mo_ta_ngan: 'Tour dùng để kiểm thử tự động, sẽ bị xóa sau khi chạy.',
  mo_ta: 'Nội dung mô tả tour thử nghiệm dùng cho script kiểm thử HTTP đầu cuối.',
  lich_trinh: [{ tieu_de: 'Ngày thử nghiệm', noi_dung: 'Đi bộ thử nghiệm quanh khu vực xuất phát.' }],
};

const created = { tourId: null, slug: null };

async function main() {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  const asAdmin = httpClient(base);
  const asDh = httpClient(base);
  const asMkt = httpClient(base);
  const asK1 = httpClient(base);
  const asK2 = httpClient(base);
  const login = (c, email) => c('POST', '/api/auth/login', { tai_khoan: email, mat_khau: env.demoPassword });

  try {
    const l = await login(asAdmin, 'admin@trekaholic.local');
    if (l.status !== 200) {
      console.log(`  DỪNG   Không đăng nhập được bằng DEMO_PASSWORD (${l.status}) – chạy "npm run db:reset" trước (L13).`);
      failed += 1;
      return;
    }
    await login(asDh, 'dieuhanh@trekaholic.local');
    await login(asMkt, 'marketing@trekaholic.local');
    await login(asK1, 'khach1@trekaholic.local');
    await login(asK2, 'khach2@trekaholic.local');

    /* ---------- 1. Quản trị: tour + ảnh ---------- */
    console.log('1. Quản trị tạo tour, tải ảnh');
    let r = await asDh('POST', '/api/admin/tours', TOUR_BODY);
    check(r.status === 403, `Điều hành tạo tour → ${r.status}`);
    r = await asK2('POST', '/api/admin/tours', TOUR_BODY);
    check(r.status === 403, `Khách tạo tour → ${r.status}`);
    r = await asMkt('POST', '/api/admin/tours', TOUR_BODY);
    check(r.status === 403, `Marketing tạo tour → ${r.status}`);

    r = await asAdmin('POST', '/api/admin/tours', { ...TOUR_BODY, ten_tour: 'ab' });
    check(r.status === 400 && r.data.errors && r.data.errors.ten_tour, `Tên tour quá ngắn → ${r.status}, báo lỗi ô ten_tour`);

    r = await asAdmin('POST', '/api/admin/tours', { ...TOUR_BODY, cap_do: 'kho' });
    check(r.status === 201 || r.status === 200, `Quản trị tạo tour → ${r.status}`);
    if (!r.data.success) throw new Error('Không tạo được tour thử: ' + JSON.stringify(r.data));
    created.tourId = r.data.data.id;
    created.slug = r.data.data.slug;
    check(r.data.data.cap_do === 'de', `Cấp độ tự tính theo BR-05 (8,5 km, 400 m → "de", bỏ qua cap_do gửi lên): ${r.data.data.cap_do}`);

    r = await asAdmin.upload(`/api/admin/tours/${created.tourId}/images?loai=thu_vien`, JPG, 'anh-that.jpg', 'image/jpeg');
    check(r.status === 200 || r.status === 201, `Tải ảnh JPG thật → ${r.status} ${r.data && r.data.message || ''}`);
    r = await asAdmin.upload(`/api/admin/tours/${created.tourId}/images?loai=dai_dien`, JPG, 'dai-dien.jpg', 'image/jpeg');
    check(r.status === 201 && /^\/uploads\/tours\//.test(r.data.data.duong_dan), `Tải ảnh đại diện → ${r.status}`);
    r = await asAdmin.upload(`/api/admin/tours/${created.tourId}/images?loai=sai`, JPG, 'x.jpg', 'image/jpeg');
    check(r.status === 400, `Loại ảnh sai → ${r.status} (file đã lưu bị xóa lại)`);
    r = await asAdmin.upload(`/api/admin/tours/${created.tourId}/images?loai=thu_vien`, Buffer.from('day khong phai anh'), 'gia.jpg', 'image/jpeg');
    check(r.status === 400, `File .txt đổi đuôi .jpg → ${r.status} (${r.data && r.data.message})`);
    r = await asAdmin.upload(`/api/admin/tours/${created.tourId}/images`, Buffer.concat([JPG, Buffer.alloc(2 * 1024 * 1024)]), 'to.jpg', 'image/jpeg');
    check(r.status === 400, `Ảnh > 2 MB → ${r.status} (${r.data && r.data.message})`);
    r = await asAdmin.upload(`/api/admin/tours/${created.tourId}/images`, Buffer.from('GIF89a'), 'a.gif', 'image/gif');
    check(r.status === 400, `Ảnh GIF → ${r.status}`);
    r = await asDh.upload(`/api/admin/tours/${created.tourId}/images`, JPG, 'dh.jpg', 'image/jpeg');
    check(r.status === 403, `Điều hành tải ảnh → ${r.status}`);

    r = await asAdmin('GET', `/api/admin/tours/${created.tourId}`);
    const anh = (r.data.data && r.data.data.anh) || [];
    check(anh.length === 1 && /^\/uploads\/tours\/[0-9a-f]{32}\.jpg$/.test(anh[0].duong_dan),
      `Tour có đúng 1 ảnh, tên file ngẫu nhiên: ${anh[0] && anh[0].duong_dan}`);
    if (anh[0]) {
      const img = await fetch(base + anh[0].duong_dan);
      check(img.status === 200 && img.headers.get('x-content-type-options') === 'nosniff', `Mở được ảnh đã tải (${img.status}, nosniff)`);
    }

    const ngayDi = addDays(todayVN(), 20);
    r = await asDh('POST', '/api/admin/departures', { tour_id: created.tourId, ngay_di: ngayDi, so_cho: 1, so_khach_toi_thieu: 1, gia_tron_goi: 990000, gia_tu_tuc: 690000 });
    check(r.status === 403, `Điều hành tạo đợt → ${r.status}`);
    r = await asAdmin('POST', '/api/admin/departures', { tour_id: created.tourId, ngay_di: ngayDi, so_cho: 1, so_khach_toi_thieu: 1, gia_tron_goi: 990000, gia_tu_tuc: 690000 });
    check(r.status === 201 || r.status === 200, `Quản trị tạo đợt 1 chỗ → ${r.status}`);
    const depId = r.data.data.id;

    /* ---------- 2. Khách đặt tour đầu–cuối ---------- */
    console.log('2. Đặt tour đầu–cuối, giữ chỗ');
    r = await asK2('PUT', '/api/cart', { lich_khoi_hanh_id: depId, hang_ve: 'tron_goi', so_nguoi: 2, trang_bi: [] });
    check(r.status === 409 || r.status === 400, `Thêm giỏ 2 người khi đợt chỉ còn 1 chỗ → ${r.status}`);
    r = await asK2('PUT', '/api/cart', { lich_khoi_hanh_id: depId, hang_ve: 'tron_goi', so_nguoi: 1, trang_bi: [], tong_tien: 1000 });
    check(r.status === 200, `Thêm giỏ 1 người → ${r.status}`);
    r = await asK2('GET', '/api/cart');
    const cart = r.data.data || {};
    const total = cart.tong_tien !== undefined ? cart.tong_tien : (cart.tong && cart.tong.tong_tien);
    check(Number(total) === 990000, `Tổng tiền do server tính = 990.000đ (bỏ qua tong_tien gửi lên): ${total}`);

    const nguoiDi = [{ ho_ten: 'Người Thử Nghiệm', nam_sinh: 1995, so_dien_thoai: '0900000000' }];
    r = await asK2('POST', '/api/bookings', { nguoi_di: nguoiDi, dong_y_mien_tru: false });
    check(r.status === 400, `Đặt tour chưa tick miễn trừ (F11) → ${r.status}`);
    r = await asK2('POST', '/api/bookings', { nguoi_di: nguoiDi, dong_y_mien_tru: true });
    check(r.status === 201, `khach2 xác nhận đặt tour → ${r.status}`);
    const maDon = r.data.data && r.data.data.ma_don;
    check(/^TRK-[A-Z0-9]{8}$/.test(maDon || ''), `Mã đặt chỗ đúng dạng BR-07: ${maDon}`);

    r = await asK2('GET', `/api/account/orders/${maDon}`);
    check(r.status === 200 && r.data.data.trang_thai === 'cho_thanh_toan', `Đơn ở trạng thái chờ thanh toán: ${r.data.data && r.data.data.trang_thai}`);
    r = await asK1('GET', `/api/tours/${created.slug}`);
    const dep = (r.data.data.lich_khoi_hanh || []).find((d) => d.id === depId);
    check(dep && Number(dep.so_cho_trong) === 0, `Khách khác thấy đợt còn 0 chỗ (đang giữ chỗ): ${dep && dep.so_cho_trong}`);
    r = await asK1('PUT', '/api/cart', { lich_khoi_hanh_id: depId, hang_ve: 'tron_goi', so_nguoi: 1, trang_bi: [] });
    check(r.status === 409, `khach1 thêm cùng đợt → ${r.status} (${r.data.message})`);
    r = await asK1('GET', `/api/account/orders/${maDon}`);
    check(r.status === 404, `khach1 xem đơn của khach2 → ${r.status}`);
    r = await asK1('POST', `/api/bookings/${maDon}/cancel`, {});
    check(r.status === 404, `khach1 hủy đơn của khach2 → ${r.status}`);

    r = await asK2('POST', `/api/bookings/${maDon}/cancel`, {});
    check(r.status === 200, `khach2 tự hủy đơn → ${r.status}`);
    r = await asK1('GET', `/api/tours/${created.slug}`);
    const dep2 = (r.data.data.lich_khoi_hanh || []).find((d) => d.id === depId);
    check(dep2 && Number(dep2.so_cho_trong) === 1, `Hủy xong chỗ được mở lại: ${dep2 && dep2.so_cho_trong}`);

    /* ---------- 3. Xóa / ẩn tour ---------- */
    console.log('3. Tour đã có đơn: chỉ ẩn');
    r = await asAdmin('DELETE', `/api/admin/tours/${created.tourId}`, {});
    check(r.status === 409, `Xóa tour đã có đơn → ${r.status}`);
    r = await asAdmin('PATCH', `/api/admin/tours/${created.tourId}/status`, { trang_thai: 'an' });
    check(r.status === 200, `Ẩn tour → ${r.status}`);
    r = await asK1('GET', `/api/tours?q=${encodeURIComponent('Thử Nghiệm E2E')}`);
    const items = (r.data.data && (r.data.data.items || r.data.data.tours)) || [];
    check(!items.some((t) => t.id === created.tourId), 'Tour ẩn không có trong danh sách khách');
    r = await asK1('GET', `/api/tours/${created.slug}`);
    check(r.status === 404, `Mở chi tiết tour ẩn → ${r.status}`);

    /* ---------- 4. Bảo mật chung ---------- */
    console.log('4. Origin, JSON, header bảo mật');
    let raw = await fetch(base + '/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    check(raw.status === 403, `POST thiếu Origin → ${raw.status}`);
    raw = await fetch(base + '/api/auth/logout', { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'https://trang-la.example' }, body: '{}' });
    check(raw.status === 403, `POST Origin lạ → ${raw.status}`);
    r = await asK1('PUT', '/api/account/profile', 'ho_ten=abc', { 'Content-Type': 'application/x-www-form-urlencoded' });
    check(r.status === 400, `Gửi dạng form thường (không JSON) → ${r.status}`);
    for (const path of ['/', '/quan-tri/', '/api/health']) {
      const h = (await fetch(base + path)).headers;
      check(h.get('x-frame-options') === 'DENY' && h.get('x-content-type-options') === 'nosniff'
        && h.get('referrer-policy') === 'strict-origin-when-cross-origin' && !h.get('x-powered-by'),
      `Header bảo mật ở ${path}`);
    }

    /* ---------- 5. Quên mật khẩu (L09) ---------- */
    console.log('5. Giới hạn "Quên mật khẩu"');
    const [[k1]] = await pool.execute("SELECT id FROM nguoi_dung WHERE email = 'khach1@trekaholic.local'");
    await pool.execute('DELETE FROM dat_lai_mat_khau WHERE nguoi_dung_id = ?', [k1.id]);
    const anon = httpClient(base);
    const answers = [];
    for (let i = 0; i < 4; i++) {
      r = await anon('POST', '/api/auth/forgot-password', { email: 'khach1@trekaholic.local' });
      answers.push(`${r.status}:${r.data.data && r.data.data.message}`);
    }
    const [[cnt]] = await pool.execute('SELECT COUNT(*) AS n FROM dat_lai_mat_khau WHERE nguoi_dung_id = ?', [k1.id]);
    check(Number(cnt.n) === 3, `4 lần cùng email → chỉ tạo ${cnt.n} link (tối đa 3)`);
    check(new Set(answers).size === 1 && answers[0].startsWith('200'), 'Cả 4 lần nhận cùng 1 câu trả lời (không lộ đã chạm giới hạn)');
    r = await anon('POST', '/api/auth/forgot-password', { email: 'khong-ton-tai@trekaholic.local' });
    check(r.status === 200 && `${r.status}:${r.data.data.message}` === answers[0], 'Email không tồn tại → cùng câu trả lời');
    r = await anon('POST', '/api/auth/forgot-password', { email: 'khach2@trekaholic.local' });
    check(r.status === 429, `Lần thứ 6 từ cùng IP → ${r.status} (${r.data.message})`);
    await pool.execute('DELETE FROM dat_lai_mat_khau WHERE nguoi_dung_id = ?', [k1.id]);

    /* ---------- 6. Cookie Secure (L36) ---------- */
    console.log('6. Cookie phiên: http và HTTPS sau proxy');
    const rawLogin = (extra = {}) => fetch(base + '/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: env.appUrl, ...extra },
      body: JSON.stringify({ tai_khoan: 'khach1@trekaholic.local', mat_khau: env.demoPassword }),
    });
    const secureFlag = (res) => /;\s*secure/i.test(res.headers.get('set-cookie') || '');
    let lr = await rawLogin();
    check(lr.status === 200 && !secureFlag(lr), `Đăng nhập qua http → ${lr.status}, cookie KHÔNG có Secure`);
    const savedTrust = app.get('trust proxy');
    app.set('trust proxy', false);
    lr = await rawLogin({ 'X-Forwarded-Proto': 'https' });
    check(lr.status === 200 && !secureFlag(lr), 'Chưa tin proxy: header X-Forwarded-Proto giả bị bỏ qua (không Secure)');
    app.set('trust proxy', 1); // như TRUST_PROXY=1 khi chạy qua ngrok
    lr = await rawLogin({ 'X-Forwarded-Proto': 'https' });
    check(lr.status === 200 && secureFlag(lr), `Sau proxy HTTPS đã tin → ${lr.status}, cookie có Secure`);
    app.set('trust proxy', savedTrust);

    /* ---------- 7. Đăng nhập sai theo IP (L38) – để cuối vì chặn luôn IP 127.0.0.1 ---------- */
    console.log('7. Giới hạn đăng nhập sai theo IP');
    const guest = httpClient(base);
    let lastFail = 0;
    for (let i = 0; i < 20; i++) {
      r = await guest('POST', '/api/auth/login', { tai_khoan: `khong-ton-tai-${i}@trekaholic.local`, mat_khau: 'SaiMatKhau1' });
      lastFail = r.status;
    }
    check(lastFail === 401 || lastFail === 400, `20 lần sai đầu tiên vẫn báo sai bình thường (${lastFail})`);
    r = await guest('POST', '/api/auth/login', { tai_khoan: 'khong-ton-tai@trekaholic.local', mat_khau: 'SaiMatKhau1' });
    check(r.status === 429, `Lần sai thứ 21 → ${r.status} (${r.data.message})`);
    r = await httpClient(base)('POST', '/api/auth/login', { tai_khoan: 'khach1@trekaholic.local', mat_khau: env.demoPassword });
    check(r.status === 429, `Phiên mới cùng IP, mật khẩu đúng → vẫn ${r.status} (chặn theo IP)`);
    r = await httpClient(base)('POST', '/api/auth/login', { tai_khoan: 'khach1@trekaholic.local', mat_khau: env.demoPassword }, { 'X-Forwarded-For': '203.0.113.9' });
    check(r.status === 429, `Giả X-Forwarded-For khi chưa tin proxy → vẫn ${r.status}`);
    const [[k1Fail]] = await pool.execute("SELECT so_lan_sai FROM nguoi_dung WHERE email = 'khach1@trekaholic.local'");
    check(Number(k1Fail.so_lan_sai) === 0, 'Không tài khoản thật nào bị tính sai / khóa');
  } finally {
    await cleanup();
    server.close();
  }
}

// Xóa tour thử và mọi thứ gắn với nó (đơn, người đi, nhật ký, đợt, ảnh trong CSDL)
async function cleanup() {
  if (!created.tourId) return;
  const [deps] = await pool.execute('SELECT id FROM lich_khoi_hanh WHERE tour_id = ?', [created.tourId]);
  for (const d of deps) {
    await pool.execute('DELETE FROM don_dat WHERE lich_khoi_hanh_id = ?', [d.id]); // nguoi_di, nhat_ky_don xóa theo (CASCADE)
  }
  await pool.execute('DELETE FROM lich_khoi_hanh WHERE tour_id = ?', [created.tourId]);
  const [imgs] = await pool.execute('SELECT duong_dan FROM anh_tour WHERE tour_id = ?', [created.tourId]);
  const [[t]] = await pool.execute('SELECT anh_dai_dien FROM tour WHERE id = ?', [created.tourId]);
  const { removeUploadedFile } = require('../src/utils/uploads');
  imgs.forEach((i) => removeUploadedFile(i.duong_dan));
  if (t) removeUploadedFile(t.anh_dai_dien);
  await pool.execute('DELETE FROM tour WHERE id = ?', [created.tourId]); // lich_trinh, anh_tour xóa theo (CASCADE)
}

main()
  .catch((err) => { console.error('[Lỗi script]', err); failed += 1; })
  .finally(async () => {
    console.log(failed ? `\nCÓ ${failed} MỤC LỖI` : '\nTẤT CẢ ĐẠT');
    await store.close().catch(() => {});
    await pool.end();
    process.exitCode = failed ? 1 : 0;
  });
