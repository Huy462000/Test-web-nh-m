// API tài khoản: /api/auth/register, /login, /logout, /me, /forgot-password, /reset-password
const authService = require('../services/auth.service');
const { sendOk, sendError } = require('../utils/response');

const COOKIE_NAME = 'trekaholic.sid'; // trùng tên cookie trong app.js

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

module.exports = { register, login, logout, me, forgotPassword, resetPassword };
