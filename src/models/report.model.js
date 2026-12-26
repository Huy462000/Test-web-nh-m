// SQL cho trang Thống kê (F25). Chỉ đọc, không ghi.
// Doanh thu chỉ tính đơn 'da_xac_nhan' và 'hoan_thanh' (REQUIREMENTS F25), theo NGÀY ĐẶT (don_dat.ngay_tao).
const { pool } = require('../config/db');
const { BOOKED_SQL } = require('./departure.model');

const PAID = "('da_xac_nhan','hoan_thanh')";

/** Doanh thu, số đơn, số khách theo từng tháng của 1 năm (tháng không có đơn thì không có dòng). */
async function revenueByMonth(year, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT MONTH(d.ngay_tao) AS thang, COUNT(*) AS so_don,
            COALESCE(SUM(d.so_nguoi), 0) AS so_khach, COALESCE(SUM(d.tong_tien), 0) AS doanh_thu
     FROM don_dat d
     WHERE d.trang_thai IN ${PAID} AND d.ngay_tao >= ? AND d.ngay_tao < ?
     GROUP BY MONTH(d.ngay_tao)
     ORDER BY thang`,
    [`${year}-01-01`, `${year + 1}-01-01`]
  );
  return rows.map((r) => ({
    thang: Number(r.thang), so_don: Number(r.so_don), so_khach: Number(r.so_khach), doanh_thu: Number(r.doanh_thu),
  }));
}

/** Số đơn theo từng trạng thái (đơn đặt trong năm). */
async function countOrdersByStatus(year, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT trang_thai, COUNT(*) AS n FROM don_dat
     WHERE ngay_tao >= ? AND ngay_tao < ?
     GROUP BY trang_thai`,
    [`${year}-01-01`, `${year + 1}-01-01`]
  );
  return rows.map((r) => ({ trang_thai: r.trang_thai, so_don: Number(r.n) }));
}

/** 5 tour doanh thu cao nhất trong năm (cùng điều kiện với doanh thu theo tháng). */
async function topTours(year, limit = 5, conn = pool) {
  const [rows] = await conn.query(
    `SELECT t.id, t.ten_tour, COUNT(*) AS so_don,
            COALESCE(SUM(d.so_nguoi), 0) AS so_khach, COALESCE(SUM(d.tong_tien), 0) AS doanh_thu
     FROM don_dat d
     JOIN lich_khoi_hanh lk ON lk.id = d.lich_khoi_hanh_id
     JOIN tour t ON t.id = lk.tour_id
     WHERE d.trang_thai IN ${PAID} AND d.ngay_tao >= ? AND d.ngay_tao < ?
     GROUP BY t.id, t.ten_tour
     ORDER BY doanh_thu DESC, so_khach DESC, t.id
     LIMIT ?`,
    [`${year}-01-01`, `${year + 1}-01-01`, limit]
  );
  return rows.map((r) => ({
    id: r.id, ten_tour: r.ten_tour, so_don: Number(r.so_don), so_khach: Number(r.so_khach), doanh_thu: Number(r.doanh_thu),
  }));
}

/**
 * Các đợt sắp tới (ngày đi sau hôm nay, chưa hủy) gần nhất, kèm số chỗ đã đặt
 * (đã bán + đang giữ chỗ – cùng cách tính với trang Đợt khởi hành, BR-01).
 */
async function upcomingDepartures(limit = 10, conn = pool) {
  const [rows] = await conn.query(
    `SELECT lk.id, t.ten_tour, lk.trang_thai, lk.so_cho,
            DATE_FORMAT(lk.ngay_di, '%Y-%m-%d') AS ngay_di,
            ${BOOKED_SQL} AS so_da_dat
     FROM lich_khoi_hanh lk
     JOIN tour t ON t.id = lk.tour_id
     LEFT JOIN don_dat d ON d.lich_khoi_hanh_id = lk.id
     WHERE lk.ngay_di > CURDATE() AND lk.trang_thai <> 'huy'
     GROUP BY lk.id
     ORDER BY lk.ngay_di, lk.id
     LIMIT ?`,
    [limit]
  );
  return rows.map((r) => ({ ...r, so_cho: Number(r.so_cho), so_da_dat: Number(r.so_da_dat) }));
}

/** Tổng số chỗ và số chỗ đã đặt của TẤT CẢ đợt sắp tới (để tính tỉ lệ lấp đầy chung). */
async function upcomingTotals(conn = pool) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS so_dot, COALESCE(SUM(x.so_cho), 0) AS tong_cho, COALESCE(SUM(x.so_da_dat), 0) AS tong_da_dat
     FROM (
       SELECT lk.so_cho, ${BOOKED_SQL} AS so_da_dat
       FROM lich_khoi_hanh lk
       LEFT JOIN don_dat d ON d.lich_khoi_hanh_id = lk.id
       WHERE lk.ngay_di > CURDATE() AND lk.trang_thai <> 'huy'
       GROUP BY lk.id
     ) x`
  );
  const r = rows[0];
  return { so_dot: Number(r.so_dot), tong_cho: Number(r.tong_cho), tong_da_dat: Number(r.tong_da_dat) };
}

/** Năm đầu tiên có đơn (để làm ô chọn năm). */
async function firstOrderYear(conn = pool) {
  const [rows] = await conn.execute('SELECT YEAR(MIN(ngay_tao)) AS nam FROM don_dat');
  return rows[0].nam ? Number(rows[0].nam) : null;
}

module.exports = { revenueByMonth, countOrdersByStatus, topTours, upcomingDepartures, upcomingTotals, firstOrderYear };
