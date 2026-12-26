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

module.exports = { add };
