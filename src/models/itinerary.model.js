// SQL cho bảng lich_trinh (lịch trình theo ngày của tour).
const { pool } = require('../config/db');

async function findByTourId(tourId, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT ngay_thu, tieu_de, noi_dung FROM lich_trinh WHERE tour_id = ? ORDER BY ngay_thu',
    [tourId]
  );
  return rows;
}

module.exports = { findByTourId };
