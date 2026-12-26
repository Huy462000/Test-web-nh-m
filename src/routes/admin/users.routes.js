// /api/admin/users/... – CHỈ quan_tri (F17, F24; REQUIREMENTS mục 4.3).
// Gắn requireRole cho TỪNG route (không dùng router.use) vì router này được gắn chung
// đường dẫn với các router khác: router.use sẽ chặn nhầm cả API khác của Điều hành.
const express = require('express');
const userController = require('../../controllers/admin/user.controller');
const requireRole = require('../../middlewares/requireRole');

const router = express.Router();
const onlyAdmin = requireRole('quan_tri');

router.get('/users', onlyAdmin, userController.list);
router.post('/users', onlyAdmin, userController.create);
router.patch('/users/:id/status', onlyAdmin, userController.setStatus);
router.patch('/users/:id/role', onlyAdmin, userController.setRole);

module.exports = router;
