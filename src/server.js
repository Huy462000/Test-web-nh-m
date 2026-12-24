// Điểm khởi động: lấy app đã cấu hình trong app.js và mở cổng lắng nghe.
const app = require('./app');
const env = require('./config/env');

app.listen(env.port, () => {
  console.log(`Trekaholic đang chạy tại http://localhost:${env.port} (môi trường: ${env.nodeEnv})`);
});
