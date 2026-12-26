// SQL cho bảng nguoi_di (thông tin từng người đi trong đơn).
// Chỉ có 4 cột theo docs/DATABASE.md: không lưu thông tin sức khỏe, CCCD.
const { pool } = require('../config/db');

/** Lưu danh sách người đi của 1 đơn. */
async function createMany(orderId, travelers, conn = pool) {
  for (const t of travelers) {
    await conn.execute(
      'INSERT INTO nguoi_di (don_dat_id, ho_ten, nam_sinh, so_dien_thoai, lien_he_khan_cap) VALUES (?, ?, ?, ?, ?)',
      [orderId, t.ho_ten, t.nam_sinh, t.so_dien_thoai, t.lien_he_khan_cap]
    );
  }
}

/** Người đi của 1 đơn, theo thứ tự đã nhập. */
async function findByOrderId(orderId, conn = pool) {
  const [rows] = await conn.execute(
    'SELECT ho_ten, nam_sinh, so_dien_thoai, lien_he_khan_cap FROM nguoi_di WHERE don_dat_id = ? ORDER BY id',
    [orderId]
  );
  return rows;
}

module.exports = { createMany, findByOrderId };
