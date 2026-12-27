// /api/admin/requests/... (đã qua requireLogin + requireRole('quan_tri','dieu_hanh')) – F32
// Cả Quản trị và Điều hành duyệt/từ chối yêu cầu hủy/dời (BR-02 cột "Nhân viên").
// POST đã qua checkOrigin (JSON + Origin).
const express = require('express');
const changeRequestController = require('../../controllers/admin/changeRequest.controller');

const router = express.Router();

router.get('/requests', changeRequestController.list);
router.get('/requests/:id', changeRequestController.getOne);
router.post('/requests/:id/approve', changeRequestController.approve);
router.post('/requests/:id/reject', changeRequestController.reject);

module.exports = router;
