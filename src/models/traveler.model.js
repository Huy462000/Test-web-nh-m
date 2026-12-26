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

/**
 * Danh sách người đi của 1 đợt – CHỈ đơn 'da_xac_nhan' (F27), kèm mã đơn, hạng vé và người đặt.
 * Sắp theo đơn rồi theo thứ tự nhập.
 */
async function findConfirmedByDeparture(lichKhoiHanhId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT d.ma_don, d.hang_ve, n.ho_ten, n.nam_sinh, n.so_dien_thoai, n.lien_he_khan_cap,
            nd.ho_ten AS nguoi_dat, nd.so_dien_thoai AS sdt_nguoi_dat
     FROM nguoi_di n
     JOIN don_dat d ON d.id = n.don_dat_id
     JOIN nguoi_dung nd ON nd.id = d.nguoi_dung_id
     WHERE d.lich_khoi_hanh_id = ? AND d.trang_thai = 'da_xac_nhan'
     ORDER BY d.id, n.id`,
    [lichKhoiHanhId]
  );
  return rows;
}

module.exports = { createMany, findByOrderId, findConfirmedByDeparture };
