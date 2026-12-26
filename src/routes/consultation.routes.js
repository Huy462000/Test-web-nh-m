// /api/consultations – yêu cầu tư vấn (F07). Không bắt buộc đăng nhập.
// POST đã được checkOrigin (index.routes.js) kiểm tra JSON + Origin.
const express = require('express');
const consultationController = require('../controllers/consultation.controller');
const { limitConsultation } = require('../middlewares/limitConsultation');

const router = express.Router();

router.get('/consultations/tours', consultationController.listTourOptions);
router.post('/consultations', limitConsultation, consultationController.createConsultation);

module.exports = router;
