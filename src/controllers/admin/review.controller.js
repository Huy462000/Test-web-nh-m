// API quản lý đánh giá (F38) – /api/admin/reviews/...
// Người ẩn lấy từ phiên đăng nhập, không lấy từ trình duyệt.
const reviewService = require('../../services/admin/review.service');
const tourService = require('../../services/admin/tour.service');
const { sendOk } = require('../../utils/response');
const wrap = require('./wrap');

// GET /api/admin/reviews?trang_thai=&so_sao=&tour_id=&page=
const list = wrap(async (req, res) => sendOk(res, await reviewService.listReviews(req.query)));

// PATCH /api/admin/reviews/:id  { trang_thai: 'an'|'hien', ly_do (bắt buộc khi ẩn) }
const setVisibility = wrap(async (req, res) => sendOk(
  res, await reviewService.setVisibility(req.params.id, req.body, req.session.user.id)
));

// GET /api/admin/reviews/tour-options – danh sách tour cho ô lọc (Marketing không vào được /api/admin/tours)
const tourOptions = wrap(async (req, res) => sendOk(res, await tourService.listTourOptions()));

module.exports = { list, setVisibility, tourOptions };
