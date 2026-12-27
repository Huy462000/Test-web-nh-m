// API tài khoản khách (mọi route đã qua requireLogin – chỉ đọc/ghi dữ liệu của chính người đang đăng nhập):
//   GET/PUT /api/account/profile, PUT /api/account/password,
//   GET /api/account/orders, GET /api/account/orders/:maDon, GET /api/account/trips,
//   GET /api/account/orders/:maDon/change-options, POST /api/account/orders/:maDon/change-request (F14),
//   POST /api/account/orders/:maDon/review (F15)
const accountService = require('../services/account.service');
const bookingService = require('../services/booking.service');
const changeRequestService = require('../services/changeRequest.service');
const reviewService = require('../services/review.service');
const { sendOk, sendError } = require('../utils/response');

// Lỗi nghiệp vụ (có status 4xx) → trả JSON lỗi; lỗi khác (CSDL…) → errorHandler trả 500
function handleError(res, err) {
  if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
  throw err;
}

const currentUserId = (req) => req.session.user.id;

// GET /api/account/profile
async function getProfile(req, res) {
  try {
    return sendOk(res, await accountService.getProfile(currentUserId(req)));
  } catch (err) {
    return handleError(res, err);
  }
}

// PUT /api/account/profile  { ho_ten, so_dien_thoai, lien_he_khan_cap }  (email không đổi được)
async function updateProfile(req, res) {
  try {
    const profile = await accountService.updateProfile(currentUserId(req), req.body);
    req.session.user.ho_ten = profile.ho_ten; // menu header hiện tên mới
    return sendOk(res, profile);
  } catch (err) {
    return handleError(res, err);
  }
}

// PUT /api/account/password  { mat_khau_cu, mat_khau_moi }
async function changePassword(req, res) {
  try {
    await accountService.changePassword(currentUserId(req), req.body);
    // Hết mật khẩu tạm (F17): bỏ cờ trong phiên ngay để trang chuyển tiếp được luôn
    req.session.user.phai_doi_mat_khau = false;
    return sendOk(res, { message: 'Đã đổi mật khẩu.' });
  } catch (err) {
    return handleError(res, err);
  }
}

// GET /api/account/orders?trang_thai=&page=
async function listOrders(req, res) {
  return sendOk(res, await accountService.listOrders(currentUserId(req), req.query));
}

// GET /api/account/orders/:maDon – chỉ xem được đơn của chính mình (đơn người khác → 404)
async function getOrder(req, res) {
  const order = await bookingService.getOrderForUser(req.params.maDon, currentUserId(req));
  if (!order) return sendError(res, 404, 'Không tìm thấy đơn');
  return sendOk(res, order);
}

// GET /api/account/trips – lịch sử tour (đơn hoàn thành, BR-06)
async function listTrips(req, res) {
  return sendOk(res, await accountService.listTrips(currentUserId(req)));
}

// GET /api/account/orders/:maDon/change-options – số tiền đã trả + các đợt dời được (F14)
async function getChangeOptions(req, res) {
  try {
    return sendOk(res, await changeRequestService.getChangeOptions(req.params.maDon, currentUserId(req)));
  } catch (err) {
    return handleError(res, err);
  }
}

// POST /api/account/orders/:maDon/change-request  { loai: 'huy'|'doi', ly_do, lich_moi_id? } (F14, BR-10)
async function submitChangeRequest(req, res) {
  try {
    return sendOk(res, await changeRequestService.submitRequest(req.params.maDon, currentUserId(req), req.body), 201);
  } catch (err) {
    return handleError(res, err);
  }
}

// POST /api/account/orders/:maDon/review  { so_sao, noi_dung } – đánh giá chuyến đã hoàn thành (F15)
async function submitReview(req, res) {
  try {
    return sendOk(res, await reviewService.createReview(req.params.maDon, currentUserId(req), req.body), 201);
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = {
  submitReview,
  getProfile, updateProfile, changePassword, listOrders, getOrder, listTrips, getChangeOptions, submitChangeRequest,
};
