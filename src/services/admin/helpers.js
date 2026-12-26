// Hàm nhỏ dùng chung cho các service trang quản trị (đơn hàng, tư vấn, người dùng, thống kê).
// Không đọc req/res, không có SQL.
const { pool } = require('../../config/db');

/** Lỗi có mã HTTP để controller trả về (errors: lỗi theo từng ô của form). */
function appError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

/** Số nguyên trong khoảng [min, max] (nhận số hoặc chuỗi chữ số); sai → null. */
function toIntInRange(value, min, max) {
  const n = typeof value === 'number' ? value : (typeof value === 'string' && /^\d{1,10}$/.test(value.trim()) ? Number(value) : NaN);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** 'YYYY-MM-DD' là ngày có thật? */
function isValidDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

/** Chuỗi đã bỏ khoảng trắng thừa; không phải chuỗi → ''. */
const clean = (value) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');

/** Ô lọc có giá trị (không rỗng)? */
const has = (value) => value !== undefined && value !== null && value !== '';

/** Đọc số trang (?page=) → { page, limit, offset }. Sai → lỗi 400. */
function parsePage(value, perPage) {
  let page = 1;
  if (has(value)) {
    page = toIntInRange(value, 1, 10000);
    if (!page) throw appError(400, 'Bộ lọc không hợp lệ');
  }
  return { page, limit: perPage, offset: (page - 1) * perPage };
}

/** Đọc cặp ngày lọc tu_ngay / den_ngay (có thể bỏ trống). Sai → 400. */
function parseDateRange(query = {}) {
  const r = { tuNgay: null, denNgay: null };
  for (const [key, prop] of [['tu_ngay', 'tuNgay'], ['den_ngay', 'denNgay']]) {
    if (has(query[key])) {
      if (!isValidDate(query[key])) throw appError(400, 'Ngày lọc không hợp lệ');
      r[prop] = query[key];
    }
  }
  if (r.tuNgay && r.denNgay && r.tuNgay > r.denNgay) throw appError(400, '"Từ ngày" phải trước "Đến ngày"');
  return r;
}

/** Ô tìm kiếm: tối đa 100 ký tự. */
function parseSearch(value) {
  const q = clean(value);
  if (q.length > 100) throw appError(400, 'Từ khóa tìm kiếm quá dài');
  return q || null;
}

/** Kết quả phân trang chuẩn trả về trình duyệt. */
function pageResult(items, total, f) {
  return { items, page: f.page, total_pages: Math.max(1, Math.ceil(total / f.limit)), total };
}

/** Chạy fn(conn) trong 1 transaction: lỗi thì rollback. */
async function inTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback().catch(() => {});
    throw err;
  } finally {
    conn.release();
  }
}

module.exports = {
  appError, toIntInRange, isValidDate, clean, has, parsePage, parseDateRange, parseSearch, pageResult, inTransaction,
};
