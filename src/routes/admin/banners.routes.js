// /api/admin/banners/... – banner trang chủ (F35): Quản trị + Marketing (Điều hành → 403).
// Gắn requireRole cho TỪNG route vì router này gắn chung đường dẫn với các router khác.
const express = require('express');
const bannerController = require('../../controllers/admin/banner.controller');
const requireRole = require('../../middlewares/requireRole');
const { uploadBannerImage } = require('../../middlewares/upload');

const router = express.Router();
const canEdit = requireRole('quan_tri', 'marketing');

router.get('/banners', canEdit, bannerController.list);
router.get('/banners/:id', canEdit, bannerController.get);
router.post('/banners', canEdit, bannerController.create);
router.put('/banners/:id', canEdit, bannerController.update);
router.patch('/banners/:id/status', canEdit, bannerController.setStatus);
router.delete('/banners/:id', canEdit, bannerController.remove);
// Kiểm tra quyền TRƯỚC khi multer lưu file
router.post('/banners/:id/image', canEdit, uploadBannerImage, bannerController.uploadImage);

module.exports = router;
