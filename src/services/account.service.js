// Nghiệp vụ trang tài khoản khách: hồ sơ (F08), đổi mật khẩu, danh sách đơn (F13), lịch sử tour (BR-06).
// Chi tiết đơn và tự hủy đơn nằm trong booking.service.js (dùng chung changeOrderStatus – BR-02).
// Không đọc req/res; SQL nằm trong src/models/.
const bcrypt = require('bcrypt');
const userModel = require('../models/user.model');
const orderModel = require('../models/order.model');
const passwordResetModel = require('../models/passwordReset.model');
const reviewModel = require('../models/review.model');
const { toOwnReview } = require('./review.service');
const { isPhone, isStrongPassword } = require('../utils/validators');

const BCRYPT_COST = 10;
const PAGE_SIZE = 10;
const MSG_PASSWORD_RULE = 'Mật khẩu cần ít nhất 8 ký tự, có cả chữ và số';

// Các trạng thái đơn hợp lệ để lọc (trùng ENUM don_dat.trang_thai)
const ORDER_STATUSES = [
  'cho_thanh_toan', 'da_xac_nhan', 'het_han', 'da_huy',
  'yeu_cau_huy_doi', 'can_hoan_tien', 'da_hoan_tien', 'hoan_thanh',
];

// Tạo lỗi có mã HTTP để controller trả về (errors: lỗi theo từng ô của form)
function appError(status, message, errors) {
  const err = new Error(message);
  err.status = status;
  if (errors) err.errors = errors;
  return err;
}

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

/* ---------------- Hồ sơ cá nhân (F08) ---------------- */

/** Hồ sơ của người đang đăng nhập. */
async function getProfile(userId) {
  const u = await userModel.findProfileById(userId);
  if (!u) throw appError(404, 'Không tìm thấy tài khoản');
  return { ho_ten: u.ho_ten, email: u.email, so_dien_thoai: u.so_dien_thoai, lien_he_khan_cap: u.lien_he_khan_cap };
}

/**
 * Kiểm tra form hồ sơ. Email KHÔNG được đổi nên bỏ qua nếu gửi lên.
 * Không lưu thông tin sức khỏe (chỉ 3 ô dưới đây).
 * @returns {{data:object, errors:object}}
 */
function validateProfile(body = {}) {
  const data = {
    hoTen: clean(body.ho_ten).replace(/\s+/g, ' '),
    soDienThoai: clean(body.so_dien_thoai).replace(/[\s.]/g, ''),
    lienHeKhanCap: clean(body.lien_he_khan_cap).replace(/\s+/g, ' ') || null,
  };
  const errors = {};
  if (data.hoTen.length < 2 || data.hoTen.length > 100) errors.ho_ten = 'Họ tên cần từ 2 đến 100 ký tự';
  if (!isPhone(data.soDienThoai)) errors.so_dien_thoai = 'Số điện thoại cần 10 chữ số, bắt đầu bằng 0';
  if (data.lienHeKhanCap && data.lienHeKhanCap.length > 150) errors.lien_he_khan_cap = 'Liên hệ khẩn cấp tối đa 150 ký tự';
  return { data, errors };
}

/** Lưu hồ sơ. Trả hồ sơ mới (controller dùng ho_ten để cập nhật session). */
async function updateProfile(userId, body) {
  const { data, errors } = validateProfile(body);
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin', errors);

  if (await userModel.isPhoneTakenByOther(data.soDienThoai, userId)) {
    throw appError(409, 'Số điện thoại đã được sử dụng', { so_dien_thoai: 'Số điện thoại đã được tài khoản khác sử dụng' });
  }
  try {
    await userModel.updateProfile(userId, data);
  } catch (err) {
    // Hai người cùng đổi sang 1 SĐT đúng cùng lúc → CSDL chặn bằng UNIQUE
    if (err.code === 'ER_DUP_ENTRY') {
      throw appError(409, 'Số điện thoại đã được sử dụng', { so_dien_thoai: 'Số điện thoại đã được tài khoản khác sử dụng' });
    }
    throw err;
  }
  return getProfile(userId);
}

/* ---------------- Đổi mật khẩu ---------------- */

/** Kiểm tra dạng dữ liệu đổi mật khẩu (chưa so với CSDL). */
function validatePasswordChange(body = {}) {
  const oldPw = typeof body.mat_khau_cu === 'string' ? body.mat_khau_cu : '';
  const newPw = typeof body.mat_khau_moi === 'string' ? body.mat_khau_moi : '';
  const errors = {};
  if (!oldPw) errors.mat_khau_cu = 'Vui lòng nhập mật khẩu hiện tại';
  if (!isStrongPassword(newPw)) errors.mat_khau_moi = MSG_PASSWORD_RULE;
  else if (newPw === oldPw) errors.mat_khau_moi = 'Mật khẩu mới phải khác mật khẩu hiện tại';
  return { oldPw, newPw, errors };
}

/** Đổi mật khẩu: phải đúng mật khẩu cũ. Đổi xong thì link quên mật khẩu còn hạn (nếu có) hết hiệu lực. */
async function changePassword(userId, body) {
  const { oldPw, newPw, errors } = validatePasswordChange(body);
  if (Object.keys(errors).length) throw appError(400, 'Vui lòng kiểm tra lại thông tin', errors);

  const hash = await userModel.findPasswordById(userId);
  if (!hash) throw appError(404, 'Không tìm thấy tài khoản');
  if (!(await bcrypt.compare(oldPw, hash))) {
    throw appError(400, 'Mật khẩu hiện tại không đúng', { mat_khau_cu: 'Mật khẩu hiện tại không đúng' });
  }

  await userModel.updatePassword(userId, await bcrypt.hash(newPw, BCRYPT_COST));
  await passwordResetModel.invalidateAllOfUser(userId);
}

/* ---------------- Danh sách đơn (F13) ---------------- */

/** Đọc tham số lọc/phân trang từ query; giá trị lạ → mặc định (không báo lỗi). */
function parseOrderQuery(query = {}) {
  const trangThai = ORDER_STATUSES.includes(query.trang_thai) ? query.trang_thai : null;
  const pageRaw = typeof query.page === 'string' && /^\d{1,6}$/.test(query.page) ? Number(query.page) : 1;
  return { trangThai, page: Math.max(1, pageRaw) };
}

/** Một trang đơn của khách (chỉ đơn của chính mình). */
async function listOrders(userId, query) {
  const { trangThai, page } = parseOrderQuery(query);
  const total = await orderModel.countByUser(userId, trangThai);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, totalPages);
  const rows = await orderModel.listByUser(userId, {
    trangThai, limit: PAGE_SIZE, offset: (current - 1) * PAGE_SIZE,
  });
  return {
    items: rows.map((r) => ({
      ma_don: r.ma_don,
      trang_thai: r.trang_thai,
      ten_tour: r.ten_tour,
      slug: r.slug,
      anh_dai_dien: r.anh_dai_dien,
      thoi_luong: r.thoi_luong,
      ngay_di: r.ngay_di,
      ngay_ve: r.ngay_ve,
      so_nguoi: Number(r.so_nguoi),
      tong_tien: Number(r.tong_tien),
      ngay_tao: r.ngay_tao,
      con_han: Number(r.con_han) === 1,
    })),
    trang_thai: trangThai,
    page: current,
    total_pages: totalPages,
    total,
  };
}

/* ---------------- Lịch sử tour (BR-06) ---------------- */

/** Các chuyến đã hoàn thành + tổng số chuyến. */
async function listTrips(userId) {
  const rows = await orderModel.listCompletedByUser(userId);
  // Đánh giá của chính khách cho từng chuyến (F15) – null = chưa đánh giá, hiện nút "Đánh giá chuyến đi"
  const reviews = await reviewModel.findByOrderIds(rows.map((r) => r.id));
  return {
    tong_so_chuyen: rows.length,
    items: rows.map((r) => ({
      ma_don: r.ma_don,
      ten_tour: r.ten_tour,
      slug: r.slug,
      tinh: r.tinh,
      cap_do: r.cap_do,
      thoi_luong: r.thoi_luong,
      quang_duong_km: Number(r.quang_duong_km),
      do_cao_tich_luy_m: Number(r.do_cao_tich_luy_m),
      anh_dai_dien: r.anh_dai_dien,
      so_nguoi: Number(r.so_nguoi),
      ngay_di: r.ngay_di,
      ngay_ve: r.ngay_ve,
      danh_gia: toOwnReview(reviews.get(r.id)),
    })),
  };
}

module.exports = {
  getProfile, updateProfile, changePassword, listOrders, listTrips,
  // xuất thêm để test
  validateProfile, validatePasswordChange, parseOrderQuery, PAGE_SIZE,
};
