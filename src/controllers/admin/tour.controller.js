// API quản lý tour (F20) – /api/admin/tours/...
// Quyền đã kiểm tra ở routes/admin: xem cho quan_tri + dieu_hanh; ghi chỉ quan_tri.
const tourService = require('../../services/admin/tour.service');
const { sendOk, sendError } = require('../../utils/response');

// Lỗi nghiệp vụ (status 4xx) → JSON lỗi; lỗi khác → errorHandler trả 500
function handleError(res, err) {
  if (err.status && err.status < 500) return sendError(res, err.status, err.message, err.errors);
  throw err;
}

// Bọc hàm controller: gọi service, lỗi 4xx trả JSON lỗi
const wrap = (fn) => async (req, res) => {
  try {
    return await fn(req, res);
  } catch (err) {
    return handleError(res, err);
  }
};

// GET /api/admin/tours?q=&trang_thai=&mien=&cap_do=&page=
const listTours = wrap(async (req, res) => sendOk(res, await tourService.listTours(req.query)));

// GET /api/admin/tours/options – danh sách ngắn cho ô chọn tour
const listOptions = wrap(async (req, res) => sendOk(res, await tourService.listTourOptions()));

// GET /api/admin/tours/:id
const getTour = wrap(async (req, res) => sendOk(res, await tourService.getTour(req.params.id)));

// POST /api/admin/tours  { ten_tour, tinh, mien, ..., lich_trinh: [{tieu_de, noi_dung}], trang_thai }
const createTour = wrap(async (req, res) => sendOk(res, await tourService.createTour(req.body), 201));

// PUT /api/admin/tours/:id
const updateTour = wrap(async (req, res) => sendOk(res, await tourService.updateTour(req.params.id, req.body)));

// PATCH /api/admin/tours/:id/status  { trang_thai: 'hien' | 'an' }
const setStatus = wrap(async (req, res) => sendOk(res, await tourService.setTourStatus(req.params.id, req.body)));

// DELETE /api/admin/tours/:id
const deleteTour = wrap(async (req, res) => sendOk(res, await tourService.deleteTour(req.params.id)));

// POST /api/admin/tours/:id/images?loai=dai_dien|thu_vien  (multipart, ô "anh" – middleware upload đã lưu file)
const uploadImage = wrap(async (req, res) => {
  const loai = req.query.loai === 'dai_dien' ? 'dai_dien' : req.query.loai === 'thu_vien' ? 'thu_vien' : '';
  return sendOk(res, await tourService.addImage(req.params.id, loai, req.file.publicPath), 201);
});

// DELETE /api/admin/tours/:id/images/:imageId
const deleteImage = wrap(async (req, res) => sendOk(res, await tourService.removeImage(req.params.id, req.params.imageId)));

module.exports = { listTours, listOptions, getTour, createTour, updateTour, setStatus, deleteTour, uploadImage, deleteImage };
