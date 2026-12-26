// /api/admin/consultations/... (đã qua requireLogin + requireRole('quan_tri','dieu_hanh')) – F31
const express = require('express');
const consultationController = require('../../controllers/admin/consultation.controller');

const router = express.Router();

router.get('/consultations', consultationController.list);
router.patch('/consultations/:id', consultationController.update);

module.exports = router;
