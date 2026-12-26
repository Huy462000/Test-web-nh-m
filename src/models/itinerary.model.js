// SQL cho bảng lich_trinh (lịch trình theo ngày của tour).
const { pool } = require('../config/db');

async function findByTourId(tourId, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT ngay_thu, tieu_de, noi_dung FROM lich_trinh WHERE tour_id = ? ORDER BY ngay_thu',
    [tourId]
  );
  return rows;
}

/**
 * Thay toàn bộ lịch trình của tour (xóa hết rồi chèn lại). Gọi trong transaction.
 * @param {{tieu_de:string, noi_dung:string}[]} days ngày thứ 1, 2, 3… theo thứ tự mảng
 */
async function replaceForTour(tourId, days, conn) {
  await conn.execute('DELETE FROM lich_trinh WHERE tour_id = ?', [tourId]);
  for (let i = 0; i < days.length; i++) {
    await conn.execute(
      'INSERT INTO lich_trinh (tour_id, ngay_thu, tieu_de, noi_dung) VALUES (?, ?, ?, ?)',
      [tourId, i + 1, days[i].tieu_de, days[i].noi_dung]
    );
  }
}

module.exports = { findByTourId, replaceForTour };
