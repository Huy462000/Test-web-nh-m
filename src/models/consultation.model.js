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

/* ---------- Trang quản trị (F31) ---------- */

const escapeLike = (text) => text.replace(/[\\%_]/g, (c) => '\\' + c);

/** f: { trangThai, tuNgay, denNgay (lọc theo ngay_du_kien), q (họ tên / SĐT / email) } */
function buildAdminWhere(f) {
  const where = [];
  const params = [];
  if (f.trangThai) { where.push('tv.trang_thai = ?'); params.push(f.trangThai); }
  if (f.tuNgay) { where.push('tv.ngay_du_kien >= ?'); params.push(f.tuNgay); }
  if (f.denNgay) { where.push('tv.ngay_du_kien <= ?'); params.push(f.denNgay); }
  if (f.q) {
    const like = '%' + escapeLike(f.q) + '%';
    where.push('(tv.ho_ten LIKE ? OR tv.so_dien_thoai LIKE ? OR tv.email LIKE ?)');
    params.push(like, like, like);
  }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

const ADMIN_COLUMNS = `
  tv.id, tv.ho_ten, tv.so_dien_thoai, tv.email, tv.so_nguoi_du_kien, tv.noi_dung,
  DATE_FORMAT(tv.ngay_du_kien, '%Y-%m-%d') AS ngay_du_kien,
  tv.trang_thai, tv.ghi_chu_noi_bo,
  DATE_FORMAT(tv.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
  t.id AS tour_id, t.ten_tour, xl.ho_ten AS nguoi_xu_ly`;

const ADMIN_FROM = `
  FROM tu_van tv
  LEFT JOIN tour t ON t.id = tv.tour_id
  LEFT JOIN nguoi_dung xl ON xl.id = tv.nguoi_xu_ly_id`;

/** Danh sách yêu cầu tư vấn, MỚI NHẤT trước (F31). */
async function findAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.query(
    `SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM} ${sql}
     ORDER BY tv.ngay_tao DESC, tv.id DESC
     LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return rows;
}

async function countAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS tong FROM tu_van tv ${sql}`, params);
  return Number(rows[0].tong);
}

async function findAdminById(id, conn = pool) {
  const [rows] = await conn.execute(`SELECT ${ADMIN_COLUMNS} ${ADMIN_FROM} WHERE tv.id = ?`, [id]);
  return rows[0] || null;
}

/** Cập nhật trạng thái + ghi chú nội bộ, ghi lại nhân viên cập nhật. Trả false khi không có yêu cầu này. */
async function updateByStaff(id, { trangThai, ghiChuNoiBo, nguoiXuLyId }, conn = pool) {
  const [r] = await conn.execute(
    'UPDATE tu_van SET trang_thai = ?, ghi_chu_noi_bo = ?, nguoi_xu_ly_id = ? WHERE id = ?',
    [trangThai, ghiChuNoiBo, nguoiXuLyId, id]
  );
  return r.affectedRows > 0;
}

/** Số yêu cầu đang ở trạng thái 'moi'. */
async function countNew(conn = pool) {
  const [rows] = await conn.execute("SELECT COUNT(*) AS n FROM tu_van WHERE trang_thai = 'moi'");
  return Number(rows[0].n);
}

module.exports = { create, findAdminList, countAdminList, findAdminById, updateByStaff, countNew };
