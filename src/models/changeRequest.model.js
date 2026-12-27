// SQL cho bảng yeu_cau_huy_doi (yêu cầu hủy/dời đơn – F14, F32, BR-10).
// Mọi hàm nhận thêm conn (tùy chọn) để dùng chung transaction; không truyền thì dùng pool.
const { pool } = require('../config/db');

// Cột chung khi đọc 1 yêu cầu (ngày dạng chuỗi để không lệch múi giờ khi chuyển sang JSON)
const COLUMNS = `
  y.id, y.don_dat_id, y.loai, y.ly_do, y.lich_moi_id, y.trang_thai, y.ghi_chu_xu_ly, y.nguoi_xu_ly_id,
  DATE_FORMAT(y.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
  DATE_FORMAT(y.ngay_xu_ly, '%Y-%m-%d %H:%i:%s') AS ngay_xu_ly,
  DATE_FORMAT(lm.ngay_di, '%Y-%m-%d') AS lich_moi_ngay_di,
  DATE_FORMAT(lm.ngay_ve, '%Y-%m-%d') AS lich_moi_ngay_ve`;

/** Tạo yêu cầu mới trạng thái 'cho_xu_ly'. @returns {Promise<number>} id */
async function create({ donDatId, loai, lyDo, lichMoiId }, conn = pool) {
  const [r] = await conn.execute(
    'INSERT INTO yeu_cau_huy_doi (don_dat_id, loai, ly_do, lich_moi_id) VALUES (?, ?, ?, ?)',
    [donDatId, loai, lyDo, lichMoiId || null]
  );
  return r.insertId;
}

/** Đơn đang có yêu cầu 'cho_xu_ly' chưa? (BR-10: tối đa 1 yêu cầu đang chờ) */
async function hasPending(donDatId, conn = pool) {
  const [rows] = await conn.execute(
    "SELECT 1 FROM yeu_cau_huy_doi WHERE don_dat_id = ? AND trang_thai = 'cho_xu_ly' LIMIT 1",
    [donDatId]
  );
  return rows.length > 0;
}

/** Yêu cầu gần nhất của 1 đơn (hiện ở chi tiết đơn). Không có → null. */
async function findLatestByOrderId(donDatId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT ${COLUMNS}, nd.ho_ten AS nguoi_xu_ly
     FROM yeu_cau_huy_doi y
     LEFT JOIN lich_khoi_hanh lm ON lm.id = y.lich_moi_id
     LEFT JOIN nguoi_dung nd ON nd.id = y.nguoi_xu_ly_id
     WHERE y.don_dat_id = ?
     ORDER BY y.ngay_tao DESC, y.id DESC
     LIMIT 1`,
    [donDatId]
  );
  return rows[0] || null;
}

/** Khóa 1 yêu cầu khi duyệt/từ chối (bắt buộc truyền conn của transaction). */
async function lockById(id, conn) {
  const [rows] = await conn.execute(
    'SELECT id, don_dat_id, loai, lich_moi_id, trang_thai FROM yeu_cau_huy_doi WHERE id = ? FOR UPDATE',
    [id]
  );
  return rows[0] || null;
}

/** Đánh dấu đã xử lý: 'dong_y' hoặc 'tu_choi', kèm ghi chú và người xử lý. */
async function markProcessed(id, { trangThai, ghiChu, nguoiXuLyId }, conn = pool) {
  await conn.execute(
    `UPDATE yeu_cau_huy_doi SET trang_thai = ?, ghi_chu_xu_ly = ?, nguoi_xu_ly_id = ?, ngay_xu_ly = NOW()
     WHERE id = ? AND trang_thai = 'cho_xu_ly'`,
    [trangThai, ghiChu || null, nguoiXuLyId || null, id]
  );
}

/**
 * Hủy cả đợt: đóng các yêu cầu đang chờ của đơn thuộc đợt này.
 * Yêu cầu hủy → 'dong_y' (đơn đã sang chờ hoàn tiền đúng ý khách); yêu cầu dời → 'tu_choi'.
 */
async function closePendingByDeparture(lichKhoiHanhId, { ghiChu, nguoiXuLyId }, conn = pool) {
  await conn.execute(
    `UPDATE yeu_cau_huy_doi y JOIN don_dat d ON d.id = y.don_dat_id
     SET y.trang_thai = IF(y.loai = 'huy', 'dong_y', 'tu_choi'),
         y.ghi_chu_xu_ly = ?, y.nguoi_xu_ly_id = ?, y.ngay_xu_ly = NOW()
     WHERE d.lich_khoi_hanh_id = ? AND y.trang_thai = 'cho_xu_ly'`,
    [ghiChu, nguoiXuLyId || null, lichKhoiHanhId]
  );
}

/* ================= Trang quản trị ================= */

// Điều kiện lọc: f = { trangThai, loai } đã được service kiểm tra
function buildAdminWhere(f) {
  const where = [];
  const params = [];
  if (f.trangThai) { where.push('y.trang_thai = ?'); params.push(f.trangThai); }
  if (f.loai) { where.push('y.loai = ?'); params.push(f.loai); }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

const ADMIN_FROM = `
  FROM yeu_cau_huy_doi y
  JOIN don_dat d ON d.id = y.don_dat_id
  JOIN nguoi_dung kh ON kh.id = d.nguoi_dung_id
  JOIN lich_khoi_hanh lk ON lk.id = d.lich_khoi_hanh_id
  JOIN tour t ON t.id = lk.tour_id
  LEFT JOIN lich_khoi_hanh lm ON lm.id = y.lich_moi_id
  LEFT JOIN nguoi_dung nd ON nd.id = y.nguoi_xu_ly_id`;

const ADMIN_COLUMNS = `${COLUMNS},
  d.ma_don, d.trang_thai AS trang_thai_don, d.so_nguoi, d.tong_tien,
  kh.ho_ten AS khach, kh.email, kh.so_dien_thoai,
  lk.id AS lich_khoi_hanh_id, lk.tour_id,
  DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
  DATE_FORMAT(lk.ngay_ve, '%Y-%m-%d') AS ngay_ve,
  t.ten_tour, nd.ho_ten AS nguoi_xu_ly`;

const toNumbers = (r) => ({ ...r, so_nguoi: Number(r.so_nguoi), tong_tien: Number(r.tong_tien) });

/** Một trang danh sách: yêu cầu đang chờ lên đầu, trong mỗi nhóm mới nhất trước. */
async function findAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  // LIMIT/OFFSET dùng pool.query (vẫn có dấu ?) vì mysql2 hay lỗi LIMIT trong prepared statement
  const [rows] = await pool.query(
    `SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM} ${sql}
     ORDER BY (y.trang_thai = 'cho_xu_ly') DESC, y.ngay_tao DESC, y.id DESC
     LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return rows.map(toNumbers);
}

async function countAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS tong ${ADMIN_FROM} ${sql}`, params);
  return Number(rows[0].tong);
}

/** Số yêu cầu đang chờ xử lý (thanh tổng quan). */
async function countPending(conn = pool) {
  const [rows] = await conn.execute("SELECT COUNT(*) AS n FROM yeu_cau_huy_doi WHERE trang_thai = 'cho_xu_ly'");
  return Number(rows[0].n);
}

/**
 * Yêu cầu DỜI đang chờ muốn chuyển TỚI đợt này (đơn nằm ở đợt khác) – dùng khi hủy cả đợt (L31).
 * Gọi sau departureModel.lockById(lichKhoiHanhId) trong transaction: không ai gửi/duyệt thêm yêu cầu dời tới đợt này.
 */
async function findPendingMovesTo(lichKhoiHanhId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM}
     WHERE y.lich_moi_id = ? AND y.loai = 'doi' AND y.trang_thai = 'cho_xu_ly'
     ORDER BY y.id`,
    [lichKhoiHanhId]
  );
  return rows.map(toNumbers);
}

/** 1 yêu cầu kèm đơn, khách, đợt hiện tại, đợt muốn dời. */
async function findAdminById(id, conn = pool) {
  const [rows] = await conn.execute(`SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM} WHERE y.id = ?`, [id]);
  return rows[0] ? toNumbers(rows[0]) : null;
}

module.exports = {
  create, hasPending, findLatestByOrderId, lockById, markProcessed, closePendingByDeparture,
  findAdminList, countAdminList, countPending, findAdminById, findPendingMovesTo,
};
