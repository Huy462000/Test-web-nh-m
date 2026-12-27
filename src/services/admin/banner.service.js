// Quản lý banner trang chủ ở trang quản trị (F35, BR-12) – Quản trị + Marketing.
//   - Thêm (mặc định tắt), sửa, bật/tắt, tải ảnh, xóa hẳn (kèm file ảnh đã tải lên).
//   - Chỉ bật được khi đã có ảnh. Liên kết chỉ nhận đường dẫn nội bộ.
//   - Thời gian hiển thị: hien_tu / hien_den (bỏ trống = không giới hạn), hien_den phải sau hien_tu.
// Không đọc req/res; SQL nằm trong src/models/.
const bannerModel = require('../../models/banner.model');
const { removeUploadedFile } = require('../../utils/uploads');
const { isInternalLink, MAX_ACTIVE } = require('../banner.service');
const { appError, toIntInRange, clean, has } = require('./helpers');

const TRANG_THAI = ['bat', 'tat'];
const MAX_BANNERS = 20;

/* ================= Hàm thuần (có test) ================= */

/**
 * Ô "datetime-local" của trình duyệt: 'YYYY-MM-DDTHH:MM' (hoặc có dấu cách thay chữ T).
 * Trả 'YYYY-MM-DD HH:MM:00' để lưu DATETIME; bỏ trống → null; sai → undefined.
 */
function parseDateTime(value) {
  if (!has(value)) return null;
  if (typeof value !== 'string') return undefined;
  const m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})$/.exec(value.trim());
  if (!m) return undefined;
  const [, y, mo, d, h, mi] = m.map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d, h, mi));
  const ok = date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d
    && h <= 23 && mi <= 59 && y >= 2000 && y <= 2100;
  return ok ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:00` : undefined;
}

/** Kiểm tra form banner. Sai → 400 kèm lỗi từng ô. */
function validateBannerInput(body = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const errors = {};
  const tieuDe = clean(b.tieu_de);
  const phuDe = clean(b.phu_de);
  const moTa = clean(b.mo_ta);
  const chuNut = clean(b.chu_nut) || 'Xem thêm';
  const lienKet = typeof b.lien_ket === 'string' ? b.lien_ket.trim() : '';

  if (tieuDe.length < 5 || tieuDe.length > 120) errors.tieu_de = 'Tiêu đề từ 5 đến 120 ký tự';
  if (phuDe.length > 60) errors.phu_de = 'Dòng nhỏ tối đa 60 ký tự';
  if (moTa.length > 255) errors.mo_ta = 'Mô tả tối đa 255 ký tự';
  if (chuNut.length < 2 || chuNut.length > 40) errors.chu_nut = 'Chữ trên nút từ 2 đến 40 ký tự';
  if (!isInternalLink(lienKet)) errors.lien_ket = 'Chỉ nhận đường dẫn trong website, bắt đầu bằng "/" (ví dụ /tours?cap_do=de)';

  let thuTu = 0;
  if (has(b.thu_tu)) {
    thuTu = toIntInRange(typeof b.thu_tu === 'number' ? b.thu_tu : String(b.thu_tu), 0, 999);
    if (thuTu === null) errors.thu_tu = 'Thứ tự là số từ 0 đến 999';
  }
  const hienTu = parseDateTime(b.hien_tu);
  const hienDen = parseDateTime(b.hien_den);
  if (hienTu === undefined) errors.hien_tu = 'Thời điểm bắt đầu không hợp lệ';
  if (hienDen === undefined) errors.hien_den = 'Thời điểm kết thúc không hợp lệ';
  if (hienTu && hienDen && hienDen <= hienTu) errors.hien_den = 'Thời điểm kết thúc phải sau thời điểm bắt đầu';

  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin banner', errors);
  return { tieuDe, phuDe: phuDe || null, moTa: moTa || null, lienKet, chuNut, thuTu, hienTu, hienDen };
}

/**
 * Banner có đang hiện ở trang chủ lúc `now` không ('YYYY-MM-DD HH:MM' giờ VN) – để trang quản trị ghi rõ.
 * (Trang chủ còn giới hạn tối đa MAX_ACTIVE banner.)
 */
function displayState(b, now) {
  if (b.trang_thai !== 'bat') return 'tat';
  if (!b.anh) return 'thieu_anh';
  if (b.hien_tu && b.hien_tu > now) return 'chua_toi';
  if (b.hien_den && b.hien_den <= now) return 'het_han';
  return 'dang_hien';
}

function parseId(value) {
  const id = toIntInRange(value, 1, 4294967295);
  if (!id) throw appError(404, 'Không tìm thấy banner');
  return id;
}

// Giờ Việt Nam hiện tại dạng 'YYYY-MM-DD HH:MM' (so sánh chuỗi được với hien_tu/hien_den)
function nowVN() {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 16).replace('T', ' ');
}

const withState = (b, now = nowVN()) => ({ ...b, hien_thi: displayState(b, now) });

/* ================= Nghiệp vụ ================= */

async function listBanners() {
  const now = nowVN();
  const items = (await bannerModel.findAll()).map((b) => withState(b, now));
  return { items, toi_da_trang_chu: MAX_ACTIVE };
}

async function getBanner(idParam) {
  const b = await bannerModel.findById(parseId(idParam));
  if (!b) throw appError(404, 'Không tìm thấy banner');
  return withState(b);
}

async function createBanner(body) {
  const input = validateBannerInput(body);
  if ((await bannerModel.countAll()) >= MAX_BANNERS) throw appError(409, `Tối đa ${MAX_BANNERS} banner, hãy xóa bớt banner cũ`);
  const id = await bannerModel.insert(input);
  return getBanner(id);
}

async function updateBanner(idParam, body) {
  const id = parseId(idParam);
  if (!(await bannerModel.findById(id))) throw appError(404, 'Không tìm thấy banner');
  await bannerModel.update(id, validateBannerInput(body));
  return getBanner(id);
}

/** Bật/tắt. PATCH /api/admin/banners/:id/status { trang_thai } – bật cần có ảnh. */
async function setStatus(idParam, body) {
  const id = parseId(idParam);
  const to = body && body.trang_thai;
  if (!TRANG_THAI.includes(to)) throw appError(400, 'Trạng thái không hợp lệ');
  const b = await bannerModel.findById(id);
  if (!b) throw appError(404, 'Không tìm thấy banner');
  if (b.trang_thai === to) throw appError(409, to === 'bat' ? 'Banner đang bật' : 'Banner đang tắt');
  if (to === 'bat' && !b.anh) throw appError(409, 'Vui lòng tải ảnh banner trước khi bật');
  await bannerModel.setStatus(id, to);
  return getBanner(id);
}

async function setImage(idParam, publicPath) {
  try {
    const id = parseId(idParam);
    const b = await bannerModel.findById(id);
    if (!b) throw appError(404, 'Không tìm thấy banner');
    await bannerModel.setImage(id, publicPath);
    removeUploadedFile(b.anh); // ảnh mẫu /images/... không bị xóa
    return getBanner(id);
  } catch (err) {
    removeUploadedFile(publicPath);
    throw err;
  }
}

/** Xóa hẳn banner (không liên kết dữ liệu khác) + file ảnh đã tải lên. */
async function deleteBanner(idParam) {
  const id = parseId(idParam);
  const b = await bannerModel.findById(id);
  if (!b) throw appError(404, 'Không tìm thấy banner');
  await bannerModel.remove(id);
  removeUploadedFile(b.anh);
  return { id };
}

module.exports = {
  // hàm thuần (test)
  parseDateTime, validateBannerInput, displayState,
  // nghiệp vụ
  listBanners, getBanner, createBanner, updateBanner, setStatus, setImage, deleteBanner,
};
