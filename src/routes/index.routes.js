// Gộp tất cả routes của website vào một chỗ.
// Khi thêm chức năng mới (tours, auth, cart…), require file routes tương ứng và router.use() ở đây.
const express = require('express');
const homeRoutes = require('./home.routes');

const router = express.Router();

router.use(homeRoutes);

module.exports = router;
