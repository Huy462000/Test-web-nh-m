// /api/admin/reviews/... – duyệt/ẩn đánh giá (F38): Quản trị + Marketing (Điều hành → 403).
// Gắn requireRole cho TỪNG route vì router này gắn chung đường dẫn với các router khác.
// PATCH đã qua checkOrigin (JSON + Origin).
const express = require('express');
const reviewController = require('../../controllers/admin/review.controller');
const requireRole = require('../../middlewares/requireRole');

const router = express.Router();
const canModerate = requireRole('quan_tri', 'marketing');

router.get('/reviews', canModerate, reviewController.list);
router.get('/reviews/tour-options', canModerate, reviewController.tourOptions); // ô lọc theo tour
router.patch('/reviews/:id', canModerate, reviewController.setVisibility);

module.exports = router;
