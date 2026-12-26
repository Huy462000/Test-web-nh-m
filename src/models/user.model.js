// SQL cho bảng nguoi_dung (tài khoản khách và nhân viên).
// Mọi hàm nhận thêm conn (tùy chọn) để dùng chung transaction; không truyền thì dùng pool.
const { pool } = require('../config/db');

// Các cột cần cho đăng nhập (có mat_khau – KHÔNG bao giờ trả cột này ra API)
const LOGIN_COLUMNS = 'id, ho_ten, email, so_dien_thoai, mat_khau, vai_tro, trang_thai, so_lan_sai, khoa_den, phai_doi_mat_khau, (khoa_den IS NOT NULL AND khoa_den > NOW()) AS dang_bi_khoa';

/** Tìm tài khoản theo email HOẶC số điện thoại (dùng khi đăng nhập). */
async function findByEmailOrPhone(value, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT ${LOGIN_COLUMNS} FROM nguoi_dung WHERE email = ? OR so_dien_thoai = ? LIMIT 1`,
    [value, value]
  );
  return rows[0] || null;
}

/** Tìm tài khoản theo email (dùng khi quên mật khẩu). */
async function findByEmail(email, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT id, ho_ten, email, trang_thai FROM nguoi_dung WHERE email = ? LIMIT 1',
    [email]
  );
  return rows[0] || null;
}

/** Thông tin công khai của 1 tài khoản (không có mật khẩu). */
async function findById(id, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT id, ho_ten, email, so_dien_thoai, vai_tro, trang_thai, phai_doi_mat_khau FROM nguoi_dung WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

/** Kiểm tra email / số điện thoại đã có người dùng chưa. Trả { email: true/false, phone: true/false }. */
async function existsEmailOrPhone(email, phone, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT email, so_dien_thoai FROM nguoi_dung WHERE email = ? OR so_dien_thoai = ?',
    [email, phone]
  );
  return {
    email: rows.some((r) => r.email.toLowerCase() === email.toLowerCase()),
    phone: rows.some((r) => r.so_dien_thoai === phone),
  };
}

/** Tạo tài khoản khách mới. matKhauHash là chuỗi bcrypt. Trả id mới. */
async function create({ hoTen, email, soDienThoai, matKhauHash }, conn = pool) {
  const [result] = await conn.execute(
    "INSERT INTO nguoi_dung (ho_ten, email, so_dien_thoai, mat_khau, vai_tro) VALUES (?, ?, ?, ?, 'khach')",
    [hoTen, email, soDienThoai, matKhauHash]
  );
  return result.insertId;
}

/**
 * Quản trị tạo tài khoản nhân viên (F17): vai trò dieu_hanh / quan_tri, mật khẩu tạm (chuỗi bcrypt),
 * phai_doi_mat_khau = 1 → lần đăng nhập đầu phải đổi mật khẩu. Trả id mới.
 */
async function createStaff({ hoTen, email, soDienThoai, matKhauHash, vaiTro }, conn = pool) {
  const [result] = await conn.execute(
    'INSERT INTO nguoi_dung (ho_ten, email, so_dien_thoai, mat_khau, vai_tro, phai_doi_mat_khau) VALUES (?, ?, ?, ?, ?, 1)',
    [hoTen, email, soDienThoai, matKhauHash, vaiTro]
  );
  return result.insertId;
}

/** Tăng số lần sai mật khẩu thêm 1, trả số lần sai mới. */
async function increaseFailedLogin(id, conn = pool) {
  await conn.execute('UPDATE nguoi_dung SET so_lan_sai = so_lan_sai + 1 WHERE id = ?', [id]);
  const [rows] = await conn.execute('SELECT so_lan_sai FROM nguoi_dung WHERE id = ?', [id]);
  return rows[0] ? rows[0].so_lan_sai : 0;
}

/** Khóa đăng nhập tới NOW() + số phút, đồng thời đưa bộ đếm sai về 0. */
async function lockUntil(id, minutes, conn = pool) {
  await conn.execute(
    'UPDATE nguoi_dung SET khoa_den = DATE_ADD(NOW(), INTERVAL ? MINUTE), so_lan_sai = 0 WHERE id = ?',
    [minutes, id]
  );
}

/** Đăng nhập đúng hoặc đặt lại mật khẩu: xóa bộ đếm sai và thời gian khóa. */
async function resetFailedLogin(id, conn = pool) {
  await conn.execute('UPDATE nguoi_dung SET so_lan_sai = 0, khoa_den = NULL WHERE id = ?', [id]);
}

/** Đổi mật khẩu (chuỗi bcrypt). Đặt mật khẩu mới thì hết "mật khẩu tạm" (F17). */
async function updatePassword(id, matKhauHash, conn = pool) {
  await conn.execute('UPDATE nguoi_dung SET mat_khau = ?, phai_doi_mat_khau = 0 WHERE id = ?', [matKhauHash, id]);
}

/* ---------- Hồ sơ cá nhân (F08) ---------- */

/** Hồ sơ hiển thị ở trang /tai-khoan (không có mật khẩu). */
async function findProfileById(id, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT id, ho_ten, email, so_dien_thoai, lien_he_khan_cap, vai_tro FROM nguoi_dung WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

/** Chuỗi bcrypt của 1 tài khoản (chỉ dùng để so mật khẩu cũ khi đổi mật khẩu). */
async function findPasswordById(id, conn = pool) {
  const [rows] = await conn.execute('SELECT mat_khau FROM nguoi_dung WHERE id = ?', [id]);
  return rows[0] ? rows[0].mat_khau : null;
}

/** Số điện thoại đã thuộc về tài khoản KHÁC chưa. */
async function isPhoneTakenByOther(phone, id, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT 1 FROM nguoi_dung WHERE so_dien_thoai = ? AND id <> ? LIMIT 1',
    [phone, id]
  );
  return rows.length > 0;
}

/** Cập nhật họ tên, số điện thoại, liên hệ khẩn cấp (không đổi email). */
async function updateProfile(id, { hoTen, soDienThoai, lienHeKhanCap }, conn = pool) {
  await conn.execute(
    'UPDATE nguoi_dung SET ho_ten = ?, so_dien_thoai = ?, lien_he_khan_cap = ? WHERE id = ?',
    [hoTen, soDienThoai, lienHeKhanCap, id]
  );
}

/* ---------- Trang quản trị: người dùng (F17, F24) ---------- */

const escapeLike = (text) => text.replace(/[\\%_]/g, (c) => '\\' + c);

/** f: { q (họ tên / email / SĐT), vaiTro, trangThai } */
function buildAdminWhere(f) {
  const where = [];
  const params = [];
  if (f.vaiTro) { where.push('nd.vai_tro = ?'); params.push(f.vaiTro); }
  if (f.trangThai) { where.push('nd.trang_thai = ?'); params.push(f.trangThai); }
  if (f.q) {
    const like = '%' + escapeLike(f.q) + '%';
    where.push('(nd.ho_ten LIKE ? OR nd.email LIKE ? OR nd.so_dien_thoai LIKE ?)');
    params.push(like, like, like);
  }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

/** Danh sách tài khoản (không có mật khẩu), mới tạo trước, kèm số đơn đã đặt. */
async function findAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.query(
    `SELECT nd.id, nd.ho_ten, nd.email, nd.so_dien_thoai, nd.vai_tro, nd.trang_thai,
            nd.phai_doi_mat_khau, nd.ly_do_khoa,
            DATE_FORMAT(nd.khoa_luc, '%Y-%m-%d %H:%i:%s') AS khoa_luc,
            nk.ho_ten AS nguoi_khoa,
            DATE_FORMAT(nd.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
            (SELECT COUNT(*) FROM don_dat d WHERE d.nguoi_dung_id = nd.id) AS so_don
     FROM nguoi_dung nd
     LEFT JOIN nguoi_dung nk ON nk.id = nd.nguoi_khoa_id
     ${sql}
     ORDER BY nd.ngay_tao DESC, nd.id DESC
     LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return rows.map((r) => ({
    ...r, so_don: Number(r.so_don), phai_doi_mat_khau: Number(r.phai_doi_mat_khau) === 1,
  }));
}

async function countAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS tong FROM nguoi_dung nd ${sql}`, params);
  return Number(rows[0].tong);
}

/** Khóa dòng tài khoản trong transaction (đổi trạng thái / vai trò). */
async function lockById(id, conn) {
  const [rows] = await conn.execute(
    'SELECT id, ho_ten, vai_tro, trang_thai FROM nguoi_dung WHERE id = ? FOR UPDATE',
    [id]
  );
  return rows[0] || null;
}

/** Khóa tài khoản, lưu lý do + thời điểm + người khóa (chỉ giữ lần khóa gần nhất). */
async function lockAccount(id, { lyDo, nguoiKhoaId }, conn = pool) {
  await conn.execute(
    "UPDATE nguoi_dung SET trang_thai = 'khoa', ly_do_khoa = ?, khoa_luc = NOW(), nguoi_khoa_id = ? WHERE id = ?",
    [lyDo, nguoiKhoaId, id]
  );
}

/** Mở khóa: xóa bộ đếm sai mật khẩu; GIỮ lý do lần khóa gần nhất để xem lại. */
async function unlockAccount(id, conn = pool) {
  await conn.execute(
    "UPDATE nguoi_dung SET trang_thai = 'hoat_dong', so_lan_sai = 0, khoa_den = NULL WHERE id = ?",
    [id]
  );
}

async function setRole(id, vaiTro, conn = pool) {
  await conn.execute('UPDATE nguoi_dung SET vai_tro = ? WHERE id = ?', [vaiTro, id]);
}

module.exports = {
  findAdminList, countAdminList, lockById, lockAccount, unlockAccount, setRole, createStaff,
  findByEmailOrPhone, findByEmail, findById, existsEmailOrPhone, create,
  increaseFailedLogin, lockUntil, resetFailedLogin, updatePassword,
  findProfileById, findPasswordById, isPhoneTakenByOther, updateProfile,
};
