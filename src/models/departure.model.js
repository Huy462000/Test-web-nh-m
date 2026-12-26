// SQL cho bảng lich_khoi_hanh (các đợt khởi hành).
// Số chỗ trống KHÔNG lưu trong CSDL, luôn tính theo BR-01 (docs/DATABASE.md mục 3).
const { pool } = require('../config/db');

// Phần tính chỗ trống theo BR-01 – dùng chung cho các câu truy vấn bên dưới.
// Đơn đã xác nhận / đang yêu cầu hủy-dời / hoàn thành giữ chỗ; đơn chờ thanh toán chỉ giữ chỗ khi còn hạn.
// Số chỗ đã bị chiếm (đã bán hoặc đang giữ) – trang quản trị hiện cột "Đã đặt"
const BOOKED_SQL = `
  COALESCE(SUM(
    CASE
      WHEN d.trang_thai IN ('da_xac_nhan','yeu_cau_huy_doi','hoan_thanh') THEN d.so_nguoi
      WHEN d.trang_thai = 'cho_thanh_toan' AND d.het_han_luc > NOW() THEN d.so_nguoi
      ELSE 0
    END), 0)`;
const SEATS_LEFT_SQL = `lk.so_cho - ${BOOKED_SQL}`;

/**
 * Các đợt sắp tới (ngày đi từ hôm nay, trừ đợt đã hủy) của nhiều tour, kèm số chỗ trống.
 * Ngày trả về dạng chuỗi 'YYYY-MM-DD' để không bị lệch múi giờ khi chuyển sang JSON.
 * @param {number[]} tourIds
 * @param {object} [conn] kết nối của transaction (không truyền thì dùng pool)
 */
async function findUpcomingWithSeats(tourIds, conn = pool) {
  if (!tourIds.length) return [];
  const marks = tourIds.map(() => '?').join(', ');
  const [rows] = await conn.execute(
    `SELECT lk.id, lk.tour_id,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            DATE_FORMAT(lk.ngay_ve, '%Y-%m-%d') AS ngay_ve,
            lk.so_cho, lk.so_khach_toi_thieu, lk.gia_tron_goi, lk.gia_tu_tuc, lk.trang_thai,
            ${SEATS_LEFT_SQL} AS so_cho_trong
     FROM lich_khoi_hanh lk
     LEFT JOIN don_dat d ON d.lich_khoi_hanh_id = lk.id
     WHERE lk.tour_id IN (${marks})
       AND lk.ngay_di >= CURDATE()
       AND lk.trang_thai <> 'huy'
     GROUP BY lk.id
     ORDER BY lk.ngay_di, lk.id`,
    tourIds
  );
  // SUM trả về kiểu DECIMAL (chuỗi) → đổi sang số
  return rows.map((r) => ({ ...r, so_cho_trong: Math.max(0, Number(r.so_cho_trong)) }));
}

/**
 * Khóa dòng đợt khởi hành tới khi transaction kết thúc (BR-01 bước 2).
 * Người đặt thứ hai cùng đợt phải CHỜ ở câu này cho tới khi người thứ nhất commit/rollback.
 * Bắt buộc truyền conn của transaction.
 */
async function lockById(id, conn) {
  const [rows] = await conn.execute('SELECT id FROM lich_khoi_hanh WHERE id = ? FOR UPDATE', [id]);
  return rows.length > 0;
}

/**
 * 1 đợt khởi hành kèm thông tin tour và số chỗ trống (BR-01).
 * Gọi SAU lockById trong transaction thì số chỗ trống đọc được là mới nhất.
 * @returns {Promise<object|null>}
 */
async function findByIdWithTour(id, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT lk.id, lk.tour_id,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            DATE_FORMAT(lk.ngay_ve, '%Y-%m-%d') AS ngay_ve,
            lk.so_cho, lk.gia_tron_goi, lk.gia_tu_tuc, lk.trang_thai,
            t.slug, t.ten_tour, t.tinh, t.cap_do, t.thoi_luong, t.anh_dai_dien,
            t.trang_thai AS tour_trang_thai,
            ${SEATS_LEFT_SQL} AS so_cho_trong
     FROM lich_khoi_hanh lk
     JOIN tour t ON t.id = lk.tour_id
     LEFT JOIN don_dat d ON d.lich_khoi_hanh_id = lk.id
     WHERE lk.id = ?
     GROUP BY lk.id`,
    [id]
  );
  if (!rows[0]) return null;
  const r = rows[0];
  return {
    ...r,
    so_cho: Number(r.so_cho),
    gia_tron_goi: Number(r.gia_tron_goi),
    gia_tu_tuc: Number(r.gia_tu_tuc),
    so_cho_trong: Math.max(0, Number(r.so_cho_trong)),
  };
}

/* ================= Dành cho trang quản trị ================= */

// Cột chung khi đọc đợt cho trang quản trị (ngày dạng chuỗi để không lệch múi giờ)
const ADMIN_COLUMNS = `
  lk.id, lk.tour_id, t.ten_tour, t.so_ngay, t.trang_thai AS tour_trang_thai,
  DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
  DATE_FORMAT(lk.ngay_ve, '%Y-%m-%d') AS ngay_ve,
  lk.so_cho, lk.so_khach_toi_thieu, lk.gia_tron_goi, lk.gia_tu_tuc, lk.trang_thai,
  ${BOOKED_SQL} AS so_da_dat`;

// Đổi kiểu số (SUM trả DECIMAL dạng chuỗi) và tính số chỗ còn lại
function toAdminRow(r) {
  const soDaDat = Number(r.so_da_dat);
  return {
    ...r,
    so_cho: Number(r.so_cho),
    so_khach_toi_thieu: Number(r.so_khach_toi_thieu),
    gia_tron_goi: Number(r.gia_tron_goi),
    gia_tu_tuc: Number(r.gia_tu_tuc),
    so_da_dat: soDaDat,
    so_cho_trong: Math.max(0, Number(r.so_cho) - soDaDat),
  };
}

function buildAdminWhere(f) {
  const where = [];
  const params = [];
  if (f.tourId) { where.push('lk.tour_id = ?'); params.push(f.tourId); }
  if (f.trangThai) { where.push('lk.trang_thai = ?'); params.push(f.trangThai); }
  if (f.khoang === 'sap_toi') where.push('lk.ngay_di >= CURDATE()');
  if (f.khoang === 'da_qua') where.push('lk.ngay_di < CURDATE()');
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

/** Danh sách đợt cho quản trị, kèm số chỗ đã đặt / còn lại, có phân trang. */
async function findAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const order = f.khoang === 'da_qua' ? 'lk.ngay_di DESC, lk.id DESC' : 'lk.ngay_di ASC, lk.id ASC';
  const [rows] = await pool.query(
    `SELECT ${ADMIN_COLUMNS}
     FROM lich_khoi_hanh lk
     JOIN tour t ON t.id = lk.tour_id
     LEFT JOIN don_dat d ON d.lich_khoi_hanh_id = lk.id
     ${sql}
     GROUP BY lk.id
     ORDER BY ${order}
     LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return rows.map(toAdminRow);
}

async function countAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS tong FROM lich_khoi_hanh lk ${sql}`, params);
  return Number(rows[0].tong);
}

/** 1 đợt cho quản trị (gọi sau lockById trong transaction thì số đã đặt là mới nhất). */
async function findAdminById(id, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT ${ADMIN_COLUMNS}
     FROM lich_khoi_hanh lk
     JOIN tour t ON t.id = lk.tour_id
     LEFT JOIN don_dat d ON d.lich_khoi_hanh_id = lk.id
     WHERE lk.id = ?
     GROUP BY lk.id`,
    [id]
  );
  return rows[0] ? toAdminRow(rows[0]) : null;
}

/** Số đơn còn hiệu lực của đợt (mọi trạng thái trừ hết hạn / đã hủy) – có đơn thì không đổi ngày. */
async function countActiveOrders(id, conn = pool) {
  const [rows] = await conn.execute(
    "SELECT COUNT(*) AS n FROM don_dat WHERE lich_khoi_hanh_id = ? AND trang_thai NOT IN ('het_han','da_huy')",
    [id]
  );
  return Number(rows[0].n);
}

/** Thêm đợt mới. Trả về id. */
async function insert(d, conn = pool) {
  const [result] = await conn.execute(
    `INSERT INTO lich_khoi_hanh
       (tour_id, ngay_di, ngay_ve, so_cho, so_khach_toi_thieu, gia_tron_goi, gia_tu_tuc, trang_thai)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [d.tour_id, d.ngay_di, d.ngay_ve, d.so_cho, d.so_khach_toi_thieu, d.gia_tron_goi, d.gia_tu_tuc, d.trang_thai]
  );
  return result.insertId;
}

/** Sửa đợt: chỉ ghi các cột có trong `fields` (đã được service lọc theo vai trò). */
const UPDATABLE = ['ngay_di', 'ngay_ve', 'so_cho', 'so_khach_toi_thieu', 'gia_tron_goi', 'gia_tu_tuc'];
async function update(id, fields, conn = pool) {
  const cols = UPDATABLE.filter((c) => fields[c] !== undefined);
  if (!cols.length) return;
  await conn.execute(
    `UPDATE lich_khoi_hanh SET ${cols.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    [...cols.map((c) => fields[c]), id]
  );
}

/** Tour đã có đợt (chưa hủy) khởi hành đúng ngày này chưa (bỏ qua đợt excludeId khi đang sửa). */
async function existsSameDay(tourId, ngayDi, excludeId = 0, conn = pool) {
  const [rows] = await conn.execute(
    "SELECT 1 FROM lich_khoi_hanh WHERE tour_id = ? AND ngay_di = ? AND id <> ? AND trang_thai <> 'huy' LIMIT 1",
    [tourId, ngayDi, excludeId]
  );
  return rows.length > 0;
}

/** Số đợt (mọi trạng thái) của 1 tour. */
async function countByTour(tourId, conn = pool) {
  const [rows] = await conn.execute('SELECT COUNT(*) AS n FROM lich_khoi_hanh WHERE tour_id = ?', [tourId]);
  return Number(rows[0].n);
}

async function setStatus(id, trangThai, conn = pool) {
  await conn.execute('UPDATE lich_khoi_hanh SET trang_thai = ? WHERE id = ?', [trangThai, id]);
}

module.exports = {
  findUpcomingWithSeats, lockById, findByIdWithTour, SEATS_LEFT_SQL, BOOKED_SQL,
  // quản trị
  findAdminList, countAdminList, findAdminById, countActiveOrders, countByTour, existsSameDay, insert, update, setStatus,
};
