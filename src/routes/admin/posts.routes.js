// /api/admin/posts/... – bài viết (F34): Quản trị + Marketing (Điều hành → 403).
// Gắn requireRole cho TỪNG route vì router này gắn chung đường dẫn với các router khác.
const express = require('express');
const postController = require('../../controllers/admin/post.controller');
const requireRole = require('../../middlewares/requireRole');
const { uploadPostImage } = require('../../middlewares/upload');

const router = express.Router();
const canEdit = requireRole('quan_tri', 'marketing');

router.get('/posts', canEdit, postController.list);
router.get('/posts/:id', canEdit, postController.get);
router.post('/posts', canEdit, postController.create);
router.put('/posts/:id', canEdit, postController.update);
router.patch('/posts/:id/status', canEdit, postController.setStatus);
// Kiểm tra quyền TRƯỚC khi multer lưu file
router.post('/posts/:id/image', canEdit, uploadPostImage, postController.uploadImage);

module.exports = router;
