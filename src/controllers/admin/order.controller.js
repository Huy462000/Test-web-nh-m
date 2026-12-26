// API quản lý đơn đặt (F23) – /api/admin/orders/...
const orderService = require('../../services/admin/order.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/orders?trang_thai=&tour_id=&lich_khoi_hanh_id=&tu_ngay=&den_ngay=&q=&page=
const list = wrap(async (req, res) => sendOk(res, await orderService.listOrders(req.query)));

// GET /api/admin/orders/:maDon
const getOne = wrap(async (req, res) => sendOk(res, await orderService.getOrder(req.params.maDon)));

// PATCH /api/admin/orders/:maDon/status  { trang_thai: 'hoan_thanh' | 'da_hoan_tien', ly_do }
// Người thực hiện lấy từ phiên đăng nhập, không lấy từ trình duyệt
const setStatus = wrap(async (req, res) => sendOk(
  res, await orderService.changeStatus(req.params.maDon, req.body, req.session.user.id)
));

module.exports = { list, getOne, setStatus };
