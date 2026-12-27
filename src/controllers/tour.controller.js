// API xem tour: GET /api/tours, GET /api/tours/:slug, GET /api/tours/:slug/reviews, GET /api/filters
const tourService = require('../services/tour.service');
const reviewService = require('../services/review.service');
const { sendOk, sendError } = require('../utils/response');

// GET /api/tours?cap_do=de&mien=bac&trang=1 …
async function listTours(req, res) {
  try {
    const data = await tourService.listTours(req.query);
    return sendOk(res, data);
  } catch (err) {
    // Bộ lọc sai → 400; lỗi khác (CSDL…) chuyển cho errorHandler trả 500
    if (err.status === 400) return sendError(res, 400, err.message);
    throw err;
  }
}

// GET /api/tours/:slug
async function getTourDetail(req, res) {
  const tour = await tourService.getTourDetail(req.params.slug);
  if (!tour) return sendError(res, 404, 'Không tìm thấy tour');
  return sendOk(res, tour);
}

// GET /api/tours/:slug/reviews?page= – đánh giá đang hiện của tour (F15), mới nhất trước
async function listTourReviews(req, res) {
  try {
    const data = await reviewService.listTourReviews(req.params.slug, req.query);
    if (!data) return sendError(res, 404, 'Không tìm thấy tour');
    return sendOk(res, data);
  } catch (err) {
    if (err.status === 400) return sendError(res, 400, err.message);
    throw err;
  }
}

// GET /api/filters
async function getFilters(req, res) {
  const data = await tourService.getFilterOptions();
  return sendOk(res, data);
}

module.exports = { listTours, getTourDetail, listTourReviews, getFilters };
