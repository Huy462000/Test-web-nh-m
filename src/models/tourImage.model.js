// SQL cho bảng anh_tour (thư viện ảnh của tour).
const { pool } = require('../config/db');

async function findByTourId(tourId, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT duong_dan, thu_tu FROM anh_tour WHERE tour_id = ? ORDER BY thu_tu, id',
    [tourId]
  );
  return rows;
}

module.exports = { findByTourId };
