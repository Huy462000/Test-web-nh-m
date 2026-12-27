// SQL cho bảng don_dat (đơn đặt tour).
// Mọi hàm nhận thêm conn (tùy chọn) để dùng chung transaction; không truyền thì dùng pool.
const { pool } = require('../config/db');

/** Mã đơn đã có chưa (BR-07: kiểm tra trùng trước khi lưu). */
async function existsMaDon(maDon, conn = pool) {
  const [rows] = await conn.execute('SELECT 1 FROM don_dat WHERE ma_don = ? LIMIT 1', [maDon]);
  return rows.length > 0;
}

/** Số đơn 'hoan_thanh' của một người (dùng cho ưu đãi khách cũ – BR-04). */
async function countCompletedByUser(userId, conn = pool) {
  const [rows] = await conn.execute(
    "SELECT COUNT(*) AS n FROM don_dat WHERE nguoi_dung_id = ? AND trang_thai = 'hoan_thanh'",
    [userId]
  );
  return Number(rows[0].n);
}

/**
 * Tạo đơn mới trạng thái 'cho_thanh_toan'.
 * Hạn giữ chỗ và lúc đồng ý miễn trừ lấy theo giờ của CSDL (NOW()) để khớp với câu tính chỗ trống BR-01.
 * @returns {Promise<number>} id đơn vừa tạo
 */
async function create(o, conn = pool) {
  const [r] = await conn.execute(
    `INSERT INTO don_dat (ma_don, nguoi_dung_id, lich_khoi_hanh_id, hang_ve, so_nguoi, don_gia_ve,
       tien_ve, tien_thue, giam_gia, tong_tien, trang_thai, het_han_luc, dong_y_mien_tru_luc)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cho_thanh_toan', NOW() + INTERVAL ? MINUTE, NOW())`,
    [
      o.maDon, o.nguoiDungId, o.lichKhoiHanhId, o.hangVe, o.soNguoi, o.donGiaVe,
      o.tienVe, o.tienThue, o.giamGia, o.tongTien, o.holdMinutes,
    ]
  );
  return r.insertId;
}

/** Id các đơn 'cho_thanh_toan' đã quá hạn giữ chỗ (dùng index trang_thai, het_han_luc). */
async function findOverdueIds(limit = 100) {
  // LIMIT dùng pool.query (vẫn có dấu ?) vì mysql2 hay lỗi LIMIT trong prepared statement
  const [rows] = await pool.query(
    "SELECT id FROM don_dat WHERE trang_thai = 'cho_thanh_toan' AND het_han_luc <= NOW() ORDER BY id LIMIT ?",
    [limit]
  );
  return rows.map((r) => r.id);
}

/** Khóa 1 đơn để đổi trạng thái (bắt buộc truyền conn của transaction). */
async function lockById(id, conn) {
  const [rows] = await conn.execute(
    'SELECT id, trang_thai, lich_khoi_hanh_id, so_nguoi, (het_han_luc <= NOW()) AS da_qua_han FROM don_dat WHERE id = ? FOR UPDATE',
    [id]
  );
  return rows[0] || null;
}

/** Đổi trạng thái đơn. Chỉ booking.service.changeOrderStatus được gọi hàm này (BR-02). */
async function updateStatus(id, status, conn = pool) {
  await conn.execute('UPDATE don_dat SET trang_thai = ? WHERE id = ?', [status, id]);
}

/** Duyệt dời (F32): gắn đơn sang đợt mới. Giá giữ nguyên (quyết định 2026-12-27). */
async function moveToDeparture(id, lichKhoiHanhId, conn = pool) {
  await conn.execute('UPDATE don_dat SET lich_khoi_hanh_id = ? WHERE id = ?', [lichKhoiHanhId, id]);
}

/** Ghi nhận hoàn tiền thủ công: số tiền + ngày (ghi chú nằm trong nhat_ky_don). */
async function setRefund(id, soTien, ngay, conn = pool) {
  await conn.execute('UPDATE don_dat SET so_tien_hoan = ?, ngay_hoan_tien = ? WHERE id = ?', [soTien, ngay, id]);
}

/**
 * Chi tiết 1 đơn theo mã, CHỈ khi đơn thuộc về userId (khách chỉ xem được đơn của mình).
 * giay_con_lai: số giây còn giữ chỗ, tính bằng giờ CSDL (âm khi đã quá hạn).
 */
async function findByMaDonForUser(maDon, userId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT d.id, d.ma_don, d.hang_ve, d.so_nguoi, d.don_gia_ve, d.tien_ve, d.tien_thue, d.giam_gia, d.tong_tien,
            d.trang_thai, d.so_tien_hoan,
            DATE_FORMAT(d.ngay_hoan_tien, '%Y-%m-%d') AS ngay_hoan_tien,
            DATE_FORMAT(d.het_han_luc, '%Y-%m-%d %H:%i:%s') AS het_han_luc,
            DATE_FORMAT(d.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
            TIMESTAMPDIFF(SECOND, NOW(), d.het_han_luc) AS giay_con_lai,
            lk.id AS lich_khoi_hanh_id, lk.tour_id,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            DATE_FORMAT(lk.ngay_ve, '%Y-%m-%d') AS ngay_ve,
            t.slug, t.ten_tour, t.tinh, t.cap_do, t.thoi_luong, t.anh_dai_dien, t.trang_thai AS tour_trang_thai
     FROM don_dat d
     JOIN lich_khoi_hanh lk ON lk.id = d.lich_khoi_hanh_id
     JOIN tour t ON t.id = lk.tour_id
     WHERE d.ma_don = ? AND d.nguoi_dung_id = ?`,
    [maDon, userId]
  );
  return rows[0] || null;
}

/* ---------- Trang tài khoản (F13, BR-06) ---------- */

// Điều kiện lọc chung: đơn của 1 người, có thể lọc thêm theo trạng thái
function userFilter(userId, trangThai) {
  if (trangThai) return { where: 'd.nguoi_dung_id = ? AND d.trang_thai = ?', params: [userId, trangThai] };
  return { where: 'd.nguoi_dung_id = ?', params: [userId] };
}

/** Đếm số đơn của 1 người (lọc theo trạng thái nếu có). */
async function countByUser(userId, trangThai = null, conn = pool) {
  const f = userFilter(userId, trangThai);
  const [rows] = await conn.execute(`SELECT COUNT(*) AS n FROM don_dat d WHERE ${f.where}`, f.params);
  return Number(rows[0].n);
}

/**
 * Một trang danh sách đơn của 1 người, mới nhất trước.
 * con_han = 1 khi đơn đang chờ thanh toán và còn trong thời gian giữ chỗ (giờ CSDL).
 */
async function listByUser(userId, { trangThai = null, limit, offset }) {
  const f = userFilter(userId, trangThai);
  // LIMIT/OFFSET dùng pool.query (vẫn có dấu ?) vì mysql2 hay lỗi LIMIT trong prepared statement
  const [rows] = await pool.query(
    `SELECT d.ma_don, d.trang_thai, d.so_nguoi, d.tong_tien,
            DATE_FORMAT(d.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
            (d.trang_thai = 'cho_thanh_toan' AND d.het_han_luc > NOW()) AS con_han,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            DATE_FORMAT(lk.ngay_ve, '%Y-%m-%d') AS ngay_ve,
            t.slug, t.ten_tour, t.anh_dai_dien, t.thoi_luong
     FROM don_dat d
     JOIN lich_khoi_hanh lk ON lk.id = d.lich_khoi_hanh_id
     JOIN tour t ON t.id = lk.tour_id
     WHERE ${f.where}
     ORDER BY d.ngay_tao DESC, d.id DESC
     LIMIT ? OFFSET ?`,
    [...f.params, limit, offset]
  );
  return rows;
}

/** Các đơn 'hoan_thanh' của 1 người (lịch sử tour – BR-06), chuyến gần nhất trước. */
async function listCompletedByUser(userId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT d.id, d.ma_don, d.so_nguoi,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            DATE_FORMAT(lk.ngay_ve, '%Y-%m-%d') AS ngay_ve,
            t.slug, t.ten_tour, t.tinh, t.cap_do, t.thoi_luong, t.quang_duong_km, t.do_cao_tich_luy_m, t.anh_dai_dien
     FROM don_dat d
     JOIN lich_khoi_hanh lk ON lk.id = d.lich_khoi_hanh_id
     JOIN tour t ON t.id = lk.tour_id
     WHERE d.nguoi_dung_id = ? AND d.trang_thai = 'hoan_thanh'
     ORDER BY lk.ngay_di DESC, d.id DESC`,
    [userId]
  );
  return rows;
}

/** Id đơn theo mã, CHỈ khi đơn thuộc về userId (dùng khi khách tự hủy đơn). */
async function findIdByMaDonForUser(maDon, userId, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT id FROM don_dat WHERE ma_don = ? AND nguoi_dung_id = ?',
    [maDon, userId]
  );
  return rows[0] ? rows[0].id : null;
}

/* ================= Dành cho trang quản trị (F23, hủy cả đợt) ================= */

// Thoát ký tự đặc biệt của LIKE (% và _) để khách gõ "a_b" không thành ký tự đại diện
const escapeLike = (text) => text.replace(/[\\%_]/g, (c) => '\\' + c);

/**
 * Điều kiện lọc đơn ở trang quản trị. f đã được service kiểm tra:
 * { trangThai, tourId, lichKhoiHanhId, tuNgay, denNgay ('YYYY-MM-DD', theo ngày đặt), q (mã đơn hoặc email) }
 */
function buildAdminWhere(f) {
  const where = [];
  const params = [];
  if (f.trangThai) { where.push('d.trang_thai = ?'); params.push(f.trangThai); }
  if (f.tourId) { where.push('lk.tour_id = ?'); params.push(f.tourId); }
  if (f.lichKhoiHanhId) { where.push('d.lich_khoi_hanh_id = ?'); params.push(f.lichKhoiHanhId); }
  if (f.tuNgay) { where.push('d.ngay_tao >= ?'); params.push(f.tuNgay); }
  if (f.denNgay) { where.push('d.ngay_tao < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(f.denNgay); }
  if (f.q) {
    where.push('(d.ma_don = ? OR nd.email LIKE ?)');
    params.push(f.q.toUpperCase(), '%' + escapeLike(f.q.toLowerCase()) + '%');
  }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

const ADMIN_FROM = `
  FROM don_dat d
  JOIN nguoi_dung nd ON nd.id = d.nguoi_dung_id
  JOIN lich_khoi_hanh lk ON lk.id = d.lich_khoi_hanh_id
  JOIN tour t ON t.id = lk.tour_id`;

/** Một trang danh sách đơn cho quản trị, mới nhất trước. */
async function findAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  // LIMIT/OFFSET dùng pool.query (vẫn có dấu ?) vì mysql2 hay lỗi LIMIT trong prepared statement
  const [rows] = await pool.query(
    `SELECT d.ma_don, d.trang_thai, d.so_nguoi, d.hang_ve, d.tong_tien,
            DATE_FORMAT(d.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
            nd.ho_ten AS nguoi_dat, nd.email,
            lk.id AS lich_khoi_hanh_id,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            t.id AS tour_id, t.ten_tour
     ${ADMIN_FROM}
     ${sql}
     ORDER BY d.ngay_tao DESC, d.id DESC
     LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return rows.map((r) => ({ ...r, tong_tien: Number(r.tong_tien), so_nguoi: Number(r.so_nguoi) }));
}

async function countAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS tong ${ADMIN_FROM} ${sql}`, params);
  return Number(rows[0].tong);
}

/** Chi tiết 1 đơn theo mã cho quản trị (kèm người đặt, đợt, tour). Không có mật khẩu. */
async function findAdminByMaDon(maDon, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT d.id, d.ma_don, d.trang_thai, d.hang_ve, d.so_nguoi, d.don_gia_ve,
            d.tien_ve, d.tien_thue, d.giam_gia, d.tong_tien, d.ghi_chu, d.so_tien_hoan,
            DATE_FORMAT(d.ngay_hoan_tien, '%Y-%m-%d') AS ngay_hoan_tien,
            DATE_FORMAT(d.het_han_luc, '%Y-%m-%d %H:%i:%s') AS het_han_luc,
            DATE_FORMAT(d.dong_y_mien_tru_luc, '%Y-%m-%d %H:%i:%s') AS dong_y_mien_tru_luc,
            DATE_FORMAT(d.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
            DATE_FORMAT(d.ngay_cap_nhat, '%Y-%m-%d %H:%i:%s') AS ngay_cap_nhat,
            nd.id AS nguoi_dung_id, nd.ho_ten AS nguoi_dat, nd.email, nd.so_dien_thoai,
            lk.id AS lich_khoi_hanh_id, lk.trang_thai AS trang_thai_dot,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            DATE_FORMAT(lk.ngay_ve, '%Y-%m-%d') AS ngay_ve,
            t.id AS tour_id, t.ten_tour, t.cap_do, t.thoi_luong
     ${ADMIN_FROM}
     WHERE d.ma_don = ?`,
    [maDon]
  );
  if (!rows[0]) return null;
  const r = rows[0];
  ['so_nguoi', 'don_gia_ve', 'tien_ve', 'tien_thue', 'giam_gia', 'tong_tien'].forEach((k) => { r[k] = Number(r[k]); });
  if (r.so_tien_hoan !== null) r.so_tien_hoan = Number(r.so_tien_hoan);
  return r;
}

/**
 * Các đơn còn hiệu lực của 1 đợt, kèm email người đặt (dùng khi hủy cả đợt).
 * Gọi SAU departureModel.lockById trong transaction: không ai tạo thêm đơn mới cho đợt trong lúc này;
 * changeOrderStatus còn khóa lại từng đơn trước khi đổi.
 */
async function findActiveByDeparture(lichKhoiHanhId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT d.id, d.ma_don, d.trang_thai, d.so_nguoi, d.tong_tien, nd.ho_ten, nd.email
     FROM don_dat d JOIN nguoi_dung nd ON nd.id = d.nguoi_dung_id
     WHERE d.lich_khoi_hanh_id = ? AND d.trang_thai IN ('cho_thanh_toan','da_xac_nhan','yeu_cau_huy_doi')
     ORDER BY d.id`,
    [lichKhoiHanhId]
  );
  return rows.map((r) => ({ ...r, tong_tien: Number(r.tong_tien) }));
}

module.exports = {
  findAdminList, countAdminList, findAdminByMaDon, findActiveByDeparture,
  countByUser, listByUser, listCompletedByUser, findIdByMaDonForUser,
  existsMaDon, countCompletedByUser, create, findOverdueIds, lockById, updateStatus, findByMaDonForUser,
  moveToDeparture, setRefund,
};
