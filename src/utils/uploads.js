// Nơi lưu ảnh do nhân viên tải lên và hàm xóa file ảnh (dùng chung cho middleware upload và service).
//   public/uploads/tours/   – ảnh tour (F20)
//   public/uploads/posts/   – ảnh bài viết (F34, thêm 2026-12-27)
//   public/uploads/banners/ – ảnh banner trang chủ (F35, thêm 2026-12-27)
const fs = require('fs');
const path = require('path');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'public', 'uploads');
const FOLDERS = ['tours', 'posts', 'banners'];

const uploadDir = (folder) => path.join(UPLOAD_ROOT, folder);
const publicPrefix = (folder) => `/uploads/${folder}/`; // đường dẫn lưu vào CSDL (trình duyệt mở được)

// Giữ tên cũ cho phần ảnh tour
const UPLOAD_DIR = uploadDir('tours');
const PUBLIC_PREFIX = publicPrefix('tours');

/**
 * Xóa file ảnh đã tải lên. Chỉ xóa file nằm trong public/uploads/<tours|posts|banners>/
 * (ảnh mẫu /images/... giữ nguyên).
 */
function removeUploadedFile(publicPath) {
  if (typeof publicPath !== 'string') return;
  const folder = FOLDERS.find((f) => publicPath.startsWith(publicPrefix(f)));
  if (!folder) return;
  const name = path.basename(publicPath); // basename: chặn "../" thoát ra ngoài thư mục
  fs.promises.unlink(path.join(uploadDir(folder), name)).catch(() => {});
}

module.exports = { UPLOAD_ROOT, FOLDERS, uploadDir, publicPrefix, UPLOAD_DIR, PUBLIC_PREFIX, removeUploadedFile };
