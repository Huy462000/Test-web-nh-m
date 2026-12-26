// SQL cho bảng tu_van (yêu cầu tư vấn – F07). Chỉ có câu lệnh SQL, không có quy tắc nghiệp vụ.
const { pool } = require('../config/db');

/** Lưu một yêu cầu tư vấn mới (trạng thái mặc định 'moi'). Trả về id vừa tạo. */
async function create(data, conn = pool) {
  const [result] = await conn.execute(
    `INSERT INTO tu_van (ho_ten, so_dien_thoai, email, tour_id, so_nguoi_du_kien, ngay_du_kien, noi_dung)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      data.ho_ten, data.so_dien_thoai, data.email, data.tour_id,
      data.so_nguoi_du_kien, data.ngay_du_kien, data.noi_dung,
    ]
  );
  return result.insertId;
}

module.exports = { create };
