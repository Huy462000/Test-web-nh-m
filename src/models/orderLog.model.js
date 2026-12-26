// SQL cho bảng nhat_ky_don (lịch sử đổi trạng thái đơn – BR-02).
const { pool } = require('../config/db');

/**
 * Ghi 1 dòng nhật ký.
 * @param {{orderId:number, from:string|null, to:string, actorId:number|null, note?:string}} log
 *   from = null khi mới tạo đơn; actorId = null nghĩa là hệ thống tự làm.
 */
async function add(log, conn = pool) {
  await conn.execute(
    'INSERT INTO nhat_ky_don (don_dat_id, tu_trang_thai, sang_trang_thai, nguoi_thuc_hien_id, ghi_chu) VALUES (?, ?, ?, ?, ?)',
    [log.orderId, log.from, log.to, log.actorId, log.note || null]
  );
}

/**
 * Lịch sử trạng thái của 1 đơn, cũ trước mới sau.
 * Kèm vai_tro của người thực hiện (NULL = hệ thống) để service đổi ra nhãn; không trả id người thực hiện ra ngoài.
 */
async function findByOrderId(orderId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT nk.tu_trang_thai, nk.sang_trang_thai, nk.nguoi_thuc_hien_id, nd.vai_tro, nk.ghi_chu,
            DATE_FORMAT(nk.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao
     FROM nhat_ky_don nk
     LEFT JOIN nguoi_dung nd ON nd.id = nk.nguoi_thuc_hien_id
     WHERE nk.don_dat_id = ?
     ORDER BY nk.ngay_tao, nk.id`,
    [orderId]
  );
  return rows;
}

/** Lịch sử trạng thái cho trang quản trị: kèm họ tên + vai trò người thực hiện (NULL = hệ thống). */
async function findByOrderIdForAdmin(orderId, conn = pool) {
  const [rows] = await conn.execute(
    `SELECT nk.tu_trang_thai, nk.sang_trang_thai, nk.ghi_chu, nd.ho_ten AS nguoi_thuc_hien, nd.vai_tro,
            DATE_FORMAT(nk.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao
     FROM nhat_ky_don nk
     LEFT JOIN nguoi_dung nd ON nd.id = nk.nguoi_thuc_hien_id
     WHERE nk.don_dat_id = ?
     ORDER BY nk.ngay_tao, nk.id`,
    [orderId]
  );
  return rows;
}

module.exports = { add, findByOrderId, findByOrderIdForAdmin };
