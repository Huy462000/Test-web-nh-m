// Quản lý bài viết ở trang quản trị (F34, BR-12) – Quản trị + Marketing.
//   - Thêm (mặc định ẩn = nháp), sửa, ẩn/hiện, tải ảnh đại diện. Không xóa bài.
//   - Đường dẫn (slug) bỏ trống thì tự tạo từ tiêu đề; trùng thì thêm "-2", "-3"…
// Không đọc req/res; SQL nằm trong src/models/.
const postModel = require('../../models/post.model');
const { toSlug } = require('../../utils/slug');
const { removeUploadedFile } = require('../../utils/uploads');
const { SLUG_RE } = require('../post.service');
const { appError, toIntInRange, clean, has, parsePage, parseSearch, pageResult } = require('./helpers');

const PER_PAGE = 20;
const TRANG_THAI = ['hien', 'an'];
// Giới hạn độ dài (khớp cột trong docs/DATABASE.md 2.17; nội dung TEXT ≤ 65.535 byte → 20.000 ký tự là an toàn)
const LIMITS = {
  tieu_de: [10, 200], chuyen_muc: [2, 50], tom_tat: [20, 300], noi_dung: [50, 20000],
};

/* ================= Hàm thuần (có test) ================= */

/** Nội dung bài: giữ xuống dòng, bỏ khoảng trắng cuối dòng, gộp quá 2 dòng trống. */
function cleanContent(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/\s+$/, '')).join('\n')
    .replace(/\n{3,}/g, '\n\n').trim();
}

/** Kiểm tra form bài viết → { tieuDe, chuyenMuc, tomTat, noiDung, slug|null }. Sai → 400 kèm lỗi từng ô. */
function validatePostInput(body = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const errors = {};
  const v = {
    tieu_de: clean(b.tieu_de),
    chuyen_muc: clean(b.chuyen_muc),
    tom_tat: clean(b.tom_tat),
    noi_dung: cleanContent(b.noi_dung),
  };
  const NAMES = { tieu_de: 'Tiêu đề', chuyen_muc: 'Chuyên mục', tom_tat: 'Tóm tắt', noi_dung: 'Nội dung' };
  for (const [key, [min, max]] of Object.entries(LIMITS)) {
    if (v[key].length < min || v[key].length > max) errors[key] = `${NAMES[key]} từ ${min} đến ${max.toLocaleString('vi-VN')} ký tự`;
  }
  // Đường dẫn bỏ trống → null (service tự tạo từ tiêu đề)
  const slug = clean(b.slug).toLowerCase() || null;
  if (slug && (slug.length > 160 || !SLUG_RE.test(slug))) errors.slug = 'Đường dẫn chỉ gồm chữ thường không dấu, số và dấu gạch ngang';
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin bài viết', errors);
  return { tieuDe: v.tieu_de, chuyenMuc: v.chuyen_muc, tomTat: v.tom_tat, noiDung: v.noi_dung, slug };
}

function parseListQuery(query = {}) {
  const f = { trangThai: null, q: parseSearch(query.q) };
  if (has(query.trang_thai)) {
    if (!TRANG_THAI.includes(query.trang_thai)) throw appError(400, 'Bộ lọc không hợp lệ');
    f.trangThai = query.trang_thai;
  }
  return Object.assign(f, parsePage(query.page, PER_PAGE));
}

function parseId(value) {
  const id = toIntInRange(value, 1, 4294967295);
  if (!id) throw appError(404, 'Không tìm thấy bài viết');
  return id;
}

/* ================= Nghiệp vụ ================= */

// Slug: người nhập tự gõ → phải chưa ai dùng (409); bỏ trống → tạo từ tiêu đề, trùng thì thêm số.
async function resolveSlug(input, exceptId = 0) {
  if (input.slug) {
    if (await postModel.slugExists(input.slug, exceptId)) {
      throw appError(409, 'Đường dẫn này đã có bài khác dùng', { slug: 'Đường dẫn đã có bài khác dùng' });
    }
    return input.slug;
  }
  const base = toSlug(input.tieuDe) || 'bai-viet';
  for (let i = 1; i <= 50; i += 1) {
    const candidate = i === 1 ? base : `${base}-${i}`;
    if (!(await postModel.slugExists(candidate, exceptId))) return candidate;
  }
  throw appError(409, 'Không tạo được đường dẫn, vui lòng tự nhập', { slug: 'Vui lòng tự nhập đường dẫn' });
}

async function listPosts(query) {
  const f = parseListQuery(query);
  const [items, total] = await Promise.all([postModel.findAdminList(f), postModel.countAdminList(f)]);
  return pageResult(items, total, f);
}

async function getPost(idParam) {
  const post = await postModel.findById(parseId(idParam));
  if (!post) throw appError(404, 'Không tìm thấy bài viết');
  return post;
}

/** Thêm bài mới – trạng thái ẩn (nháp) để kiểm tra trước khi đăng. */
async function createPost(body, actorId) {
  const input = validatePostInput(body);
  input.slug = await resolveSlug(input);
  try {
    const id = await postModel.insert(input, actorId);
    return postModel.findById(id);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw appError(409, 'Đường dẫn này đã có bài khác dùng', { slug: 'Đường dẫn đã có bài khác dùng' });
    throw err;
  }
}

async function updatePost(idParam, body) {
  const id = parseId(idParam);
  const current = await postModel.findById(id);
  if (!current) throw appError(404, 'Không tìm thấy bài viết');
  const input = validatePostInput(body);
  // Sửa mà bỏ trống đường dẫn thì giữ đường dẫn cũ (link đã chia sẻ không bị hỏng)
  input.slug = input.slug ? await resolveSlug(input, id) : current.slug;
  try {
    await postModel.update(id, input);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw appError(409, 'Đường dẫn này đã có bài khác dùng', { slug: 'Đường dẫn đã có bài khác dùng' });
    throw err;
  }
  return postModel.findById(id);
}

/** Ẩn/hiện bài. PATCH /api/admin/posts/:id/status { trang_thai } */
async function setStatus(idParam, body) {
  const id = parseId(idParam);
  const to = body && body.trang_thai;
  if (!TRANG_THAI.includes(to)) throw appError(400, 'Trạng thái không hợp lệ');
  const post = await postModel.findById(id);
  if (!post) throw appError(404, 'Không tìm thấy bài viết');
  if (post.trang_thai === to) throw appError(409, to === 'hien' ? 'Bài viết đang hiện' : 'Bài viết đang ẩn');
  await postModel.setStatus(id, to);
  return postModel.findById(id);
}

/** Thay ảnh đại diện (middleware upload đã kiểm tra file). Lỗi thì xóa file vừa tải. */
async function setImage(idParam, publicPath) {
  try {
    const id = parseId(idParam);
    const post = await postModel.findById(id);
    if (!post) throw appError(404, 'Không tìm thấy bài viết');
    await postModel.setImage(id, publicPath);
    removeUploadedFile(post.anh_dai_dien); // ảnh mẫu /images/... không bị xóa
    return { anh_dai_dien: publicPath };
  } catch (err) {
    removeUploadedFile(publicPath);
    throw err;
  }
}

module.exports = {
  // hàm thuần (test)
  validatePostInput, cleanContent, parseListQuery, LIMITS,
  // nghiệp vụ
  listPosts, getPost, createPost, updatePost, setStatus, setImage,
};
