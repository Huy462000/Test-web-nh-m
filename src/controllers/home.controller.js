// Controller trang chủ và các trang kiểm tra khi phát triển.
const { checkConnection } = require('../config/db');

// GET / – trang chủ tạm "đang xây dựng"
function showHome(req, res) {
  res.render('home/index', { title: 'Trekaholic – đang xây dựng' });
}

// GET /kiem-tra-csdl – chỉ có khi NODE_ENV=development
async function checkDatabase(req, res) {
  const result = await checkConnection();
  if (result.ok) {
    res.type('text').send('Kết nối MySQL thành công.');
  } else {
    res.status(500).type('text').send(`Kết nối MySQL thất bại: ${result.message}`);
  }
}

// GET /thu-loi-500 – cố tình gây lỗi để xem trang 500 (chỉ khi phát triển)
function throwTestError() {
  throw new Error('Lỗi thử nghiệm để kiểm tra trang 500');
}

module.exports = { showHome, checkDatabase, throwTestError };
