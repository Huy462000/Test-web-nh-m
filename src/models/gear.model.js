// SQL cho bảng trang_bi (trang bị cho thuê).
const { pool } = require('../config/db');

/** Các trang bị đang cho thuê (trang_thai = 'hien'). */
async function findVisible(conn = pool) {
  const [rows] = await conn.execute(
    "SELECT id, ten, gia_thue, mo_ta FROM trang_bi WHERE trang_thai = 'hien' ORDER BY id"
  );
  return rows.map((r) => ({ ...r, gia_thue: Number(r.gia_thue) }));
}

/** Các trang bị đang cho thuê có id nằm trong danh sách (giá lấy từ CSDL – BR-03). */
async function findVisibleByIds(ids, conn = pool) {
  if (!ids.length) return [];
  const marks = ids.map(() => '?').join(', ');
  const [rows] = await conn.execute(
    `SELECT id, ten, gia_thue FROM trang_bi WHERE trang_thai = 'hien' AND id IN (${marks})`,
    ids
  );
  return rows.map((r) => ({ ...r, gia_thue: Number(r.gia_thue) }));
}

module.exports = { findVisible, findVisibleByIds };
