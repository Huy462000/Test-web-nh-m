// /api/admin/reviews/... – duyệt/ẩn đánh giá (F38). Phần 2: CHỈ quan_tri; Phần 3 mở thêm cho marketing.
// Gắn requireRole cho TỪNG route vì router này gắn chung đường dẫn với các router khác.
// PATCH đã qua checkOrigin (JSON + Origin).
const express = require('express');
const reviewController = require('../../controllers/admin/review.controller');
const requireRole = require('../../middlewares/requireRole');

const router = express.Router();
const canModerate = requireRole('quan_tri');

router.get('/reviews', canModerate, reviewController.list);
router.patch('/reviews/:id', canModerate, reviewController.setVisibility);

module.exports = router;
