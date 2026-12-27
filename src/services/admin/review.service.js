// Nghiệp vụ quản lý đánh giá ở trang quản trị (F38, BR-11) – Quản trị (Phần 3 mở thêm cho Marketing).
//   - Ẩn: bắt buộc lý do 5–255 ký tự; lưu lý do, lúc, người ẩn của lần gần nhất.
//   - Hiện lại: giữ lý do/lúc/người ẩn cũ để xem lịch sử (giống khóa tài khoản F24).
//   - Đánh giá bị ẩn không hiện ở trang khách và không tính vào điểm trung bình.
// Không đọc req/res; SQL nằm trong src/models/.
const reviewModel = require('../../models/review.model');
const { appError, toIntInRange, clean, has, parsePage, pageResult } = require('./helpers');

const PER_PAGE = 20;
const TRANG_THAI = ['hien', 'an'];
const REASON_MIN = 5;
const REASON_MAX = 255;

/* ================= Hàm thuần (có test) ================= */

function parseListQuery(query = {}) {
  const bad = () => appError(400, 'Bộ lọc không hợp lệ');
  const f = { trangThai: null, soSao: null, tourId: null };
  if (has(query.trang_thai)) {
    if (!TRANG_THAI.includes(query.trang_thai)) throw bad();
    f.trangThai = query.trang_thai;
  }
  if (has(query.so_sao)) {
    f.soSao = toIntInRange(query.so_sao, 1, 5);
    if (!f.soSao) throw bad();
  }
  if (has(query.tour_id)) {
    f.tourId = toIntInRange(query.tour_id, 1, 4294967295);
    if (!f.tourId) throw bad();
  }
  return Object.assign(f, parsePage(query.page, PER_PAGE));
}

/** { trang_thai: 'an'|'hien', ly_do } → { to, lyDo }. Ẩn mà thiếu lý do → 400. */
function validateVisibility(body = {}) {
  const to = body && body.trang_thai;
  if (!TRANG_THAI.includes(to)) throw appError(400, 'Trạng thái không hợp lệ');
  if (to === 'hien') return { to, lyDo: null };
  const lyDo = clean(body.ly_do);
  if (lyDo.length < REASON_MIN || lyDo.length > REASON_MAX) {
    const msg = `Vui lòng nhập lý do ẩn (${REASON_MIN}–${REASON_MAX} ký tự)`;
    throw appError(400, msg, { ly_do: msg });
  }
  return { to, lyDo };
}

/* ================= Nghiệp vụ ================= */

async function listReviews(query) {
  const f = parseListQuery(query);
  const [items, total] = await Promise.all([reviewModel.findAdminList(f), reviewModel.countAdminList(f)]);
  return pageResult(items, total, f);
}

/** Ẩn/hiện 1 đánh giá. PATCH /api/admin/reviews/:id */
async function setVisibility(idParam, body, actorId) {
  const id = toIntInRange(idParam, 1, 4294967295);
  if (!id) throw appError(404, 'Không tìm thấy đánh giá');
  const { to, lyDo } = validateVisibility(body);
  const review = await reviewModel.findAdminById(id);
  if (!review) throw appError(404, 'Không tìm thấy đánh giá');
  if (review.trang_thai === to) throw appError(409, to === 'an' ? 'Đánh giá này đang bị ẩn' : 'Đánh giá này đang hiện');
  if (to === 'an') await reviewModel.hide(id, { lyDo, nguoiAnId: actorId });
  else await reviewModel.show(id);
  return reviewModel.findAdminById(id);
}

module.exports = {
  // hàm thuần (test)
  parseListQuery, validateVisibility,
  // nghiệp vụ
  listReviews, setVisibility,
};
