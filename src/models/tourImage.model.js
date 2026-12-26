// SQL cho bảng anh_tour (thư viện ảnh của tour).
const { pool } = require('../config/db');

async function findByTourId(tourId, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT duong_dan, thu_tu FROM anh_tour WHERE tour_id = ? ORDER BY thu_tu, id',
    [tourId]
  );
  return rows;
}

/* ---------- Dành cho trang quản trị ---------- */

/** Ảnh thư viện kèm id (để xóa). */
async function findByTourIdWithId(tourId, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT id, duong_dan, thu_tu FROM anh_tour WHERE tour_id = ? ORDER BY thu_tu, id',
    [tourId]
  );
  return rows;
}

async function findById(id) {
  const [rows] = await pool.execute('SELECT id, tour_id, duong_dan FROM anh_tour WHERE id = ?', [id]);
  return rows[0] || null;
}

/** Thêm ảnh vào cuối thư viện. Trả về id mới. */
async function add(tourId, duongDan) {
  const [result] = await pool.execute(
    `INSERT INTO anh_tour (tour_id, duong_dan, thu_tu)
     SELECT ?, ?, COALESCE(MAX(thu_tu), 0) + 1 FROM anh_tour WHERE tour_id = ?`,
    [tourId, duongDan, tourId]
  );
  return result.insertId;
}

async function countByTourId(tourId) {
  const [rows] = await pool.execute('SELECT COUNT(*) AS n FROM anh_tour WHERE tour_id = ?', [tourId]);
  return Number(rows[0].n);
}

async function remove(id) {
  await pool.execute('DELETE FROM anh_tour WHERE id = ?', [id]);
}

module.exports = { findByTourId, findByTourIdWithId, findById, add, countByTourId, remove };
