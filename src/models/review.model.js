// SQL cho bảng danh_gia (đánh giá sau chuyến đi – F15, F38, BR-11).
// Mọi hàm nhận thêm conn (tùy chọn) để dùng chung transaction; không truyền thì dùng pool.
const { pool } = require('../config/db');

const marks = (list) => list.map(() => '?').join(', ');

/** Lưu 1 đánh giá mới (trạng thái 'hien'). Trùng đơn → lỗi ER_DUP_ENTRY (khóa UNIQUE don_dat_id). */
async function create({ donDatId, soSao, noiDung }, conn = pool) {
  const [r] = await conn.execute(
    'INSERT INTO danh_gia (don_dat_id, so_sao, noi_dung) VALUES (?, ?, ?)',
    [donDatId, soSao, noiDung || null]
  );
  return r.insertId;
}

/** Đánh giá của 1 đơn (cho chủ đơn xem lại, kể cả khi bị ẩn). Không có → null. */
async function findByOrderId(donDatId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT id, so_sao, noi_dung, trang_thai, ly_do_an,
            DATE_FORMAT(ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao
     FROM danh_gia WHERE don_dat_id = ?`,
    [donDatId]
  );
  return rows[0] || null;
}

/** Đánh giá của nhiều đơn (trang lịch sử tour) → Map don_dat_id → đánh giá. */
async function findByOrderIds(ids, conn = pool) {
  if (!ids.length) return new Map();
  const [rows] = await conn.execute(
    `SELECT don_dat_id, id, so_sao, noi_dung, trang_thai, ly_do_an,
            DATE_FORMAT(ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao
     FROM danh_gia WHERE don_dat_id IN (${marks(ids)})`,
    ids
  );
  return new Map(rows.map((r) => [r.don_dat_id, r]));
}

// Đánh giá thuộc tour nào: danh_gia → don_dat → lich_khoi_hanh (đơn dời đợt vẫn cùng tour – BR-10)
const TOUR_JOIN = `
  FROM danh_gia g
  JOIN don_dat d ON d.id = g.don_dat_id
  JOIN lich_khoi_hanh lk ON lk.id = d.lich_khoi_hanh_id`;

/**
 * Điểm trung bình + số đánh giá ĐANG HIỆN của nhiều tour (1 câu SQL) → Map tour_id → { diem, so }.
 * Đánh giá bị ẩn không tính.
 */
async function summaryByTourIds(tourIds, conn = pool) {
  if (!tourIds.length) return new Map();
  const [rows] = await conn.execute(
    `SELECT lk.tour_id, AVG(g.so_sao) AS diem, COUNT(*) AS so
     ${TOUR_JOIN}
     WHERE g.trang_thai = 'hien' AND lk.tour_id IN (${marks(tourIds)})
     GROUP BY lk.tour_id`,
    tourIds
  );
  return new Map(rows.map((r) => [r.tour_id, { diem: Number(r.diem), so: Number(r.so) }]));
}

/** Một trang đánh giá đang hiện của 1 tour, mới nhất trước (kèm họ tên để service rút gọn). */
async function findVisibleByTour(tourId, { limit, offset }) {
  // LIMIT/OFFSET dùng pool.query (vẫn có dấu ?) vì mysql2 hay lỗi LIMIT trong prepared statement
  const [rows] = await pool.query(
    `SELECT g.id, g.so_sao, g.noi_dung,
            DATE_FORMAT(g.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            nd.ho_ten
     ${TOUR_JOIN}
     JOIN nguoi_dung nd ON nd.id = d.nguoi_dung_id
     WHERE g.trang_thai = 'hien' AND lk.tour_id = ?
     ORDER BY g.ngay_tao DESC, g.id DESC
     LIMIT ? OFFSET ?`,
    [tourId, limit, offset]
  );
  return rows.map((r) => ({ ...r, so_sao: Number(r.so_sao) }));
}

/* ================= Trang quản trị (F38) ================= */

function buildAdminWhere(f) {
  const where = [];
  const params = [];
  if (f.trangThai) { where.push('g.trang_thai = ?'); params.push(f.trangThai); }
  if (f.soSao) { where.push('g.so_sao = ?'); params.push(f.soSao); }
  if (f.tourId) { where.push('lk.tour_id = ?'); params.push(f.tourId); }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

const ADMIN_FROM = `${TOUR_JOIN}
  JOIN tour t ON t.id = lk.tour_id
  JOIN nguoi_dung nd ON nd.id = d.nguoi_dung_id
  LEFT JOIN nguoi_dung na ON na.id = g.nguoi_an_id`;

const ADMIN_COLUMNS = `
  g.id, g.so_sao, g.noi_dung, g.trang_thai, g.ly_do_an,
  DATE_FORMAT(g.an_luc, '%Y-%m-%d %H:%i:%s') AS an_luc,
  DATE_FORMAT(g.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
  d.ma_don, nd.ho_ten AS khach, nd.email,
  t.id AS tour_id, t.ten_tour, t.slug,
  DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
  na.ho_ten AS nguoi_an`;

async function findAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.query(
    `SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM} ${sql}
     ORDER BY g.ngay_tao DESC, g.id DESC
     LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return rows.map((r) => ({ ...r, so_sao: Number(r.so_sao) }));
}

async function countAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS tong ${ADMIN_FROM} ${sql}`, params);
  return Number(rows[0].tong);
}

async function findAdminById(id, conn = pool) {
  const [rows] = await conn.execute(`SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM} WHERE g.id = ?`, [id]);
  return rows[0] ? { ...rows[0], so_sao: Number(rows[0].so_sao) } : null;
}

/** Ẩn: lưu lý do, lúc, người ẩn (lần gần nhất). */
async function hide(id, { lyDo, nguoiAnId }, conn = pool) {
  await conn.execute(
    "UPDATE danh_gia SET trang_thai = 'an', ly_do_an = ?, an_luc = NOW(), nguoi_an_id = ? WHERE id = ?",
    [lyDo, nguoiAnId, id]
  );
}

/** Hiện lại: giữ nguyên lý do/lúc/người ẩn gần nhất để xem lịch sử. */
async function show(id, conn = pool) {
  await conn.execute("UPDATE danh_gia SET trang_thai = 'hien' WHERE id = ?", [id]);
}

module.exports = {
  create, findByOrderId, findByOrderIds, summaryByTourIds, findVisibleByTour,
  findAdminList, countAdminList, findAdminById, hide, show,
};
