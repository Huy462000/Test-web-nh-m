// Tạo "pool" kết nối MySQL dùng chung cho cả ứng dụng.
// Pool chỉ thật sự kết nối khi có câu truy vấn đầu tiên, nên app vẫn chạy được khi chưa bật MySQL.
const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
  host: env.db.host,
  port: env.db.port,
  user: env.db.user,
  password: env.db.password,
  database: env.db.database,
  charset: 'utf8mb4',     // hỗ trợ đầy đủ tiếng Việt và emoji
  timezone: '+07:00',     // giờ Việt Nam
  connectionLimit: 10,
  waitForConnections: true,
});

// Kiểm tra kết nối bằng lệnh ping (không cần câu SQL).
// Trả về { ok: true } hoặc { ok: false, message: 'lý do' }.
async function checkConnection() {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.ping();
    return { ok: true };
  } catch (err) {
    return { ok: false, message: err.code || err.message };
  } finally {
    if (conn) conn.release();
  }
}

module.exports = { pool, checkConnection };
