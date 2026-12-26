// /api/admin/tours/... (đã qua requireLogin + requireRole('quan_tri','dieu_hanh') ở admin/index.routes.js)
// Xem: quan_tri + dieu_hanh. Thêm/sửa/ẩn/xóa/ảnh: chỉ quan_tri.
const express = require('express');
const tourController = require('../../controllers/admin/tour.controller');
const requireRole = require('../../middlewares/requireRole');
const { uploadTourImage } = require('../../middlewares/upload');

const router = express.Router();
const onlyAdmin = requireRole('quan_tri');

router.get('/tours', tourController.listTours);
router.get('/tours/options', tourController.listOptions); // đặt trước /tours/:id
router.get('/tours/:id', tourController.getTour);

router.post('/tours', onlyAdmin, tourController.createTour);
router.put('/tours/:id', onlyAdmin, tourController.updateTour);
router.patch('/tours/:id/status', onlyAdmin, tourController.setStatus);
router.delete('/tours/:id', onlyAdmin, tourController.deleteTour);

// Kiểm tra quyền TRƯỚC khi multer lưu file
router.post('/tours/:id/images', onlyAdmin, uploadTourImage, tourController.uploadImage);
router.delete('/tours/:id/images/:imageId', onlyAdmin, tourController.deleteImage);

module.exports = router;
