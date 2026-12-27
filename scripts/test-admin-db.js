// Kiểm thử trang quản trị lần 2 với CSDL thật (chạy tay, KHÔNG nằm trong npm test vì cần MySQL):
//   node scripts/test-admin-db.js
// Cần: MySQL đang chạy, đã "npm run db:seed", bảng tu_van có cột ghi_chu_noi_bo (docs/DATABASE.md 2.13).
// Script tự dọn dữ liệu thử (đợt, đơn) và trả lại trạng thái khach2 + yêu cầu tư vấn khi chạy xong.
// Đừng cắt ngang giữa chừng (Ctrl+C, hoặc "| head") – nếu lỡ: chạy lại script để mở khóa khach2; đơn thử còn sót có người đi tên "Người Thử Nghiệm".
// Kiểm tra:
//   1. Qua HTTP (server chạy tạm trên cổng ngẫu nhiên): dieu_hanh không đổi được vai trò / không xem người dùng (403);
//      khóa khach2 → phiên đang mở của khach2 bị đăng xuất ngay (401), đăng nhập lại → 403; admin không tự khóa mình.
//      (Bỏ qua phần này nếu mật khẩu demo trong .env không khớp CSDL – L13.)
//   2. Hủy cả đợt: đơn cho_thanh_toan → da_huy, da_xac_nhan → can_hoan_tien, het_han giữ nguyên, đợt → huy,
//      có nhật ký ghi người thực hiện + lý do, email in ra terminal; hủy lần 2 → 409.
//   3. Đơn: hoàn thành trước ngày về → 409; sau ngày về → hoan_thanh; can_hoan_tien → da_hoan_tien (kèm số tiền, ngày hoàn).
//   4. CSV người đi chỉ gồm đơn da_xac_nhan.
//   5. Doanh thu theo tháng khớp câu SQL đếm tay.
//   6. Tư vấn: đổi trạng thái + ghi chú, ghi người xử lý.
//   7. F17 (qua HTTP): admin tạo tài khoản nhân viên → nhận mật khẩu tạm 1 lần; đăng nhập bằng mật khẩu tạm →
//      /api/auth/me có phai_doi_mat_khau, API quản trị bị chặn 403 cho tới khi đổi mật khẩu; dieu_hanh không tạo được;
//      trùng email → 409; vai trò khach → 400. Khóa bắt buộc lý do, lưu người khóa; mở khóa vẫn giữ lý do.
//      Tài khoản thử có email nv-thu-nghiem-...@trekaholic.local, bị xóa khi chạy xong.
// scripts/ là công cụ chạy tay nên được viết SQL trực tiếp.
const crypto = require('crypto');
const env = require('../src/config/env');
const { pool } = require('../src/config/db');
const app = require('../src/app');
const { store } = require('../src/config/session');
const departureService = require('../src/services/admin/departure.service');
const orderService = require('../src/services/admin/order.service');
const reportService = require('../src/services/admin/report.service');
const consultationService = require('../src/services/admin/consultation.service');
const authService = require('../src/services/auth.service');
const { todayVN } = require('../src/services/tour.service');

let failed = 0;
function check(ok, message) {
  console.log((ok ? '  ĐẠT   ' : '  LỖI   ') + message);
  if (!ok) failed += 1;
}
async function expectError(promise, status, message) {
  try {
    await promise;
    check(false, `${message} (không có lỗi)`);
  } catch (err) {
    check(err.status === status, `${message} (${err.status} ${err.message})`);
  }
}

async function user(email) {
  const [rows] = await pool.execute('SELECT id, ho_ten, vai_tro, trang_thai FROM nguoi_dung WHERE email = ?', [email]);
  if (!rows[0]) throw new Error(`Không thấy tài khoản ${email} – hãy chạy npm run db:seed`);
  return rows[0];
}

function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const randomCode = () => 'TRK-' + crypto.randomBytes(6).toString('hex').toUpperCase().slice(0, 8);

// Chèn 1 đơn thử thẳng vào CSDL (không qua giỏ hàng) kèm 1 người đi
async function insertOrder(userId, depId, trangThai, soNguoi = 2, expiredMinutes = null) {
  const ma = randomCode();
  const hetHan = expiredMinutes === null ? 'NOW() + INTERVAL 15 MINUTE' : `NOW() - INTERVAL ${Number(expiredMinutes)} MINUTE`;
  const [r] = await pool.execute(
    `INSERT INTO don_dat (ma_don, nguoi_dung_id, lich_khoi_hanh_id, hang_ve, so_nguoi, don_gia_ve, tien_ve, tien_thue,
       giam_gia, tong_tien, trang_thai, het_han_luc, dong_y_mien_tru_luc)
     VALUES (?, ?, ?, 'tron_goi', ?, 1000000, ?, 0, 0, ?, ?, ${hetHan}, NOW())`,
    [ma, userId, depId, soNguoi, soNguoi * 1000000, soNguoi * 1000000, trangThai]
  );
  await pool.execute(
    "INSERT INTO nguoi_di (don_dat_id, ho_ten, nam_sinh, so_dien_thoai) VALUES (?, 'Người Thử Nghiệm', 1995, '0900000000')",
    [r.insertId]
  );
  return { id: r.insertId, ma };
}

async function status(orderId) {
  const [[row]] = await pool.execute('SELECT trang_thai FROM don_dat WHERE id = ?', [orderId]);
  return row.trang_thai;
}

/* ---------------- HTTP: gọi API như trình duyệt ---------------- */
function httpClient(base) {
  let cookie = '';
  return async function call(method, path, body) {
    const headers = { Accept: 'application/json', Origin: env.appUrl };
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(base + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const setCookie = res.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const type = res.headers.get('content-type') || '';
    const data = type.includes('json') ? await res.json() : await res.text();
    return { status: res.status, data, type };
  };
}

async function httpTests(admin, dieuHanh, k2, csvDepId) {
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const asK2 = httpClient(base);
    const asDh = httpClient(base);
    const asAdmin = httpClient(base);
    const login = (c, email) => c('POST', '/api/auth/login', { tai_khoan: email, mat_khau: env.demoPassword });

    const l1 = await login(asK2, 'khach2@trekaholic.local');
    if (l1.status !== 200) {
      console.log(`  BỎ QUA  Không đăng nhập được bằng DEMO_PASSWORD trong .env (${l1.status}) – xem L13. Phần HTTP không chạy.`);
      return;
    }
    await login(asDh, 'dieuhanh@trekaholic.local');
    await login(asAdmin, 'admin@trekaholic.local');

    let r = await asDh('PATCH', `/api/admin/users/${k2.id}/role`, { vai_tro: 'quan_tri' });
    check(r.status === 403, `dieu_hanh đổi vai trò khach2 → ${r.status}`);
    r = await asDh('GET', '/api/admin/users');
    check(r.status === 403, `dieu_hanh xem danh sách người dùng → ${r.status}`);
    r = await asDh('GET', '/api/admin/reports/summary');
    check(r.status === 403, `dieu_hanh xem thống kê → ${r.status}`);
    r = await asDh('POST', `/api/admin/departures/${csvDepId}/cancel`, { ly_do: 'Thử quyền điều hành' });
    check(r.status === 403, `dieu_hanh hủy cả đợt → ${r.status}`);
    r = await asDh('GET', '/api/admin/orders');
    check(r.status === 200 && r.data.success, `dieu_hanh xem đơn hàng → ${r.status}`);
    r = await asDh('GET', '/api/admin/consultations');
    check(r.status === 200, `dieu_hanh xem tư vấn → ${r.status}`);
    r = await asDh('GET', `/api/admin/departures/${csvDepId}/travelers.csv`);
    check(r.status === 200 && r.type.startsWith('text/csv'), `dieu_hanh tải CSV người đi → ${r.status} ${r.type}`);
    r = await asK2('GET', '/api/admin/orders');
    check(r.status === 403, `khach2 gọi API quản trị → ${r.status}`);

    r = await asK2('GET', '/api/auth/me');
    check(r.status === 200, 'khach2 đang đăng nhập (/api/auth/me → 200)');
    r = await asAdmin('PATCH', `/api/admin/users/${k2.id}/status`, { trang_thai: 'khoa' });
    check(r.status === 400, `admin khóa khach2 KHÔNG có lý do → ${r.status} "${r.data.message}"`);
    r = await asAdmin('PATCH', `/api/admin/users/${k2.id}/status`, { trang_thai: 'khoa', ly_do: 'Thử khóa: đặt đơn ảo nhiều lần' });
    check(r.status === 200, `admin khóa khach2 kèm lý do → ${r.status}`);
    const findK2 = async () => (await asAdmin('GET', '/api/admin/users?q=khach2%40trekaholic.local')).data.data.items[0];
    let row = await findK2();
    check(row && row.trang_thai === 'khoa' && row.ly_do_khoa === 'Thử khóa: đặt đơn ảo nhiều lần'
      && row.nguoi_khoa === admin.ho_ten && !!row.khoa_luc, `Danh sách hiện lý do + người khóa (${row && row.nguoi_khoa}) + thời điểm`);
    r = await asK2('GET', '/api/auth/me');
    check(r.status === 401 && /bị khóa/.test(r.data.message), `Phiên đang mở của khach2 bị đăng xuất ngay → ${r.status} "${r.data.message}"`);
    r = await asK2('GET', '/api/auth/me');
    check(r.status === 401, `Lần gọi sau vẫn 401 (phiên cũ đã bỏ) → ${r.status}`);
    r = await login(asK2, 'khach2@trekaholic.local');
    check(r.status === 403, `khach2 đăng nhập lại khi bị khóa → ${r.status} "${r.data.message}"`);
    r = await asAdmin('PATCH', `/api/admin/users/${k2.id}/status`, { trang_thai: 'hoat_dong' });
    check(r.status === 200, `admin mở khóa khach2 → ${r.status}`);
    row = await findK2();
    check(row.trang_thai === 'hoat_dong' && row.ly_do_khoa === 'Thử khóa: đặt đơn ảo nhiều lần', 'Mở khóa vẫn giữ lý do lần khóa gần nhất');
    r = await login(asK2, 'khach2@trekaholic.local');
    check(r.status === 200, `khach2 đăng nhập lại sau khi mở khóa → ${r.status}`);

    r = await asAdmin('PATCH', `/api/admin/users/${admin.id}/status`, { trang_thai: 'khoa' });
    check(r.status === 403, `admin tự khóa mình → ${r.status} "${r.data.message}"`);
    r = await asAdmin('PATCH', `/api/admin/users/${admin.id}/role`, { vai_tro: 'khach' });
    check(r.status === 403, `admin tự hạ quyền → ${r.status}`);

    // Đổi vai trò có hiệu lực ngay: hạ dieu_hanh xuống khach → phiên đang mở mất quyền quản trị
    r = await asAdmin('PATCH', `/api/admin/users/${dieuHanh.id}/role`, { vai_tro: 'khach' });
    check(r.status === 200, 'admin hạ dieu_hanh xuống khach');
    r = await asDh('GET', '/api/admin/orders');
    check(r.status === 403, `Phiên đang mở của người vừa bị hạ quyền → ${r.status}`);
    r = await asAdmin('PATCH', `/api/admin/users/${dieuHanh.id}/role`, { vai_tro: 'dieu_hanh' });
    check(r.status === 200, 'Trả lại vai trò dieu_hanh');

    r = await asAdmin('GET', '/api/admin/reports/summary');
    check(r.status === 200 && r.data.data.doanh_thu_theo_thang.length === 12, `admin xem thống kê → ${r.status}`);

    /* ---------- 7. F17: tạo tài khoản nhân viên + mật khẩu tạm ---------- */
    const tag = crypto.randomBytes(3).toString('hex');
    const staff = {
      ho_ten: 'Nhân Viên Thử Nghiệm',
      email: `nv-thu-nghiem-${tag}@trekaholic.local`,
      so_dien_thoai: '09' + String(crypto.randomInt(10 ** 8)).padStart(8, '0'),
      vai_tro: 'dieu_hanh',
    };
    r = await asDh('POST', '/api/admin/users', staff);
    check(r.status === 403, `dieu_hanh tạo tài khoản nhân viên → ${r.status}`);
    r = await asAdmin('POST', '/api/admin/users', { ...staff, vai_tro: 'khach' });
    check(r.status === 400 && r.data.errors && r.data.errors.vai_tro, `Tạo tài khoản vai trò khach → ${r.status}`);
    r = await asAdmin('POST', '/api/admin/users', { ...staff, email: 'khach1@trekaholic.local' });
    check(r.status === 409 && r.data.errors && r.data.errors.email, `Tạo tài khoản trùng email → ${r.status} "${r.data.message}"`);
    r = await asAdmin('POST', '/api/admin/users', staff);
    const tempPw = r.data.data && r.data.data.mat_khau_tam;
    check(r.status === 201 && typeof tempPw === 'string' && tempPw.length === 12, `admin tạo tài khoản Điều hành → ${r.status}, nhận mật khẩu tạm 12 ký tự`);
    const [[dbStaff]] = await pool.execute('SELECT mat_khau, phai_doi_mat_khau, vai_tro FROM nguoi_dung WHERE email = ?', [staff.email]);
    check(dbStaff && dbStaff.mat_khau.startsWith('$2') && dbStaff.mat_khau !== tempPw && dbStaff.phai_doi_mat_khau === 1,
      'CSDL lưu mật khẩu tạm dạng bcrypt, phai_doi_mat_khau = 1');
    r = await asAdmin('GET', '/api/admin/users?q=' + encodeURIComponent(staff.email));
    check(r.data.data.items[0].phai_doi_mat_khau === true && !('mat_khau' in r.data.data.items[0]) && !('mat_khau_tam' in r.data.data.items[0]),
      'Danh sách có cờ "chưa đổi mật khẩu tạm", không có mật khẩu');

    const asStaff = httpClient(base);
    r = await asStaff('POST', '/api/auth/login', { tai_khoan: staff.email, mat_khau: tempPw });
    check(r.status === 200 && r.data.data.phai_doi_mat_khau === true, `Nhân viên đăng nhập bằng mật khẩu tạm → ${r.status}, phai_doi_mat_khau = true`);
    r = await asStaff('GET', '/api/auth/me');
    check(r.status === 200 && r.data.data.phai_doi_mat_khau === true, '/api/auth/me báo phải đổi mật khẩu');
    r = await asStaff('GET', '/api/admin/orders');
    check(r.status === 403 && /đổi mật khẩu tạm/.test(r.data.message), `Chưa đổi mật khẩu → API quản trị bị chặn ${r.status} "${r.data.message}"`);
    r = await asStaff('GET', '/api/account/profile');
    check(r.status === 403, `Chưa đổi mật khẩu → API tài khoản bị chặn ${r.status}`);
    r = await asStaff('GET', '/api/tours');
    check(r.status === 200, `API công khai vẫn dùng được → ${r.status}`);
    r = await asStaff('PUT', '/api/account/password', { mat_khau_cu: 'sai-mat-khau-1', mat_khau_moi: 'MatKhauMoi123' });
    check(r.status === 400, `Đổi mật khẩu với mật khẩu tạm sai → ${r.status}`);
    r = await asStaff('PUT', '/api/account/password', { mat_khau_cu: tempPw, mat_khau_moi: 'MatKhauMoi123' });
    check(r.status === 200, `Đổi mật khẩu tạm → ${r.status}`);
    r = await asStaff('GET', '/api/auth/me');
    check(r.status === 200 && r.data.data.phai_doi_mat_khau === false, 'Sau khi đổi: phai_doi_mat_khau = false');
    r = await asStaff('GET', '/api/admin/orders');
    check(r.status === 200, `Sau khi đổi: vào được API quản trị → ${r.status}`);
    r = await asStaff('GET', '/api/admin/users');
    check(r.status === 403, `Nhân viên Điều hành mới vẫn không xem được người dùng → ${r.status}`);
    const asStaff2 = httpClient(base);
    r = await asStaff2('POST', '/api/auth/login', { tai_khoan: staff.email, mat_khau: tempPw });
    check(r.status === 401, `Mật khẩu tạm cũ không dùng được nữa → ${r.status}`);
  } finally {
    server.close();
  }
}

async function main() {
  const admin = await user('admin@trekaholic.local');
  const dieuHanh = await user('dieuhanh@trekaholic.local');
  const k1 = await user('khach1@trekaholic.local');
  const k2 = await user('khach2@trekaholic.local');
  const today = todayVN();
  const createdDeps = [];
  const createdOrders = [];
  const [[tour]] = await pool.query("SELECT id, ten_tour FROM tour WHERE trang_thai = 'hien' ORDER BY id LIMIT 1");
  const [[consult]] = await pool.query('SELECT id, trang_thai, ghi_chu_noi_bo, nguoi_xu_ly_id FROM tu_van ORDER BY id LIMIT 1');
  const [[k2Lock]] = await pool.execute('SELECT ly_do_khoa, khoa_luc, nguoi_khoa_id FROM nguoi_dung WHERE id = ?', [k2.id]);

  try {
    /* ---------- Chuẩn bị: 1 đợt thử ở xa (không trùng ngày đợt mẫu) ---------- */
    const dep = await departureService.createDeparture({
      tour_id: tour.id, ngay_di: addDays(today, 600 + Math.floor(Math.random() * 100)),
      so_cho: 20, so_khach_toi_thieu: 2, gia_tron_goi: 1000000, gia_tu_tuc: 800000,
    });
    createdDeps.push(dep.id);
    const pending = await insertOrder(k1.id, dep.id, 'cho_thanh_toan', 2);
    const paid = await insertOrder(k2.id, dep.id, 'da_xac_nhan', 3);
    const expired = await insertOrder(k2.id, dep.id, 'het_han', 1, 60);
    createdOrders.push(pending.id, paid.id, expired.id);

    /* ---------- 1. HTTP ---------- */
    console.log('1. Phân quyền và khóa tài khoản qua HTTP');
    await httpTests(admin, dieuHanh, k2, dep.id);
    // Phòng khi phần HTTP lỗi giữa chừng: trả lại trạng thái tài khoản
    await pool.execute("UPDATE nguoi_dung SET trang_thai = 'hoat_dong' WHERE id = ?", [k2.id]);
    await pool.execute("UPDATE nguoi_dung SET vai_tro = 'dieu_hanh' WHERE id = ?", [dieuHanh.id]);

    console.log('\n   Middleware gọi trực tiếp (không cần mật khẩu)');
    check((await authService.getSessionUser(k2.id)).vai_tro === 'khach', 'getSessionUser(khach2) khi đang hoạt động');
    await pool.execute("UPDATE nguoi_dung SET trang_thai = 'khoa' WHERE id = ?", [k2.id]);
    check(await authService.getSessionUser(k2.id) === null, 'getSessionUser(khach2) khi bị khóa → null (phiên bị bỏ)');
    await pool.execute("UPDATE nguoi_dung SET trang_thai = 'hoat_dong' WHERE id = ?", [k2.id]);

    /* ---------- 4. CSV ---------- */
    console.log('\n4. CSV người đi của đợt (chỉ đơn đã xác nhận)');
    const file = await departureService.exportTravelersCsv(dep.id);
    const lines = file.content.trim().split('\r\n');
    check(file.so_nguoi === 1 && lines.length === 2, `CSV có ${file.so_nguoi} người đi (chỉ đơn ${paid.ma}), ${lines.length} dòng kể cả tiêu đề`);
    check(lines[1].includes(paid.ma) && !file.content.includes(pending.ma), 'Không có đơn chờ thanh toán trong CSV');

    /* ---------- 2. Hủy cả đợt ---------- */
    console.log('\n2. Hủy cả đợt khởi hành (xem email in ra terminal ở trên dòng kết quả)');
    await expectError(departureService.cancelDeparture(dep.id, { ly_do: 'mưa' }, admin.id), 400, 'Lý do quá ngắn → 400');
    const result = await departureService.cancelDeparture(dep.id, { ly_do: 'Dự báo bão lớn, đóng cửa rừng' }, admin.id);
    check(result.so_don_huy === 1 && result.so_don_can_hoan_tien === 1, `Kết quả: ${result.so_don_huy} đơn hủy, ${result.so_don_can_hoan_tien} đơn chờ hoàn tiền`);
    check(result.so_email_da_gui === 2, `Đã gửi/in ${result.so_email_da_gui} email`);
    check(await status(pending.id) === 'da_huy', `Đơn chờ thanh toán ${pending.ma} → da_huy`);
    check(await status(paid.id) === 'can_hoan_tien', `Đơn đã thanh toán ${paid.ma} → can_hoan_tien`);
    check(await status(expired.id) === 'het_han', `Đơn hết hạn ${expired.ma} giữ nguyên het_han`);
    check(result.dot.trang_thai === 'huy' && result.dot.so_da_dat === 0, `Đợt → huy, số chỗ đã đặt = ${result.dot.so_da_dat}`);
    const [logs] = await pool.execute(
      "SELECT nguoi_thuc_hien_id, ghi_chu FROM nhat_ky_don WHERE don_dat_id IN (?, ?) AND ghi_chu LIKE 'Hủy cả đợt:%'",
      [pending.id, paid.id]
    );
    check(logs.length === 2 && logs.every((l) => l.nguoi_thuc_hien_id === admin.id), 'Nhật ký ghi người thực hiện (admin) + lý do cho 2 đơn');
    await expectError(departureService.cancelDeparture(dep.id, { ly_do: 'Hủy lần hai thử' }, admin.id), 409, 'Hủy lần 2 → 409');

    /* ---------- 3. Đổi trạng thái đơn ---------- */
    console.log('\n3. Nhân viên đổi trạng thái đơn (qua changeOrderStatus)');
    await expectError(orderService.changeStatus(paid.ma, { trang_thai: 'da_hoan_tien' }, dieuHanh.id), 400, 'Ghi nhận hoàn tiền không có lý do → 400');
    // F32 (2026-12-27): ghi nhận hoàn tiền bắt buộc số tiền + ngày hoàn
    await expectError(orderService.changeStatus(paid.ma, { trang_thai: 'da_hoan_tien', ly_do: 'CK hoàn tiền' }, dieuHanh.id), 400, 'Ghi nhận hoàn tiền thiếu số tiền/ngày → 400');
    const refunded = await orderService.changeStatus(paid.ma, {
      trang_thai: 'da_hoan_tien', ly_do: 'CK hoàn tiền', so_tien_hoan: 1000000, ngay_hoan_tien: todayVN(),
    }, dieuHanh.id);
    check(refunded.trang_thai === 'da_hoan_tien' && refunded.so_tien_hoan === 1000000, `can_hoan_tien → da_hoan_tien, lưu số tiền hoàn (${paid.ma})`);
    const lastLog = refunded.nhat_ky[refunded.nhat_ky.length - 1];
    check(lastLog.ghi_chu === `Đã hoàn 1.000.000đ ngày ${todayVN().split('-').reverse().join('/')}. CK hoàn tiền` && /Điều hành/.test(lastLog.nguoi_thuc_hien), `Nhật ký: "${lastLog.nguoi_thuc_hien}" – "${lastLog.ghi_chu}"`);

    const futureDep = await departureService.createDeparture({
      tour_id: tour.id, ngay_di: addDays(today, 500 + Math.floor(Math.random() * 90)),
      so_cho: 10, so_khach_toi_thieu: 1, gia_tron_goi: 1000000, gia_tu_tuc: 800000,
    });
    createdDeps.push(futureDep.id);
    const notYet = await insertOrder(k2.id, futureDep.id, 'da_xac_nhan', 1);
    createdOrders.push(notYet.id);
    check((await orderService.getOrder(notYet.ma)).hanh_dong.length === 0, 'Đơn chưa đi: không có nút "Hoàn thành"');
    await expectError(orderService.changeStatus(notYet.ma, { trang_thai: 'hoan_thanh', ly_do: 'Đánh dấu sớm' }, dieuHanh.id), 409, 'Hoàn thành trước ngày về → 409');
    await expectError(orderService.changeStatus(notYet.ma, { trang_thai: 'da_xac_nhan', ly_do: 'Xác nhận tay' }, dieuHanh.id), 400, 'Nhân viên xác nhận tay → 400');

    // Đợt đã qua (đợt có đơn hoàn thành mẫu của seed)
    const [[pastDep]] = await pool.query("SELECT id FROM lich_khoi_hanh WHERE ngay_ve < CURDATE() ORDER BY ngay_ve DESC LIMIT 1");
    if (pastDep) {
      const past = await insertOrder(k2.id, pastDep.id, 'da_xac_nhan', 1);
      createdOrders.push(past.id);
      const done = await orderService.changeStatus(past.ma, { trang_thai: 'hoan_thanh', ly_do: 'Đoàn đã về an toàn' }, admin.id);
      check(done.trang_thai === 'hoan_thanh', `Đơn của đợt đã kết thúc → hoan_thanh (${past.ma})`);
    } else {
      console.log('  BỎ QUA  Không có đợt nào đã kết thúc trong CSDL');
    }

    /* ---------- 5. Doanh thu ---------- */
    console.log('\n5. Doanh thu theo tháng khớp CSDL');
    const year = Number(today.slice(0, 4));
    for (const y of [year, year - 1]) {
      const summary = await reportService.getSummary({ nam: String(y) });
      const [rows] = await pool.query(
        `SELECT MONTH(ngay_tao) AS thang, SUM(tong_tien) AS dt, COUNT(*) AS so_don FROM don_dat
         WHERE trang_thai IN ('da_xac_nhan','hoan_thanh') AND YEAR(ngay_tao) = ? GROUP BY MONTH(ngay_tao)`,
        [y]
      );
      const manual = new Map(rows.map((r) => [Number(r.thang), Number(r.dt)]));
      const allMatch = summary.doanh_thu_theo_thang.every((m) => m.doanh_thu === (manual.get(m.thang) || 0));
      const total = [...manual.values()].reduce((a, b) => a + b, 0);
      check(allMatch && summary.tong_nam.doanh_thu === total, `Năm ${y}: 12 tháng khớp, tổng ${total.toLocaleString('vi-VN')}đ`);
      const [st] = await pool.query('SELECT COUNT(*) AS n FROM don_dat WHERE YEAR(ngay_tao) = ?', [y]);
      const sumStatus = summary.don_theo_trang_thai.reduce((a, s) => a + s.so_don, 0);
      check(sumStatus === Number(st[0].n), `Năm ${y}: tổng số đơn theo trạng thái = ${sumStatus}`);
    }
    const s = await reportService.getSummary({});
    check(s.top_tour.length <= 5 && s.lap_day.ti_le >= 0 && s.lap_day.ti_le <= 100, `Top tour: ${s.top_tour.length}, lấp đầy ${s.lap_day.ti_le}%, tư vấn mới ${s.so_tu_van_moi}`);

    /* ---------- 6. Tư vấn ---------- */
    console.log('\n6. Tư vấn: đổi trạng thái + ghi chú');
    if (consult) {
      const updated = await consultationService.updateConsultation(String(consult.id),
        { trang_thai: 'dang_xu_ly', ghi_chu_noi_bo: 'Đã gọi, khách hẹn gọi lại' }, dieuHanh.id);
      check(updated.trang_thai === 'dang_xu_ly' && updated.ghi_chu_noi_bo === 'Đã gọi, khách hẹn gọi lại'
        && updated.nguoi_xu_ly === dieuHanh.ho_ten, `Yêu cầu #${consult.id} → Đang xử lý, có ghi chú, người xử lý ${updated.nguoi_xu_ly}`);
      const list = await consultationService.listConsultations({ trang_thai: 'dang_xu_ly' });
      check(list.items.some((c) => c.id === consult.id), 'Lọc "Đang xử lý" thấy yêu cầu vừa đổi');
    } else {
      console.log('  BỎ QUA  Chưa có yêu cầu tư vấn nào');
    }
  } finally {
    // Dọn dữ liệu thử
    if (createdOrders.length) {
      const marks = createdOrders.map(() => '?').join(',');
      await pool.execute(`DELETE FROM don_dat WHERE id IN (${marks})`, createdOrders); // nhat_ky_don, nguoi_di xóa theo (CASCADE)
    }
    for (const id of createdDeps) await pool.execute('DELETE FROM lich_khoi_hanh WHERE id = ?', [id]);
    if (consult) {
      await pool.execute('UPDATE tu_van SET trang_thai = ?, ghi_chu_noi_bo = ?, nguoi_xu_ly_id = ? WHERE id = ?',
        [consult.trang_thai, consult.ghi_chu_noi_bo, consult.nguoi_xu_ly_id, consult.id]);
    }
    await pool.execute("UPDATE nguoi_dung SET trang_thai = 'hoat_dong', so_lan_sai = 0, khoa_den = NULL WHERE id = ?", [k2.id]);
    await pool.execute('UPDATE nguoi_dung SET ly_do_khoa = ?, khoa_luc = ?, nguoi_khoa_id = ? WHERE id = ?',
      [k2Lock.ly_do_khoa, k2Lock.khoa_luc, k2Lock.nguoi_khoa_id, k2.id]);
    await pool.execute("UPDATE nguoi_dung SET vai_tro = 'dieu_hanh' WHERE id = ?", [dieuHanh.id]);
    // Tài khoản nhân viên thử (kể cả lần chạy trước bị cắt ngang)
    await pool.execute("DELETE FROM nguoi_dung WHERE email LIKE 'nv-thu-nghiem-%@trekaholic.local'");
    console.log('\nĐã dọn dữ liệu thử.');
  }
}

main()
  .then(() => {
    console.log(failed ? `\nCÓ ${failed} KIỂM TRA LỖI` : '\nTất cả kiểm tra đều ĐẠT');
  })
  .catch((err) => {
    console.error('Lỗi chạy script:', err);
    failed += 1;
  })
  .finally(async () => {
    await store.close().catch(() => {});
    await pool.end().catch(() => {});
    process.exit(failed ? 1 : 0);
  });
