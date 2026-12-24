// API kiểm tra server còn chạy và kết nối CSDL.
const { checkConnection } = require('../config/db');
const { sendOk, sendError } = require('../utils/response');

// GET /api/health → {"success": true}
function getHealth(req, res) {
  sendOk(res);
}

// GET /api/health/db – chỉ có khi NODE_ENV=development
async function getDatabaseHealth(req, res) {
  const result = await checkConnection();
  if (result.ok) {
    sendOk(res, { database: 'Kết nối MySQL thành công' });
  } else {
    sendError(res, 500, `Kết nối MySQL thất bại: ${result.message}`);
  }
}

module.exports = { getHealth, getDatabaseHealth };
