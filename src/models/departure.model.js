// SQL cho bảng lich_khoi_hanh (các đợt khởi hành).
// Số chỗ trống KHÔNG lưu trong CSDL, luôn tính theo BR-01 (docs/DATABASE.md mục 3).
const { pool } = require('../config/db');

// Phần tính chỗ trống theo BR-01 – dùng chung cho các câu truy vấn bên dưới.
// Đơn đã xác nhận / đang yêu cầu hủy-dời / hoàn thành giữ chỗ; đơn chờ thanh toán chỉ giữ chỗ khi còn hạn.
const SEATS_LEFT_SQL = `
  lk.so_cho - COALESCE(SUM(
    CASE
      WHEN d.trang_thai IN ('da_xac_nhan','yeu_cau_huy_doi','hoan_thanh') THEN d.so_nguoi
      WHEN d.trang_thai = 'cho_thanh_toan' AND d.het_han_luc > NOW() THEN d.so_nguoi
      ELSE 0
    END), 0)`;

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

module.exports = { findUpcomingWithSeats, lockById, findByIdWithTour, SEATS_LEFT_SQL };
