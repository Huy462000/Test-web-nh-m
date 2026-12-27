// Nghiệp vụ đánh giá sau chuyến đi (F15, BR-11) – phía khách.
// Quy tắc (nhóm chốt 2026-12-27):
//   - Chỉ đơn 'hoan_thanh' của chính khách mới được đánh giá; mỗi đơn 1 lần; KHÔNG sửa sau khi gửi.
//   - Số sao nguyên 1–5 (bắt buộc); nội dung không bắt buộc, tối đa 1.000 ký tự.
//   - Trang khách chỉ thấy đánh giá đang hiện; tên người đánh giá rút gọn ("Nguyễn Văn An" → "An N.").
// Không đọc req/res; SQL nằm trong src/models/.
const orderModel = require('../models/order.model');
const tourModel = require('../models/tour.model');
const reviewModel = require('../models/review.model');
const { appError, toIntInRange, has, inTransaction } = require('./admin/helpers');

const CONTENT_MAX = 1000;
const PER_PAGE = 5;

/* ================= Hàm thuần (có test) ================= */

/** "Nguyễn Văn An" → "An N."; tên 1 chữ giữ nguyên. Không lộ họ tên đầy đủ của khách. */
function shortName(hoTen) {
  const parts = String(hoTen || '').trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Khách Trekaholic';
  if (parts.length === 1) return parts[0];
  return `${parts[parts.length - 1]} ${parts[0].charAt(0).toUpperCase()}.`;
}

/** Điểm trung bình làm tròn 1 chữ số thập phân (4.666 → 4.7). Chưa có đánh giá → null. */
function roundScore(avg) {
  if (avg === null || avg === undefined || Number.isNaN(Number(avg))) return null;
  return Math.round(Number(avg) * 10) / 10;
}

/** Kiểm tra { so_sao, noi_dung }. Sai → 400 kèm lỗi từng ô. */
function validateReview(body = {}) {
  const b = body && typeof body === 'object' ? body : {};
  const errors = {};
  const soSao = toIntInRange(b.so_sao, 1, 5);
  if (!soSao) errors.so_sao = 'Vui lòng chọn từ 1 đến 5 sao';
  // Giữ xuống dòng của khách, chỉ bỏ khoảng trắng đầu/cuối
  const noiDung = typeof b.noi_dung === 'string' ? b.noi_dung.trim() : '';
  if (b.noi_dung !== undefined && b.noi_dung !== null && typeof b.noi_dung !== 'string') errors.noi_dung = 'Nội dung không hợp lệ';
  else if (noiDung.length > CONTENT_MAX) errors.noi_dung = `Nội dung tối đa ${CONTENT_MAX} ký tự`;
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại đánh giá', errors);
  return { soSao, noiDung: noiDung || null };
}

/** Đánh giá của chính khách (chủ đơn thấy cả khi bị ẩn, kèm lý do). */
function toOwnReview(r) {
  if (!r) return null;
  return {
    so_sao: Number(r.so_sao),
    noi_dung: r.noi_dung,
    trang_thai: r.trang_thai,
    ly_do_an: r.trang_thai === 'an' ? r.ly_do_an : null,
    ngay_tao: r.ngay_tao,
  };
}

/* ================= Nghiệp vụ ================= */

/**
 * Khách đánh giá 1 đơn đã hoàn thành. Khóa đơn trong transaction để 2 lần bấm cùng lúc không tạo 2 đánh giá
 * (thêm khóa UNIQUE don_dat_id ở CSDL chặn lần cuối).
 * POST /api/account/orders/:maDon/review
 */
async function createReview(maDon, userId, body) {
  const input = validateReview(body);
  if (typeof maDon !== 'string' || !/^TRK-[A-Z0-9]{8}$/.test(maDon)) throw appError(404, 'Không tìm thấy đơn');
  const orderId = await orderModel.findIdByMaDonForUser(maDon, userId);
  if (!orderId) throw appError(404, 'Không tìm thấy đơn');

  try {
    await inTransaction(async (conn) => {
      const order = await orderModel.lockById(orderId, conn);
      if (order.trang_thai !== 'hoan_thanh') throw appError(409, 'Chỉ đánh giá được chuyến đi đã hoàn thành');
      if (await reviewModel.findByOrderId(orderId, conn)) throw appError(409, 'Chuyến đi này đã được đánh giá');
      await reviewModel.create({ donDatId: orderId, soSao: input.soSao, noiDung: input.noiDung }, conn);
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw appError(409, 'Chuyến đi này đã được đánh giá');
    throw err;
  }
  return toOwnReview(await reviewModel.findByOrderId(orderId));
}

/** Điểm trung bình + số đánh giá đang hiện của nhiều tour → Map tour_id → { diem_tb, so_danh_gia }. */
async function ratingsForTours(tourIds) {
  const map = await reviewModel.summaryByTourIds(tourIds);
  const out = new Map();
  for (const [id, s] of map) out.set(id, { diem_tb: roundScore(s.diem), so_danh_gia: s.so });
  return out;
}

/**
 * Danh sách đánh giá đang hiện của 1 tour (công khai). Tour không có/đang ẩn → null.
 * GET /api/tours/:slug/reviews?page=
 */
async function listTourReviews(slug, query = {}) {
  if (typeof slug !== 'string' || slug.length > 160 || !/^[a-z0-9-]+$/.test(slug)) return null;
  const tour = await tourModel.findBySlug(slug);
  if (!tour) return null;

  let page = 1;
  if (has(query.page)) {
    page = toIntInRange(query.page, 1, 10000);
    if (!page) throw appError(400, 'Số trang không hợp lệ');
  }
  const summary = (await ratingsForTours([tour.id])).get(tour.id) || { diem_tb: null, so_danh_gia: 0 };
  const rows = await reviewModel.findVisibleByTour(tour.id, { limit: PER_PAGE, offset: (page - 1) * PER_PAGE });
  return {
    ...summary,
    page,
    total_pages: Math.max(1, Math.ceil(summary.so_danh_gia / PER_PAGE)),
    items: rows.map((r) => ({
      id: r.id,
      so_sao: r.so_sao,
      noi_dung: r.noi_dung,
      ngay_tao: r.ngay_tao,
      ngay_di: r.ngay_di,
      ten_hien_thi: shortName(r.ho_ten),
    })),
  };
}

module.exports = {
  // hàm thuần (test)
  shortName, roundScore, validateReview, toOwnReview, CONTENT_MAX,
  // nghiệp vụ
  createReview, ratingsForTours, listTourReviews,
};
