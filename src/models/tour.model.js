// SQL cho bảng tour. Chỉ đọc tour đang hiện (trang_thai = 'hien').
// Bộ lọc đã được tour.service.js kiểm tra và chuẩn hóa trước khi truyền vào đây.
const { pool } = require('../config/db');

// "Giá từ" = giá thấp nhất trong các đợt mở bán sắp tới (giá theo đợt – BR-03);
// tour chưa có đợt nào thì lấy giá gốc ở bảng tour.
const PRICE_FROM_SQL = 'COALESCE(p.gia_min_dot, LEAST(t.gia_tron_goi, t.gia_tu_tuc))';

// Bảng phụ: mỗi tour 1 dòng gồm giá thấp nhất và ngày khởi hành gần nhất của các đợt mở bán
const FROM_SQL = `
  FROM tour t
  LEFT JOIN (
    SELECT tour_id,
           MIN(LEAST(gia_tron_goi, gia_tu_tuc)) AS gia_min_dot,
           MIN(ngay_di) AS ngay_gan
    FROM lich_khoi_hanh
    WHERE trang_thai = 'mo_ban' AND ngay_di > CURDATE()
    GROUP BY tour_id
  ) p ON p.tour_id = t.id`;

// Cách sắp xếp: chỉ chọn từ bảng tra cố định này, không ghép chuỗi người dùng gửi lên
const ORDER_BY = {
  noi_bat: 't.noi_bat DESC, t.id ASC',
  gia_tang: 'gia_tu ASC, t.id ASC',
  gia_giam: 'gia_tu DESC, t.id ASC',
  ngay_gan: 'p.ngay_gan IS NULL, p.ngay_gan ASC, t.id ASC',
};

// Tạo chuỗi "?, ?, ?" theo số phần tử của mảng (dùng cho IN (...))
const marks = (list) => list.map(() => '?').join(', ');

// Ghép điều kiện WHERE + danh sách tham số tương ứng với các dấu ?
function buildWhere(f) {
  const where = ["t.trang_thai = 'hien'"];
  const params = [];

  if (f.q) {
    // Thoát ký tự đặc biệt của LIKE (% và _) để người dùng gõ chúng như chữ thường
    const like = '%' + f.q.replace(/[\\%_]/g, (c) => '\\' + c) + '%';
    where.push('(t.ten_tour LIKE ? OR t.tinh LIKE ? OR t.mo_ta_ngan LIKE ?)');
    params.push(like, like, like);
  }
  if (f.loaiHinh.length) { where.push(`t.loai_hinh IN (${marks(f.loaiHinh)})`); params.push(...f.loaiHinh); }
  if (f.mien.length) { where.push(`t.mien IN (${marks(f.mien)})`); params.push(...f.mien); }
  if (f.capDo.length) { where.push(`t.cap_do IN (${marks(f.capDo)})`); params.push(...f.capDo); }
  if (f.soNgay.length) { where.push(`t.so_ngay IN (${marks(f.soNgay)})`); params.push(...f.soNgay); }
  if (f.tinh) { where.push('t.tinh = ?'); params.push(f.tinh); }
  if (f.noiBat) where.push('t.noi_bat = 1');
  if (f.giaMin !== null) { where.push(`${PRICE_FROM_SQL} >= ?`); params.push(f.giaMin); }
  if (f.giaMax !== null) { where.push(`${PRICE_FROM_SQL} <= ?`); params.push(f.giaMax); }

  if (f.tuNgay || f.denNgay) {
    // Tour phải có ít nhất 1 đợt mở bán khởi hành trong khoảng ngày đã chọn
    let sub = `EXISTS (SELECT 1 FROM lich_khoi_hanh x
                       WHERE x.tour_id = t.id AND x.trang_thai = 'mo_ban' AND x.ngay_di > CURDATE()`;
    if (f.tuNgay) { sub += ' AND x.ngay_di >= ?'; params.push(f.tuNgay); }
    if (f.denNgay) { sub += ' AND x.ngay_di <= ?'; params.push(f.denNgay); }
    where.push(sub + ')');
  }
  return { sql: 'WHERE ' + where.join(' AND '), params };
}

/** Danh sách tour đang hiện theo bộ lọc, có phân trang. */
async function findVisible(f) {
  const { sql, params } = buildWhere(f);
  const orderBy = ORDER_BY[f.sapXep] || ORDER_BY.noi_bat;
  // Dùng pool.query (không phải execute) vì mysql2 hay lỗi khi LIMIT/OFFSET nằm trong prepared statement.
  // pool.query vẫn thay dấu ? an toàn; limit/offset là số nguyên đã kiểm tra ở service.
  const [rows] = await pool.query(
    `SELECT t.id, t.slug, t.ten_tour, t.tinh, t.mien, t.loai_hinh, t.cap_do, t.thoi_luong, t.so_ngay,
            t.quang_duong_km, t.do_cao_tich_luy_m, t.mo_ta_ngan, t.anh_dai_dien, t.noi_bat,
            ${PRICE_FROM_SQL} AS gia_tu
     ${FROM_SQL}
     ${sql}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return rows;
}

/** Đếm tổng số tour thỏa bộ lọc (để tính số trang). */
async function countVisible(f) {
  const { sql, params } = buildWhere(f);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS tong ${FROM_SQL} ${sql}`, params);
  return Number(rows[0].tong);
}

/** Một tour đang hiện theo slug (không có → null). */
async function findBySlug(slug) {
  const [rows] = await pool.execute(
    `SELECT id, slug, ten_tour, tinh, mien, loai_hinh, cap_do, thoi_luong, so_ngay,
            quang_duong_km, do_cao_tich_luy_m, dinh_cao_nhat_m, gia_tron_goi, gia_tu_tuc,
            mo_ta_ngan, mo_ta, diem_noi_bat, bao_gom, khong_bao_gom, chuan_bi, anh_dai_dien, noi_bat
     FROM tour
     WHERE slug = ? AND trang_thai = 'hien'`,
    [slug]
  );
  return rows[0] || null;
}

/** Danh sách ngắn (slug, tên) các tour đang hiện – dùng cho ô chọn tour ở form tư vấn (F07). */
async function findVisibleOptions() {
  const [rows] = await pool.execute(
    `SELECT id, slug, ten_tour FROM tour WHERE trang_thai = 'hien' ORDER BY ten_tour`
  );
  return rows;
}

/** Các cột dùng cho bộ lọc của mọi tour đang hiện (service tự đếm). */
async function findFilterFields() {
  const [rows] = await pool.execute(
    "SELECT loai_hinh, mien, cap_do, so_ngay, thoi_luong, tinh FROM tour WHERE trang_thai = 'hien'"
  );
  return rows;
}

module.exports = { findVisible, countVisible, findBySlug, findFilterFields, findVisibleOptions };
