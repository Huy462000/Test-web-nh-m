// SQL cho bảng don_trang_bi (trang bị thuê trong đơn).
const { pool } = require('../config/db');

/** Lưu trang bị thuê của 1 đơn; don_gia = giá thuê tại lúc đặt. */
async function createMany(orderId, items, conn = pool) {
  for (const g of items) {
    await conn.execute(
      'INSERT INTO don_trang_bi (don_dat_id, trang_bi_id, so_luong, don_gia) VALUES (?, ?, ?, ?)',
      [orderId, g.trang_bi_id, g.so_luong, g.don_gia]
    );
  }
}

/** Trang bị thuê của 1 đơn kèm tên. */
async function findByOrderId(orderId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT dtb.trang_bi_id, tb.ten, dtb.so_luong, dtb.don_gia
     FROM don_trang_bi dtb JOIN trang_bi tb ON tb.id = dtb.trang_bi_id
     WHERE dtb.don_dat_id = ? ORDER BY tb.id`,
    [orderId]
  );
  return rows.map((r) => ({ ...r, so_luong: Number(r.so_luong), don_gia: Number(r.don_gia) }));
}

module.exports = { createMany, findByOrderId };
