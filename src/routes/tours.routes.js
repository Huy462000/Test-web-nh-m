// /api/tours, /api/filters – xem tour (ai cũng xem được, không cần đăng nhập)
const express = require('express');
const tourController = require('../controllers/tour.controller');

const router = express.Router();

router.get('/tours', tourController.listTours);
router.get('/tours/:slug', tourController.getTourDetail);
router.get('/filters', tourController.getFilters);

module.exports = router;
