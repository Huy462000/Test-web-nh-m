// /api/tours, /api/filters – xem tour (ai cũng xem được, không cần đăng nhập)
const express = require('express');
const tourController = require('../controllers/tour.controller');
const expireOrders = require('../middlewares/expireOrders');

const router = express.Router();

// expireOrders: dọn đơn quá hạn giữ chỗ trước khi hiện số chỗ trống (BR-01)
router.get('/tours', expireOrders, tourController.listTours);
router.get('/tours/:slug', expireOrders, tourController.getTourDetail);
router.get('/tours/:slug/reviews', tourController.listTourReviews); // F15
router.get('/filters', tourController.getFilters);

module.exports = router;
