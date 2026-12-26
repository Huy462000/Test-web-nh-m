// API giỏ hàng: GET /api/gear, GET /api/cart, GET /api/cart/count, PUT /api/cart, DELETE /api/cart
// Giỏ lưu trong req.session.cart (BR-08); express-session tự lưu session khi trả lời.
const cartService = require('../services/cart.service');
const { sendOk, sendError } = require('../utils/response');

// Lỗi nghiệp vụ (có status 4xx) → trả JSON lỗi; lỗi khác (CSDL…) → errorHandler trả 500
function handleError(res, err) {
  if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
  throw err;
}

const currentUserId = (req) => (req.session.user ? req.session.user.id : null);

// GET /api/gear – trang bị cho thuê
async function listGear(req, res) {
  return sendOk(res, await cartService.listGear());
}

// GET /api/cart – nội dung giỏ + tiền do server tính; giỏ trống → data: null
async function getCart(req, res) {
  const view = await cartService.getCartView(req.session.cart, currentUserId(req));
  if (!view && req.session.cart) delete req.session.cart; // giỏ hỏng / đợt đã bị xóa
  return sendOk(res, view);
}

// GET /api/cart/count – số tour trong giỏ (0 hoặc 1), chỉ đọc session
function countCart(req, res) {
  return sendOk(res, { so_luong: req.session.cart ? 1 : 0 });
}

// PUT /api/cart  { lich_khoi_hanh_id, hang_ve, so_nguoi, trang_bi: [{ trang_bi_id, so_luong }] }
async function putCart(req, res) {
  try {
    const { cart, da_thay_tour } = await cartService.setCart(req.session.cart, req.body);
    req.session.cart = cart;
    const view = await cartService.getCartView(cart, currentUserId(req));
    return sendOk(res, { ...view, da_thay_tour });
  } catch (err) {
    return handleError(res, err);
  }
}

// DELETE /api/cart
function clearCart(req, res) {
  delete req.session.cart;
  return sendOk(res, null);
}

module.exports = { listGear, getCart, countCart, putCart, clearCart };
