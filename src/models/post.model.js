// SQL cho bảng bai_viet (bài viết kinh nghiệm – F34, BR-12).
// Không có hàm xóa: bài viết chỉ ẩn/hiện (quyết định 2026-12-27).
const { pool } = require('../config/db');

const LIST_COLUMNS = `
  b.id, b.slug, b.tieu_de, b.chuyen_muc, b.tom_tat, b.anh_dai_dien, b.trang_thai,
  DATE_FORMAT(b.ngay_tao, '%Y-%m-%d %H:%i:%s') AS ngay_tao,
  DATE_FORMAT(b.ngay_cap_nhat, '%Y-%m-%d %H:%i:%s') AS ngay_cap_nhat`;

/* ---------- Trang khách: chỉ bài đang hiện ---------- */

async function findVisible({ limit, offset }) {
  const [rows] = await pool.query(
    `SELECT ${LIST_COLUMNS} FROM bai_viet b
     WHERE b.trang_thai = 'hien'
     ORDER BY b.ngay_tao DESC, b.id DESC
     LIMIT ? OFFSET ?`,
    [limit, offset]
  );
  return rows;
}

async function countVisible() {
  const [rows] = await pool.execute("SELECT COUNT(*) AS tong FROM bai_viet WHERE trang_thai = 'hien'");
  return Number(rows[0].tong);
}

/** Bài đang hiện theo slug (kèm nội dung). Không có / đang ẩn → null. */
async function findVisibleBySlug(slug) {
  const [rows] = await pool.execute(
    `SELECT ${LIST_COLUMNS}, b.noi_dung FROM bai_viet b WHERE b.slug = ? AND b.trang_thai = 'hien'`,
    [slug]
  );
  return rows[0] || null;
}

/** Vài bài đang hiện khác (gợi ý cuối trang đọc bài). */
async function findOtherVisible(exceptId, limit) {
  const [rows] = await pool.query(
    `SELECT ${LIST_COLUMNS} FROM bai_viet b
     WHERE b.trang_thai = 'hien' AND b.id <> ?
     ORDER BY b.ngay_tao DESC, b.id DESC LIMIT ?`,
    [exceptId, limit]
  );
  return rows;
}

/* ---------- Trang quản trị ---------- */

function buildAdminWhere(f) {
  const where = [];
  const params = [];
  if (f.trangThai) { where.push('b.trang_thai = ?'); params.push(f.trangThai); }
  if (f.q) {
    where.push('(b.tieu_de LIKE ? OR b.chuyen_muc LIKE ?)');
    params.push(`%${f.q}%`, `%${f.q}%`);
  }
  return { sql: where.length ? 'WHERE ' + where.join(' AND ') : '', params };
}

async function findAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.query(
    `SELECT ${LIST_COLUMNS}, nd.ho_ten AS nguoi_tao
     FROM bai_viet b LEFT JOIN nguoi_dung nd ON nd.id = b.nguoi_tao_id
     ${sql}
     ORDER BY b.ngay_tao DESC, b.id DESC
     LIMIT ? OFFSET ?`,
    [...params, f.limit, f.offset]
  );
  return rows;
}

async function countAdminList(f) {
  const { sql, params } = buildAdminWhere(f);
  const [rows] = await pool.execute(`SELECT COUNT(*) AS tong FROM bai_viet b ${sql}`, params);
  return Number(rows[0].tong);
}

/** 1 bài (mọi trạng thái, kèm nội dung) cho form sửa. */
async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT ${LIST_COLUMNS}, b.noi_dung, nd.ho_ten AS nguoi_tao
     FROM bai_viet b LEFT JOIN nguoi_dung nd ON nd.id = b.nguoi_tao_id
     WHERE b.id = ?`,
    [id]
  );
  return rows[0] || null;
}

/** Slug đã có bài khác dùng chưa (exceptId = bài đang sửa). */
async function slugExists(slug, exceptId = 0) {
  const [rows] = await pool.execute('SELECT id FROM bai_viet WHERE slug = ? AND id <> ? LIMIT 1', [slug, exceptId]);
  return rows.length > 0;
}

/** Thêm bài mới (mặc định trạng thái 'an' = nháp). Trùng slug → ER_DUP_ENTRY. */
async function insert(p, nguoiTaoId) {
  const [r] = await pool.execute(
    `INSERT INTO bai_viet (slug, tieu_de, chuyen_muc, tom_tat, noi_dung, nguoi_tao_id)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [p.slug, p.tieuDe, p.chuyenMuc, p.tomTat, p.noiDung, nguoiTaoId]
  );
  return r.insertId;
}

async function update(id, p) {
  await pool.execute(
    'UPDATE bai_viet SET slug = ?, tieu_de = ?, chuyen_muc = ?, tom_tat = ?, noi_dung = ? WHERE id = ?',
    [p.slug, p.tieuDe, p.chuyenMuc, p.tomTat, p.noiDung, id]
  );
}

async function setStatus(id, trangThai) {
  await pool.execute('UPDATE bai_viet SET trang_thai = ? WHERE id = ?', [trangThai, id]);
}

async function setImage(id, duongDan) {
  await pool.execute('UPDATE bai_viet SET anh_dai_dien = ? WHERE id = ?', [duongDan, id]);
}

module.exports = {
  findVisible, countVisible, findVisibleBySlug, findOtherVisible,
  findAdminList, countAdminList, findById, slugExists, insert, update, setStatus, setImage,
};
