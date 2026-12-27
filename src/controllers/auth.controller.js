// API tài khoản: /api/auth/register, /login, /logout, /me, /forgot-password, /reset-password
const authService = require('../services/auth.service');
const { sendOk, sendError } = require('../utils/response');
const { makeRateLimiter } = require('../middlewares/rateLimit');

const COOKIE_NAME = 'trekaholic.sid'; // trùng tên cookie trong app.js

// Giới hạn "Quên mật khẩu" theo IP/phiên (L09): 5 lần / 15 phút. Route dùng forgotLimiter.check.
const forgotLimiter = makeRateLimiter({ name: 'forgotTimes', max: 5, windowMs: 15 * 60 * 1000 });

// Giới hạn đăng nhập SAI theo IP/phiên (L38, thêm 2026-12-27): 20 lần sai / 15 phút → 429.
// Bổ sung cho BR-09 (khóa từng tài khoản sau 5 lần sai): chặn 1 máy thử mật khẩu trên nhiều tài khoản.
// Chỉ đếm lần sai, nên người đăng nhập đúng không bị ảnh hưởng. Route dùng loginLimiter.check.
const loginLimiter = makeRateLimiter({
  name: 'loginFailTimes',
  max: 20,
  windowMs: 15 * 60 * 1000,
  message: 'Bạn đăng nhập sai quá nhiều lần, vui lòng thử lại sau ít phút',
});

// Lỗi nghiệp vụ (có status 4xx) → trả JSON lỗi; lỗi khác (CSDL…) → errorHandler trả 500
function handleError(res, err) {
  if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
  throw err;
}

// Tạo session MỚI rồi lưu người dùng vào đó (chống chiếm phiên – session fixation).
// Giữ lại giỏ hàng của khách (BR-08: chưa đăng nhập vẫn thêm vào giỏ, đăng nhập xong quay lại đặt tiếp).
function startSession(req, user) {
  const cart = req.session.cart;
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      if (cart) req.session.cart = cart;
      req.session.user = user;
      req.session.save((saveErr) => (saveErr ? reject(saveErr) : resolve()));
    });
  });
}

// POST /api/auth/register  { ho_ten, email, so_dien_thoai, mat_khau }
async function register(req, res) {
  try {
    const user = await authService.register(req.body);
    await startSession(req, user); // đăng ký xong tự đăng nhập
    return sendOk(res, user, 201);
  } catch (err) {
    return handleError(res, err);
  }
}

// POST /api/auth/login  { tai_khoan: email hoặc SĐT, mat_khau }
async function login(req, res) {
  try {
    const user = await authService.login(req.body);
    await startSession(req, user);
    return sendOk(res, user);
  } catch (err) {
    if (err.status && err.status < 500) loginLimiter.record(req); // sai mật khẩu, tài khoản khóa… → tính 1 lần sai
    return handleError(res, err);
  }
}

// POST /api/auth/logout
function logout(req, res, next) {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie(COOKIE_NAME);
    return sendOk(res);
  });
}

// GET /api/auth/me (đã qua requireLogin)
function me(req, res) {
  return sendOk(res, req.session.user);
}

// POST /api/auth/forgot-password  { email }
async function forgotPassword(req, res) {
  try {
    const message = await authService.requestPasswordReset(req.body);
    forgotLimiter.record(req); // chỉ tính lần gửi có email đúng định dạng
    return sendOk(res, { message });
  } catch (err) {
    return handleError(res, err);
  }
}

// POST /api/auth/reset-password  { token, mat_khau }
async function resetPassword(req, res) {
  try {
    await authService.resetPassword(req.body);
    return sendOk(res, { message: 'Đã đặt mật khẩu mới. Bạn có thể đăng nhập ngay.' });
  } catch (err) {
    return handleError(res, err);
  }
}

module.exports = { register, login, logout, me, forgotPassword, resetPassword, forgotLimiter, loginLimiter };
