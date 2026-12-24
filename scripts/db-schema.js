// Chạy file database/schema.sql: tạo database trekaholic (nếu chưa có) và tạo lại 16 bảng (15 bảng nghiệp vụ + sessions).
// Cách chạy: npm run db:schema
// CHÚ Ý: các bảng cũ trong trekaholic bị xóa và tạo lại. Database khác không bị đụng tới.
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../src/config/env');

async function main() {
  const sqlFile = path.join(__dirname, '..', 'database', 'schema.sql');
  const sql = fs.readFileSync(sqlFile, 'utf8');

  // Kết nối KHÔNG chọn database, vì database trekaholic có thể chưa tồn tại.
  // multipleStatements chỉ bật trong script này để chạy cả file một lần;
  // ứng dụng chính (src/config/db.js) không bật để an toàn hơn.
  const conn = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
    charset: 'utf8mb4',
    multipleStatements: true,
  });

  try {
    await conn.query(sql);
    const [rows] = await conn.query(
      'SELECT COUNT(*) AS so_bang FROM information_schema.tables WHERE table_schema = ?',
      ['trekaholic']
    );
    console.log(`Đã tạo database "trekaholic" với ${rows[0].so_bang} bảng.`);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Tạo bảng thất bại:', err.code || '', err.message);
  if (err.code === 'ECONNREFUSED') {
    console.error('→ MySQL chưa chạy. Mở XAMPP Control Panel và bấm Start ở dòng MySQL.');
  } else if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    console.error('→ Sai DB_USER hoặc DB_PASS trong file .env.');
  }
  process.exit(1);
});
