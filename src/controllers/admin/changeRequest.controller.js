// API xử lý yêu cầu hủy/dời (F32) – /api/admin/requests/...
// Người xử lý lấy từ phiên đăng nhập, không lấy từ trình duyệt.
const changeRequestService = require('../../services/admin/changeRequest.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/requests?trang_thai=&loai=&page=
const list = wrap(async (req, res) => sendOk(res, await changeRequestService.listRequests(req.query)));

// GET /api/admin/requests/:id
const getOne = wrap(async (req, res) => sendOk(res, await changeRequestService.getRequest(req.params.id)));

// POST /api/admin/requests/:id/approve  { ghi_chu? }
const approve = wrap(async (req, res) => sendOk(
  res, await changeRequestService.approve(req.params.id, req.body, req.session.user.id)
));

// POST /api/admin/requests/:id/reject  { ly_do }
const reject = wrap(async (req, res) => sendOk(
  res, await changeRequestService.reject(req.params.id, req.body, req.session.user.id)
));

module.exports = { list, getOne, approve, reject };
