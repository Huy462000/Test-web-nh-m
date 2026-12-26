// API quản lý đợt khởi hành (F22, F26) – /api/admin/departures/...
// Quyền đã kiểm tra ở routes/admin; riêng PUT thì service lọc ô được sửa theo vai trò.
const departureService = require('../../services/admin/departure.service');
const { sendOk, sendError } = require('../../utils/response');

function handleError(res, err) {
  if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
  throw err;
}

const wrap = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (err) {
    return handleError(res, err);
  }
};

// GET /api/admin/departures?tour_id=&trang_thai=&khoang=sap_toi|da_qua|tat_ca&page=
const list = wrap(async (req, res) => sendOk(res, await departureService.listDepartures(req.query)));

// GET /api/admin/departures/:id
const getOne = wrap(async (req, res) => sendOk(res, await departureService.getDeparture(req.params.id)));

// POST /api/admin/departures  { tour_id, ngay_di, so_cho, so_khach_toi_thieu, gia_tron_goi, gia_tu_tuc, trang_thai }
const create = wrap(async (req, res) => sendOk(res, await departureService.createDeparture(req.body), 201));

// PUT /api/admin/departures/:id  – vai trò lấy từ phiên đăng nhập, không lấy từ trình duyệt
const update = wrap(async (req, res) => {
  const role = req.session.user.vai_tro;
  return sendOk(res, await departureService.updateDeparture(req.params.id, req.body, role));
});

// PATCH /api/admin/departures/:id/status  { trang_thai: 'mo_ban' | 'dong' | 'hoan' }
const setStatus = wrap(async (req, res) => sendOk(res, await departureService.setDepartureStatus(req.params.id, req.body)));

module.exports = { list, getOne, create, update, setStatus };
