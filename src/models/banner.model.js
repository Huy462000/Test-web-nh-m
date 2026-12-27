// SQL cho bảng banner (slide trang chủ – F35, BR-12).
const { pool } = require('../config/db');

const COLUMNS = `
  id, tieu_de, phu_de, mo_ta, anh, lien_ket, chu_nut, thu_tu, trang_thai,
  DATE_FORMAT(hien_tu, '%Y-%m-%d %H:%i') AS hien_tu,
  DATE_FORMAT(hien_den, '%Y-%m-%d %H:%i') AS hien_den,
  DATE_FORMAT(ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao`;

/**
 * Banner đang hiện ở trang chủ: đang bật, đã có ảnh, nằm trong khoảng hien_tu..hien_den
 * (NULL = không giới hạn). Thứ tự nhỏ trước.
 */
async function findActive(limit) {
  const [rows] = await pool.query(
    `SELECT ${COLUMNS} FROM banner
     WHERE trang_thai = 'bat' AND anh IS NOT NULL
       AND (hien_tu IS NULL OR hien_tu <= NOW())
       AND (hien_den IS NULL OR hien_den > NOW())
     ORDER BY thu_tu, id
     LIMIT ?`,
    [limit]
  );
  return rows;
}

/** Mọi banner cho trang quản trị (ít dòng nên không phân trang). */
async function findAll() {
  const [rows] = await pool.query(`SELECT ${COLUMNS} FROM banner ORDER BY thu_tu, id`);
  return rows;
}

async function findById(id) {
  const [rows] = await pool.execute(`SELECT ${COLUMNS} FROM banner WHERE id = ?`, [id]);
  return rows[0] || null;
}

async function countAll() {
  const [rows] = await pool.execute('SELECT COUNT(*) AS tong FROM banner');
  return Number(rows[0].tong);
}

/** Thêm banner (mặc định 'tat' – bật sau khi đã tải ảnh). */
async function insert(b) {
  const [r] = await pool.execute(
    `INSERT INTO banner (tieu_de, phu_de, mo_ta, lien_ket, chu_nut, thu_tu, hien_tu, hien_den)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [b.tieuDe, b.phuDe, b.moTa, b.lienKet, b.chuNut, b.thuTu, b.hienTu, b.hienDen]
  );
  return r.insertId;
}

async function update(id, b) {
  await pool.execute(
    `UPDATE banner SET tieu_de = ?, phu_de = ?, mo_ta = ?, lien_ket = ?, chu_nut = ?, thu_tu = ?,
       hien_tu = ?, hien_den = ? WHERE id = ?`,
    [b.tieuDe, b.phuDe, b.moTa, b.lienKet, b.chuNut, b.thuTu, b.hienTu, b.hienDen, id]
  );
}

async function setStatus(id, trangThai) {
  await pool.execute('UPDATE banner SET trang_thai = ? WHERE id = ?', [trangThai, id]);
}

async function setImage(id, anh) {
  await pool.execute('UPDATE banner SET anh = ? WHERE id = ?', [anh, id]);
}

async function remove(id) {
  await pool.execute('DELETE FROM banner WHERE id = ?', [id]);
}

module.exports = { findActive, findAll, findById, countAll, insert, update, setStatus, setImage, remove };
