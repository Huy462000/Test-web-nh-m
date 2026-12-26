// /api/bookings – đặt tour (bắt buộc đăng nhập – BR-08)
const express = require('express');
const bookingController = require('../controllers/booking.controller');
const requireLogin = require('../middlewares/requireLogin');
const expireOrders = require('../middlewares/expireOrders');

const router = express.Router();

router.post('/bookings', requireLogin, expireOrders, bookingController.createBooking);
router.post('/bookings/:maDon/cancel', requireLogin, expireOrders, bookingController.cancelBooking);

module.exports = router;
