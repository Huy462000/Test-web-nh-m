// Nơi lưu ảnh tour do quản trị viên tải lên và hàm xóa file ảnh (dùng chung cho middleware upload và service).
const fs = require('fs');
const path = require('path');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'public', 'uploads', 'tours');
const PUBLIC_PREFIX = '/uploads/tours/'; // đường dẫn lưu vào CSDL (trình duyệt mở được)

/** Xóa file ảnh đã tải lên. Chỉ xóa file nằm trong public/uploads/tours/ (ảnh mẫu /images/... giữ nguyên). */
function removeUploadedFile(publicPath) {
  if (typeof publicPath !== 'string' || !publicPath.startsWith(PUBLIC_PREFIX)) return;
  const name = path.basename(publicPath); // basename: chặn "../" thoát ra ngoài thư mục
  fs.promises.unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
}

module.exports = { UPLOAD_DIR, PUBLIC_PREFIX, removeUploadedFile };
