// /api/admin/reports/... – thống kê chỉ quan_tri (F25); /api/admin/dashboard – cả hai vai trò.
const express = require('express');
const reportController = require('../../controllers/admin/report.controller');
const requireRole = require('../../middlewares/requireRole');
const expireOrders = require('../../middlewares/expireOrders');

const router = express.Router();

router.get('/dashboard', reportController.dashboard);
router.get('/reports/summary', requireRole('quan_tri'), expireOrders, reportController.summary);

module.exports = router;
