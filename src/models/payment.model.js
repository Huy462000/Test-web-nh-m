// SQL cho bảng thanh_toan (các lần thanh toán qua VNPay).
// Bước 7 (VNPay) sẽ thêm hàm ghi; hiện chỉ có hàm đọc cho trang quản trị.
const { pool } = require('../config/db');

/** Các lần thanh toán của 1 đơn, cũ trước mới sau. Không trả cột du_lieu (dữ liệu thô VNPay). */
async function findByOrderId(orderId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT ma_giao_dich, so_tien, ket_qua, ma_phan_hoi, ngan_hang,
            DATE_FORMAT(ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao
     FROM thanh_toan WHERE don_dat_id = ? ORDER BY ngay_tao, id`,
    [orderId]
  );
  return rows.map((r) => ({ ...r, so_tien: Number(r.so_tien) }));
}

module.exports = { findByOrderId };
