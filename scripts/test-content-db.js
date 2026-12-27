// Kiểm thử vai trò Marketing + bài viết (F34) + banner (F35) với CSDL thật, qua HTTP
// (chạy tay, KHÔNG nằm trong npm test vì cần MySQL):
//   node scripts/test-content-db.js
// Cần: MySQL đang chạy, đã "npm run db:reset" (có bảng bai_viet, banner và tài khoản marketing@).
// Script tự tạo bài/banner/tài khoản thử và xóa hết khi chạy xong.
// Kiểm tra:
//   1. Quyền: Marketing vào bài viết/banner/đánh giá (200), KHÔNG vào đơn hàng/tour/người dùng/tổng quan (403);
//      Điều hành vào vận hành (200) nhưng không vào nội dung (403); khách → 403; chưa đăng nhập → 401.
//   2. Bài viết: sai dữ liệu → 400; tạo → ẩn (khách 404); đăng → khách đọc được; trùng tiêu đề → slug "-2";
//      tự nhập slug trùng → 409; sửa bỏ trống slug → giữ slug cũ.
//   3. Ảnh: file giả .png → 400; Điều hành tải ảnh → 403 và không có file nào được lưu; Marketing tải PNG → 200.
//   4. Banner: link ngoài → 400; bật khi chưa có ảnh → 409; tải ảnh + bật → hiện ở /api/banners;
//      hẹn giờ tương lai → không hiện; xóa → 404 và file ảnh bị xóa.
//   5. Quản trị tạo tài khoản nhân viên vai trò Marketing (F17) → 201.
// scripts/ là công cụ chạy tay nên được viết SQL trực tiếp.
const fs = require('fs');
const path = require('path');
const env = require('../src/config/env');
const { pool } = require('../src/config/db');
const app = require('../src/app');
const { store } = require('../src/config/session');
const { uploadDir } = require('../src/utils/uploads');

let failed = 0;
function check(ok, message) {
  console.log((ok ? '  ĐẠT   ' : '  LỖI   ') + message);
  if (!ok) failed += 1;
}

// PNG 1×1 hợp lệ (đủ byte đầu 89 50 4E 47)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const countFiles = (folder) => (fs.existsSync(uploadDir(folder)) ? fs.readdirSync(uploadDir(folder)).filter((f) => f !== '.gitkeep').length : 0);

function httpClient(base) {
  let cookie = '';
  async function call(method, p, body) {
    const headers = { Accept: 'application/json', Origin: env.appUrl };
    if (cookie) headers.Cookie = cookie;
    let payload;
    if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(base + p, { method, headers, body: payload });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    return { status: res.status, data: await res.json().catch(() => null) };
  }
  call.upload = async (p, buffer, name, type) => {
    const fd = new FormData();
    fd.append('anh', new Blob([buffer], { type }), name);
    const res = await fetch(base + p, { method: 'POST', headers: { Accept: 'application/json', Origin: env.appUrl, Cookie: cookie }, body: fd });
    return { status: res.status, data: await res.json().catch(() => null) };
  };
  return call;
}

const created = { posts: [], banners: [], users: [] };

async function main() {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const mk = httpClient(base);
    const dh = httpClient(base);
    const ad = httpClient(base);
    const kh = httpClient(base);
    const guest = httpClient(base);
    const login = (c, email) => c('POST', '/api/auth/login', { tai_khoan: email, mat_khau: env.demoPassword });
    const l = await login(mk, 'marketing@trekaholic.local');
    if (l.status !== 200) {
      console.log(`  BỎ QUA  Không đăng nhập được marketing@ bằng DEMO_PASSWORD (${l.status}) – đã chạy npm run db:reset chưa? (L13)`);
      return;
    }
    check(l.data.data.vai_tro === 'marketing', 'Đăng nhập marketing@ → vai trò marketing');
    await login(dh, 'dieuhanh@trekaholic.local');
    await login(ad, 'admin@trekaholic.local');
    await login(kh, 'khach1@trekaholic.local');

    console.log('1. Phân quyền');
    for (const p of ['/api/admin/posts', '/api/admin/banners', '/api/admin/reviews', '/api/admin/reviews/tour-options']) {
      check((await mk('GET', p)).status === 200, `Marketing GET ${p} → 200`);
      check((await dh('GET', p)).status === 403, `Điều hành GET ${p} → 403`);
      check((await ad('GET', p)).status === 200, `Quản trị GET ${p} → 200`);
    }
    for (const p of ['/api/admin/orders', '/api/admin/tours', '/api/admin/users', '/api/admin/dashboard', '/api/admin/requests', '/api/admin/consultations']) {
      check((await mk('GET', p)).status === 403, `Marketing GET ${p} → 403`);
    }
    check((await dh('GET', '/api/admin/orders')).status === 200, 'Điều hành GET /api/admin/orders → 200 (không bị ảnh hưởng)');
    check((await kh('GET', '/api/admin/posts')).status === 403, 'Khách GET /api/admin/posts → 403');
    check((await guest('GET', '/api/admin/posts')).status === 401, 'Chưa đăng nhập GET /api/admin/posts → 401');
    check((await mk('POST', '/api/admin/tours', { ten_tour: 'x' })).status === 403, 'Marketing tạo tour → 403');

    console.log('2. Bài viết');
    let r = await mk('POST', '/api/admin/posts', { tieu_de: 'ngắn' });
    check(r.status === 400 && r.data.errors && r.data.errors.tieu_de && r.data.errors.noi_dung, `Thiếu dữ liệu → 400 kèm lỗi từng ô (${r.status})`);
    const body = {
      tieu_de: 'Bài thử nghiệm của script kiểm thử',
      chuyen_muc: 'Thử nghiệm',
      tom_tat: 'Tóm tắt của bài viết thử nghiệm, đủ hai mươi ký tự.',
      noi_dung: 'Đoạn mở đầu của bài thử nghiệm, đủ dài để qua giới hạn tối thiểu.\n\n## Mục\n- Ý một\n- Ý hai',
    };
    r = await mk('POST', '/api/admin/posts', body);
    const post = r.data && r.data.data;
    if (post) created.posts.push(post.id);
    check(r.status === 201 && post.trang_thai === 'an' && post.slug === 'bai-thu-nghiem-cua-script-kiem-thu', `Tạo bài → 201, trạng thái ẩn, slug "${post && post.slug}"`);
    check((await guest('GET', `/api/posts/${post.slug}`)).status === 404, 'Bài đang ẩn → khách 404');
    r = await mk('POST', '/api/admin/posts', body);
    if (r.data && r.data.data) created.posts.push(r.data.data.id);
    check(r.status === 201 && r.data.data.slug === post.slug + '-2', `Trùng tiêu đề → slug "${r.data.data && r.data.data.slug}"`);
    r = await mk('POST', '/api/admin/posts', { ...body, slug: post.slug });
    check(r.status === 409 && r.data.errors && r.data.errors.slug, `Tự nhập slug đã có → 409 (${r.status})`);
    r = await mk('PATCH', `/api/admin/posts/${post.id}/status`, { trang_thai: 'hien' });
    check(r.status === 200 && r.data.data.trang_thai === 'hien', 'Đăng bài → 200');
    r = await mk('PATCH', `/api/admin/posts/${post.id}/status`, { trang_thai: 'hien' });
    check(r.status === 409, `Đăng lần 2 → 409 (${r.status})`);
    r = await guest('GET', `/api/posts/${post.slug}`);
    check(r.status === 200 && r.data.data.noi_dung.includes('## Mục') && Array.isArray(r.data.data.bai_khac), 'Khách đọc bài đã đăng → 200, kèm bài khác');
    r = await guest('GET', '/api/posts');
    check(r.status === 200 && r.data.data.items.some((p) => p.id === post.id) && !r.data.data.items.some((p) => 'noi_dung' in p),
      'Danh sách công khai có bài mới, không trả nội dung đầy đủ');
    r = await mk('PUT', `/api/admin/posts/${post.id}`, { ...body, tieu_de: 'Bài thử nghiệm đã đổi tiêu đề', slug: '' });
    check(r.status === 200 && r.data.data.slug === post.slug, 'Sửa tiêu đề, bỏ trống slug → giữ slug cũ (link cũ không hỏng)');
    check((await guest('GET', '/api/posts/..%2Fetc')).status === 404, 'Slug lạ → 404');
    check((await guest('GET', '/api/posts?page=abc')).status === 400, 'Số trang sai → 400');

    console.log('3. Ảnh bài viết');
    const before = countFiles('posts');
    r = await dh.upload(`/api/admin/posts/${post.id}/image`, PNG, 'a.png', 'image/png');
    check(r.status === 403 && countFiles('posts') === before, `Điều hành tải ảnh → 403, không lưu file (${r.status})`);
    r = await mk.upload(`/api/admin/posts/${post.id}/image`, Buffer.from('khong phai anh'), 'a.png', 'image/png');
    check(r.status === 400 && countFiles('posts') === before, `File giả .png → 400, file bị xóa (${r.status} ${r.data && r.data.message})`);
    r = await mk.upload(`/api/admin/posts/${post.id}/image`, PNG, 'a.png', 'image/png');
    const postImage = r.data && r.data.data && r.data.data.anh_dai_dien;
    check(r.status === 200 && /^\/uploads\/posts\/[0-9a-f]{32}\.png$/.test(postImage) && countFiles('posts') === before + 1,
      `Marketing tải PNG → 200, tên ngẫu nhiên ${postImage}`);
    r = await mk.upload(`/api/admin/posts/${post.id}/image`, PNG, 'b.png', 'image/png');
    check(r.status === 200 && countFiles('posts') === before + 1, 'Đổi ảnh → file cũ bị xóa');

    console.log('4. Banner');
    r = await mk('POST', '/api/admin/banners', { tieu_de: 'Banner thử nghiệm', lien_ket: 'https://evil.example' });
    check(r.status === 400 && r.data.errors.lien_ket, `Link ngoài → 400 (${r.status})`);
    r = await mk('POST', '/api/admin/banners', { tieu_de: 'Banner thử nghiệm', lien_ket: '/tours?cap_do=de', thu_tu: 0 });
    const banner = r.data && r.data.data;
    if (banner) created.banners.push(banner.id);
    check(r.status === 201 && banner.trang_thai === 'tat' && !banner.anh && banner.hien_thi === 'tat', 'Tạo banner → 201, đang tắt, chưa có ảnh');
    r = await mk('PATCH', `/api/admin/banners/${banner.id}/status`, { trang_thai: 'bat' });
    check(r.status === 409, `Bật khi chưa có ảnh → 409 (${r.status})`);
    const bBefore = countFiles('banners');
    r = await mk.upload(`/api/admin/banners/${banner.id}/image`, PNG, 'banner.png', 'image/png');
    check(r.status === 200 && countFiles('banners') === bBefore + 1, 'Tải ảnh banner → 200');
    r = await mk('PATCH', `/api/admin/banners/${banner.id}/status`, { trang_thai: 'bat' });
    check(r.status === 200 && r.data.data.hien_thi === 'dang_hien', 'Bật → đang hiện');
    r = await guest('GET', '/api/banners');
    check(r.status === 200 && r.data.data[0] && r.data.data[0].id === banner.id, 'Trang chủ: banner thứ tự 0 hiện đầu tiên');
    r = await mk('PUT', `/api/admin/banners/${banner.id}`, { tieu_de: 'Banner thử nghiệm', lien_ket: '/tours', hien_tu: '2099-01-01T00:00' });
    check(r.status === 200 && r.data.data.hien_thi === 'chua_toi', 'Hẹn giờ năm 2099 → "chưa tới giờ"');
    r = await guest('GET', '/api/banners');
    check(!r.data.data.some((b) => b.id === banner.id), 'Banner chưa tới giờ không hiện ở trang chủ');
    r = await mk('PUT', `/api/admin/banners/${banner.id}`, { tieu_de: 'Banner thử nghiệm', lien_ket: '/tours', hien_tu: '2027-01-02T00:00', hien_den: '2027-01-01T00:00' });
    check(r.status === 400 && r.data.errors.hien_den, 'Kết thúc trước bắt đầu → 400');
    check((await dh('DELETE', `/api/admin/banners/${banner.id}`, {})).status === 403, 'Điều hành xóa banner → 403');
    r = await mk('DELETE', `/api/admin/banners/${banner.id}`, {});
    check(r.status === 200 && countFiles('banners') === bBefore, 'Xóa banner → 200, file ảnh bị xóa');
    check((await mk('GET', `/api/admin/banners/${banner.id}`)).status === 404, 'Banner đã xóa → 404');
    created.banners = [];

    console.log('5. Tạo tài khoản Marketing (F17)');
    r = await ad('POST', '/api/admin/users', { ho_ten: 'Marketing Thử Nghiệm', email: 'mk.test.script@example.com', so_dien_thoai: '0900009991', vai_tro: 'marketing' });
    if (r.data && r.data.data && r.data.data.id) created.users.push(r.data.data.id);
    check(r.status === 201 && r.data.data.vai_tro === 'marketing', `Quản trị tạo tài khoản Marketing → 201 (${r.status})`);
    r = await mk('POST', '/api/admin/users', { ho_ten: 'X Y', email: 'x.test@example.com', so_dien_thoai: '0900009992', vai_tro: 'marketing' });
    check(r.status === 403, `Marketing tạo tài khoản → 403 (${r.status})`);
  } finally {
    server.close();
    // Dọn: file ảnh đã tải lên, bài, banner, tài khoản thử
    for (const id of created.posts) {
      const [[row]] = await pool.execute('SELECT anh_dai_dien FROM bai_viet WHERE id = ?', [id]);
      if (row && row.anh_dai_dien && row.anh_dai_dien.startsWith('/uploads/posts/')) {
        fs.rmSync(path.join(uploadDir('posts'), path.basename(row.anh_dai_dien)), { force: true });
      }
      await pool.execute('DELETE FROM bai_viet WHERE id = ?', [id]);
    }
    for (const id of created.banners) await pool.execute('DELETE FROM banner WHERE id = ?', [id]);
    for (const id of created.users) await pool.execute('DELETE FROM nguoi_dung WHERE id = ?', [id]);
    console.log('\nĐã dọn dữ liệu thử.');
  }
}

main()
  .then(() => console.log(failed ? `\nCÓ ${failed} KIỂM TRA LỖI` : '\nTất cả kiểm tra đều ĐẠT'))
  .catch((err) => { console.error('Lỗi chạy script:', err); failed += 1; })
  .finally(async () => {
    await store.close().catch(() => {});
    await pool.end().catch(() => {});
    process.exit(failed ? 1 : 0);
  });
