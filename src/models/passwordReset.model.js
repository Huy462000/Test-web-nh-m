// SQL cho bảng dat_lai_mat_khau (token quên mật khẩu).
// Chỉ lưu SHA-256 của token, không lưu token gốc (docs/DATABASE.md mục 2.14).
const { pool } = require('../config/db');

/** Lưu token mới, hết hạn sau số phút cho trước. */
async function create(userId, tokenHash, minutes, conn = pool) {
  await conn.execute(
    'INSERT INTO dat_lai_mat_khau (nguoi_dung_id, token_hash, het_han) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))',
    [userId, tokenHash, minutes]
  );
}

/**
 * Tìm token còn dùng được (chưa dùng, chưa hết hạn).
 * Khi chạy trong transaction (có conn) thì khóa dòng bằng FOR UPDATE
 * để 2 yêu cầu cùng lúc không dùng được 1 token 2 lần.
 */
async function findValidByHash(tokenHash, conn) {
  const lock = conn ? ' FOR UPDATE' : '';
  const [rows] = await (conn || pool).execute(
    `SELECT id, nguoi_dung_id FROM dat_lai_mat_khau
     WHERE token_hash = ? AND da_dung = 0 AND het_han > NOW()${lock}`,
    [tokenHash]
  );
  return rows[0] || null;
}

/** Đánh dấu token đã dùng. */
async function markUsed(id, conn = pool) {
  await conn.execute('UPDATE dat_lai_mat_khau SET da_dung = 1 WHERE id = ?', [id]);
}

/** Vô hiệu mọi token chưa dùng của 1 tài khoản (khi tạo token mới hoặc đã đổi mật khẩu). */
async function invalidateAllOfUser(userId, conn = pool) {
  await conn.execute('UPDATE dat_lai_mat_khau SET da_dung = 1 WHERE nguoi_dung_id = ? AND da_dung = 0', [userId]);
}

/** Số link đặt lại mật khẩu đã tạo cho 1 tài khoản trong `minutes` phút gần nhất (giới hạn theo email – L09). */
async function countRecentOfUser(userId, minutes, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT COUNT(*) AS n FROM dat_lai_mat_khau WHERE nguoi_dung_id = ? AND ngay_tao > DATE_SUB(NOW(), INTERVAL ? MINUTE)',
    [userId, minutes]
  );
  return Number(rows[0].n);
}

module.exports = { create, findValidByHash, markUsed, invalidateAllOfUser, countRecentOfUser };
